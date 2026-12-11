import type { SqlClient } from '../db/mysql.js';
import {
  TECNICAS_PRODUCTO,
  type ProductoCatalogo,
  type ProductoGestion,
  type TecnicaProducto,
} from '../models/producto.types.js';

interface ProductoRow extends Record<string, unknown> {
  id: string;
  nombre: string;
  precio: number | string;
  stock: number | string;
  tecnica?: string;
}

interface ProductoGestionRow extends ProductoRow {
  cooperativa_id: string;
  activo: number | boolean;
}

const TECNICAS_VALIDAS: ReadonlySet<string> = new Set(TECNICAS_PRODUCTO);

function normalizarTecnica(valor: unknown): TecnicaProducto {
  if (typeof valor === 'string' && TECNICAS_VALIDAS.has(valor)) {
    return valor as TecnicaProducto;
  }
  return 'otros';
}

const SQL_LISTAR_PRODUCTOS_POR_COOPERATIVA = `
  SELECT id, nombre, precio_unitario AS precio, stock, tecnica
  FROM productos
  WHERE cooperativa_id = ? AND activo = 1
  ORDER BY nombre ASC, id ASC
  LIMIT ? OFFSET ?
`;

const SQL_LISTAR_PRODUCTOS_POR_COOPERATIVA_Y_TECNICA = `
  SELECT id, nombre, precio_unitario AS precio, stock, tecnica
  FROM productos
  WHERE cooperativa_id = ? AND activo = 1 AND tecnica = ?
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
   * Obtiene una página de productos activos pertenecientes a una cooperativa,
   * con filtro opcional por técnica artesanal.
   * Usa únicamente consultas parametrizadas y proyecta solo las columnas usadas por el front.
   */
  async listarPorCooperativa(
    cooperativaId: string,
    pagina: number,
    porPagina: number,
    tecnica?: TecnicaProducto,
  ): Promise<ProductoCatalogo[]> {
    const offset = (pagina - 1) * porPagina;
    const rows = tecnica
      ? await this.db.query<ProductoRow>(SQL_LISTAR_PRODUCTOS_POR_COOPERATIVA_Y_TECNICA, [
          cooperativaId,
          tecnica,
          porPagina,
          offset,
        ])
      : await this.db.query<ProductoRow>(SQL_LISTAR_PRODUCTOS_POR_COOPERATIVA, [
          cooperativaId,
          porPagina,
          offset,
        ]);

    return rows.map((row) => ({
      id: String(row.id),
      nombre: String(row.nombre),
      precio: Number(row.precio),
      stock: Number(row.stock),
      tecnica: normalizarTecnica(row.tecnica),
    }));
  }

  async buscarActivoPorId(id: string): Promise<ProductoGestion | null> {
    const rows = await this.db.query<ProductoGestionRow>(
      `SELECT id, cooperativa_id, nombre, precio_unitario AS precio, stock, tecnica, activo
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
      tecnica: normalizarTecnica(row.tecnica),
    };
  }

  async crear(producto: ProductoGestion): Promise<void> {
    await this.runStatement(
      `INSERT INTO productos (id, cooperativa_id, nombre, precio_unitario, stock, tecnica, activo)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [
        producto.id,
        producto.cooperativaId,
        producto.nombre,
        producto.precio,
        producto.stock,
        producto.tecnica,
      ],
    );
  }

  async actualizar(producto: ProductoGestion): Promise<void> {
    await this.runStatement(
      `UPDATE productos
       SET nombre = ?, precio_unitario = ?, stock = ?, tecnica = ?
       WHERE id = ? AND cooperativa_id = ? AND activo = 1`,
      [
        producto.nombre,
        producto.precio,
        producto.stock,
        producto.tecnica,
        producto.id,
        producto.cooperativaId,
      ],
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
