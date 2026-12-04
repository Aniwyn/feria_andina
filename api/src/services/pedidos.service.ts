import { randomUUID } from 'node:crypto';
import { calcularTotalPedido } from '../domain/totales.js';
import { AppError } from '../errors/AppError.js';
import type { EstadoPedido, Pedido, PedidoItem } from '../models/pedidos.types.js';
import type { PedidosRepository } from '../repositories/pedidos.repository.js';
import type { CrearPedidoInput } from '../validations/pedidos.schema.js';

export class PedidosService {
  private readonly repository: PedidosRepository;

  constructor(repository: PedidosRepository) {
    this.repository = repository;
  }

  async crearPedido(input: CrearPedidoInput): Promise<Pedido> {
    const cooperativa = await this.repository.buscarCooperativaPorId(input.cooperativaId);
    if (!cooperativa) {
      throw new AppError('Cooperativa no encontrada', 404);
    }
    if (!cooperativa.activa) {
      throw new AppError('La cooperativa no está activa para recibir pedidos', 409);
    }

    const itemsPreparados: PedidoItem[] = [];
    const descuentosStock: Array<{ productoId: string; nuevoStock: number }> = [];

    for (const itemInput of input.items) {
      const producto = await this.repository.buscarProductoPorId(itemInput.productoId);
      if (!producto) {
        throw new AppError(`Producto no encontrado: ${itemInput.productoId}`, 404);
      }
      if (producto.cooperativaId !== input.cooperativaId) {
        throw new AppError(
          `El producto ${itemInput.productoId} no pertenece a la cooperativa indicada`,
          400,
        );
      }
      if (!producto.activo) {
        throw new AppError(`El producto ${itemInput.productoId} no está disponible`, 409);
      }
      if (producto.stock < itemInput.cantidad) {
        throw new AppError(`Stock insuficiente para el producto ${itemInput.productoId}`, 409);
      }

      itemsPreparados.push({
        id: randomUUID(),
        productoId: producto.id,
        cantidad: itemInput.cantidad,
        precioUnitario: producto.precioUnitario,
        descuento: itemInput.descuento ?? 0,
      });
      descuentosStock.push({
        productoId: producto.id,
        nuevoStock: producto.stock - itemInput.cantidad,
      });
    }

    const total = calcularTotalPedido(
      itemsPreparados.map((item) => ({
        precioUnitario: item.precioUnitario,
        cantidad: item.cantidad,
        descuento: item.descuento,
      })),
    );

    const ahora = new Date().toISOString();
    const pedido: Pedido = {
      id: randomUUID(),
      cooperativaId: input.cooperativaId,
      estado: 'pendiente',
      total,
      creadoEn: ahora,
      actualizadoEn: ahora,
      items: itemsPreparados,
    };

    for (const cambio of descuentosStock) {
      await this.repository.actualizarStockProducto(cambio.productoId, cambio.nuevoStock);
    }
    await this.repository.guardarPedido(pedido);

    return pedido;
  }

  async obtenerPedidoPorId(id: string): Promise<Pedido> {
    const pedido = await this.repository.buscarPedidoPorId(id);
    if (!pedido) {
      throw new AppError('Pedido no encontrado', 404);
    }
    return pedido;
  }

  async cambiarEstadoPedido(id: string, nuevoEstado: EstadoPedido): Promise<Pedido> {
    const pedido = await this.repository.buscarPedidoPorId(id);
    if (!pedido) {
      throw new AppError('Pedido no encontrado', 404);
    }

    let transicionValida = false;
    if (pedido.estado === 'pendiente' && (nuevoEstado === 'preparado' || nuevoEstado === 'cancelado')) {
      transicionValida = true;
    } else if (
      pedido.estado === 'preparado' &&
      (nuevoEstado === 'entregado' || nuevoEstado === 'cancelado')
    ) {
      transicionValida = true;
    }

    if (!transicionValida) {
      throw new AppError(
        `Transición de estado no permitida: ${pedido.estado} -> ${nuevoEstado}`,
        409,
      );
    }

    if (nuevoEstado === 'cancelado') {
      for (const item of pedido.items) {
        const producto = await this.repository.buscarProductoPorId(item.productoId);
        if (producto) {
          await this.repository.actualizarStockProducto(
            producto.id,
            producto.stock + item.cantidad,
          );
        }
      }
    }

    const actualizadoEn = new Date().toISOString();
    await this.repository.actualizarEstadoPedido(pedido.id, nuevoEstado, actualizadoEn);

    return {
      ...pedido,
      estado: nuevoEstado,
      actualizadoEn,
    };
  }
}
