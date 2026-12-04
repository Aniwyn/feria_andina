import type { SqlClient } from '../db/mysql.js';
import type { VentaPorMes, VentaPorProducto } from '../models/reportes.types.js';

interface VentaProductoRow extends Record<string, unknown> {
  productoId: string;
  nombre: string;
  unidades: number | string;
  total: number | string;
}

interface VentaMesRow extends Record<string, unknown> {
  mes: string;
  cantidadPedidos: number | string;
  unidades: number | string;
  total: number | string;
}

function redondear(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export class ReportesRepository {
  private readonly db: SqlClient;

  constructor(db: SqlClient) {
    this.db = db;
  }

  /**
   * Agrupa ventas confirmadas (no canceladas) por producto para una cooperativa.
   */
  async ventasPorProducto(cooperativaId: string, mes?: string): Promise<VentaPorProducto[]> {
    const params: unknown[] = [cooperativaId];
    let filtroMes = '';
    if (mes) {
      filtroMes = 'AND SUBSTR(p.creado_en, 1, 7) = ?';
      params.push(mes);
    }

    const sql = `
      SELECT
        pi.producto_id AS productoId,
        COALESCE(pr.nombre, pi.producto_id) AS nombre,
        SUM(pi.cantidad) AS unidades,
        ROUND(SUM(pi.precio_unitario * pi.cantidad * (1 - pi.descuento)), 2) AS total
      FROM pedido_items pi
      INNER JOIN pedidos p ON p.id = pi.pedido_id
      LEFT JOIN productos pr ON pr.id = pi.producto_id
      WHERE p.cooperativa_id = ? AND p.estado <> 'cancelado' ${filtroMes}
      GROUP BY pi.producto_id, pr.nombre
      ORDER BY total DESC, unidades DESC, nombre ASC
    `;

    const rows = await this.db.query<VentaProductoRow>(sql, params);
    return rows.map((row) => ({
      productoId: String(row.productoId),
      nombre: String(row.nombre),
      unidades: Number(row.unidades),
      total: redondear(Number(row.total)),
    }));
  }

  /**
   * Agrupa ventas confirmadas (no canceladas) por mes (YYYY-MM) para una cooperativa.
   */
  async ventasPorMes(cooperativaId: string, mes?: string): Promise<VentaPorMes[]> {
    const params: unknown[] = [cooperativaId];
    let filtroMes = '';
    if (mes) {
      filtroMes = 'AND SUBSTR(p.creado_en, 1, 7) = ?';
      params.push(mes);
    }

    const sql = `
      SELECT
        SUBSTR(p.creado_en, 1, 7) AS mes,
        COUNT(DISTINCT p.id) AS cantidadPedidos,
        COALESCE(SUM(pi.cantidad), 0) AS unidades,
        ROUND(SUM(pi.precio_unitario * pi.cantidad * (1 - pi.descuento)), 2) AS total
      FROM pedidos p
      LEFT JOIN pedido_items pi ON pi.pedido_id = p.id
      WHERE p.cooperativa_id = ? AND p.estado <> 'cancelado' ${filtroMes}
      GROUP BY SUBSTR(p.creado_en, 1, 7)
      ORDER BY mes DESC
    `;

    const rows = await this.db.query<VentaMesRow>(sql, params);
    return rows.map((row) => ({
      mes: String(row.mes),
      cantidadPedidos: Number(row.cantidadPedidos),
      unidades: Number(row.unidades),
      total: redondear(Number(row.total)),
    }));
  }
}
