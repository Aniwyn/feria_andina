import { randomUUID } from 'node:crypto';
import { calcularTotalPedido } from '../domain/totales.js';
import { AppError } from '../errors/AppError.js';
import type { UsuarioAutenticado } from '../models/auth.types.js';
import type { EstadoPedido, Pedido, PedidoItem } from '../models/pedidos.types.js';
import type { PedidosRepository } from '../repositories/pedidos.repository.js';
import type { CrearPedidoInput } from '../validations/pedidos.schema.js';

const TRANSICIONES_VALIDAS: Readonly<Record<EstadoPedido, readonly EstadoPedido[]>> = {
  recibido: ['preparado', 'cancelado'],
  preparado: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: [],
};

interface DescuentoStock {
  productoId: string;
  nuevoStock: number;
}

interface ItemsPreparados {
  items: PedidoItem[];
  descuentosStock: DescuentoStock[];
}

export class PedidosService {
  private readonly repository: PedidosRepository;

  constructor(repository: PedidosRepository) {
    this.repository = repository;
  }

  private async validarCooperativaActiva(cooperativaId: string): Promise<void> {
    const cooperativa = await this.repository.buscarCooperativaPorId(cooperativaId);
    if (!cooperativa) {
      throw new AppError('Cooperativa no encontrada', 404);
    }
    if (!cooperativa.activa) {
      throw new AppError('La cooperativa no está activa para recibir pedidos', 409);
    }
  }

  private async validarYPrepararItems(
    cooperativaId: string,
    itemsInput: CrearPedidoInput['items'],
  ): Promise<ItemsPreparados> {
    const items: PedidoItem[] = [];
    const descuentosStock: DescuentoStock[] = [];

    for (const itemInput of itemsInput) {
      const producto = await this.repository.buscarProductoPorId(itemInput.productoId);
      if (!producto) {
        throw new AppError(`Producto no encontrado: ${itemInput.productoId}`, 404);
      }
      if (producto.cooperativaId !== cooperativaId) {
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

      items.push({
        id: randomUUID(),
        productoId: producto.id,
        productoNombre: producto.nombre,
        cantidad: itemInput.cantidad,
        precioUnitario: producto.precioUnitario,
        descuento: itemInput.descuento ?? 0,
      });
      descuentosStock.push({
        productoId: producto.id,
        nuevoStock: producto.stock - itemInput.cantidad,
      });
    }

    return { items, descuentosStock };
  }

  async crearPedido(input: CrearPedidoInput, compradorId: string | null = null): Promise<Pedido> {
    await this.validarCooperativaActiva(input.cooperativaId);
    const { items, descuentosStock } = await this.validarYPrepararItems(
      input.cooperativaId,
      input.items,
    );

    const total = calcularTotalPedido(
      items.map((item) => ({
        precioUnitario: item.precioUnitario,
        cantidad: item.cantidad,
        descuento: item.descuento,
      })),
    );

    const ahora = new Date().toISOString();
    const pedido: Pedido = {
      id: randomUUID(),
      cooperativaId: input.cooperativaId,
      compradorId,
      estado: 'recibido',
      total,
      creadoEn: ahora,
      actualizadoEn: ahora,
      items,
    };

    for (const cambio of descuentosStock) {
      await this.repository.actualizarStockProducto(cambio.productoId, cambio.nuevoStock);
    }
    await this.repository.guardarPedido(pedido);

    return pedido;
  }

  async listarPedidosParaUsuario(usuario: UsuarioAutenticado): Promise<Pedido[]> {
    if (usuario.rol === 'cooperativa') {
      if (!usuario.cooperativaId) {
        throw new AppError('El usuario no tiene una cooperativa asignada', 403);
      }
      return this.repository.listarPedidosPorCooperativa(usuario.cooperativaId);
    }
    return this.repository.listarPedidosPorComprador(usuario.id);
  }

  async obtenerPedidoPorId(id: string, solicitante: UsuarioAutenticado): Promise<Pedido> {
    const pedido = await this.repository.buscarPedidoPorId(id);
    if (!pedido) {
      throw new AppError('Pedido no encontrado', 404);
    }

    if (solicitante.rol === 'cooperativa') {
      if (pedido.cooperativaId !== solicitante.cooperativaId) {
        throw new AppError('No tenés permiso para acceder a este pedido', 403);
      }
    } else if (pedido.compradorId !== solicitante.id) {
      throw new AppError('No tenés permiso para acceder a este pedido', 403);
    }

    return pedido;
  }

  private async restituirStockPedido(items: readonly PedidoItem[]): Promise<void> {
    for (const item of items) {
      const producto = await this.repository.buscarProductoPorId(item.productoId);
      if (producto) {
        await this.repository.actualizarStockProducto(producto.id, producto.stock + item.cantidad);
      }
    }
  }

  async cambiarEstadoPedido(
    id: string,
    nuevoEstado: EstadoPedido,
    cooperativaSolicitante: UsuarioAutenticado,
  ): Promise<Pedido> {
    const pedido = await this.obtenerPedidoPorId(id, cooperativaSolicitante);

    const permitidos = TRANSICIONES_VALIDAS[pedido.estado];
    if (!permitidos.includes(nuevoEstado)) {
      throw new AppError(
        `Transición de estado no permitida: ${pedido.estado} -> ${nuevoEstado}`,
        409,
      );
    }

    if (nuevoEstado === 'cancelado') {
      await this.restituirStockPedido(pedido.items);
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
