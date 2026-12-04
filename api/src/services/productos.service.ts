import type { ResultadoCatalogo } from '../models/producto.types.js';
import type { ProductosRepository } from '../repositories/productos.repository.js';
import type { ListarProductosQuery } from '../validations/productos.schema.js';

export const PRODUCTOS_POR_PAGINA = 20;

export class ProductosService {
  private readonly repository: ProductosRepository;

  constructor(repository: ProductosRepository) {
    this.repository = repository;
  }

  /**
   * Devuelve el catálogo paginado (de a 20 productos) para una cooperativa.
   */
  async obtenerCatalogo(query: ListarProductosQuery): Promise<ResultadoCatalogo> {
    const items = await this.repository.listarPorCooperativa(
      query.cooperativaId,
      query.pagina,
      PRODUCTOS_POR_PAGINA,
    );

    return {
      cooperativaId: query.cooperativaId,
      pagina: query.pagina,
      porPagina: PRODUCTOS_POR_PAGINA,
      items,
    };
  }
}
