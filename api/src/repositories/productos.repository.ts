import type { SqlClient } from '../db/mysql.js';
import type { ProductoCatalogo } from '../models/producto.types.js';

interface ProductoRow extends Record<string, unknown> {
  id: string;
  nombre: string;
  precio: number | string;
  stock: number | string;
}

const SQL_LISTAR_PRODUCTOS_POR_COOPERATIVA = `
  SELECT id, nombre, precio_unitario AS precio, stock
  FROM productos
  WHERE cooperativa_id = ? AND activo = 1
  ORDER BY nombre ASC, id ASC
  LIMIT ? OFFSET ?
`;

export class ProductosRepository {
  private readonly db: SqlClient;

  constructor(db: SqlClient) {
    this.db = db;
  }

  /**
   * Obtiene una página de productos activos pertenecientes a una cooperativa.
   * Usa únicamente consultas parametrizadas y proyecta solo las columnas usadas por el front.
   */
  async listarPorCooperativa(
    cooperativaId: string,
    pagina: number,
    porPagina: number,
  ): Promise<ProductoCatalogo[]> {
    const offset = (pagina - 1) * porPagina;
    const rows = await this.db.query<ProductoRow>(SQL_LISTAR_PRODUCTOS_POR_COOPERATIVA, [
      cooperativaId,
      porPagina,
      offset,
    ]);

    return rows.map((row) => ({
      id: String(row.id),
      nombre: String(row.nombre),
      precio: Number(row.precio),
      stock: Number(row.stock),
    }));
  }
}
