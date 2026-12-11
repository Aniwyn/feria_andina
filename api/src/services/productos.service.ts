import { randomUUID } from 'node:crypto';
import { AppError } from '../errors/AppError.js';
import type { ProductoGestion, ResultadoCatalogo } from '../models/producto.types.js';
import type { ProductosRepository } from '../repositories/productos.repository.js';
import type {
  ActualizarProductoInput,
  CrearProductoInput,
  ListarProductosQuery,
} from '../validations/productos.schema.js';

export const PRODUCTOS_POR_PAGINA = 20;

export class ProductosService {
  private readonly repository: ProductosRepository;

  constructor(repository: ProductosRepository) {
    this.repository = repository;
  }

  /**
   * Devuelve el catálogo paginado (de a 20 productos) para una cooperativa,
   * opcionalmente filtrado por técnica artesanal.
   */
  async obtenerCatalogo(query: ListarProductosQuery): Promise<ResultadoCatalogo> {
    const items = await this.repository.listarPorCooperativa(
      query.cooperativaId,
      query.pagina,
      PRODUCTOS_POR_PAGINA,
      query.tecnica,
    );

    return {
      cooperativaId: query.cooperativaId,
      pagina: query.pagina,
      porPagina: PRODUCTOS_POR_PAGINA,
      tecnica: query.tecnica ?? null,
      items,
    };
  }

  async crearProducto(cooperativaId: string, input: CrearProductoInput): Promise<ProductoGestion> {
    const nuevo: ProductoGestion = {
      id: randomUUID(),
      cooperativaId,
      nombre: input.nombre,
      precio: Math.round((input.precio + Number.EPSILON) * 100) / 100,
      stock: input.stock,
      tecnica: input.tecnica,
    };
    await this.repository.crear(nuevo);
    return nuevo;
  }

  async actualizarProducto(
    id: string,
    cooperativaId: string,
    input: ActualizarProductoInput,
  ): Promise<ProductoGestion> {
    const existente = await this.repository.buscarActivoPorId(id);
    if (!existente) {
      throw new AppError('Producto no encontrado', 404);
    }
    if (existente.cooperativaId !== cooperativaId) {
      throw new AppError('No tenés permiso para modificar este producto', 403);
    }

    const actualizado: ProductoGestion = {
      ...existente,
      nombre: input.nombre ?? existente.nombre,
      precio:
        input.precio !== undefined
          ? Math.round((input.precio + Number.EPSILON) * 100) / 100
          : existente.precio,
      stock: input.stock ?? existente.stock,
      tecnica: input.tecnica ?? existente.tecnica,
    };

    await this.repository.actualizar(actualizado);
    return actualizado;
  }

  async eliminarProducto(
    id: string,
    cooperativaId: string,
  ): Promise<{ id: string; eliminado: true }> {
    const existente = await this.repository.buscarActivoPorId(id);
    if (!existente) {
      throw new AppError('Producto no encontrado', 404);
    }
    if (existente.cooperativaId !== cooperativaId) {
      throw new AppError('No tenés permiso para eliminar este producto', 403);
    }

    await this.repository.desactivar(id, cooperativaId);
    return { id, eliminado: true };
  }
}
