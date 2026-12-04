import type { SqlClient } from '../db/mysql.js';
import type { ProductoCatalogo, ProductoGestion } from '../models/producto.types.js';

interface ProductoRow extends Record<string, unknown> {
  id: string;
  nombre: string;
  precio: number | string;
  stock: number | string;
}

interface ProductoGestionRow extends ProductoRow {
  cooperativa_id: string;
  activo: number | boolean;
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

  private async runStatement(sql: string, params: readonly unknown[]): Promise<void> {
    if (this.db.execute) {
      await this.db.execute(sql, params);
      return;
    }
    await this.db.query(sql, params);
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

  async buscarActivoPorId(id: string): Promise<ProductoGestion | null> {
    const rows = await this.db.query<ProductoGestionRow>(
      `SELECT id, cooperativa_id, nombre, precio_unitario AS precio, stock, activo
       FROM productos
       WHERE id = ? AND activo = 1`,
      [id],
    );
    const row = rows[0];
    if (!row) {
      return null;
    }
    return {
      id: String(row.id),
      cooperativaId: String(row.cooperativa_id),
      nombre: String(row.nombre),
      precio: Number(row.precio),
      stock: Number(row.stock),
    };
  }

  async crear(producto: ProductoGestion): Promise<void> {
    await this.runStatement(
      `INSERT INTO productos (id, cooperativa_id, nombre, precio_unitario, stock, activo)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [producto.id, producto.cooperativaId, producto.nombre, producto.precio, producto.stock],
    );
  }

  async actualizar(producto: ProductoGestion): Promise<void> {
    await this.runStatement(
      `UPDATE productos
       SET nombre = ?, precio_unitario = ?, stock = ?
       WHERE id = ? AND cooperativa_id = ? AND activo = 1`,
      [producto.nombre, producto.precio, producto.stock, producto.id, producto.cooperativaId],
    );
  }

  async desactivar(id: string, cooperativaId: string): Promise<void> {
    await this.runStatement(
      `UPDATE productos
       SET activo = 0
       WHERE id = ? AND cooperativa_id = ? AND activo = 1`,
      [id, cooperativaId],
    );
  }
}
