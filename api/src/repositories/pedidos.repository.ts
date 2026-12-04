import type { SqlClient } from '../db/mysql.js';
import type {
  Cooperativa,
  EstadoPedido,
  Pedido,
  PedidoItem,
  Producto,
} from '../models/pedidos.types.js';

interface CooperativaRow extends Record<string, unknown> {
  id: string;
  nombre: string;
  localidad: string;
  activa: number | boolean;
}

interface ProductoRow extends Record<string, unknown> {
  id: string;
  cooperativa_id: string;
  nombre: string;
  precio_unitario: number | string;
  stock: number | string;
  activo: number | boolean;
}

interface PedidoRow extends Record<string, unknown> {
  id: string;
  cooperativa_id: string;
  estado: string;
  total: number | string;
  creado_en: string;
  actualizado_en: string;
}

interface PedidoItemRow extends Record<string, unknown> {
  id: string;
  producto_id: string;
  cantidad: number | string;
  precio_unitario: number | string;
  descuento: number | string;
}

export class PedidosRepository {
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

  async buscarCooperativaPorId(id: string): Promise<Cooperativa | null> {
    const rows = await this.db.query<CooperativaRow>(
      'SELECT id, nombre, localidad, activa FROM cooperativas WHERE id = ?',
      [id],
    );
    const row = rows[0];
    if (!row) {
      return null;
    }
    return {
      id: String(row.id),
      nombre: String(row.nombre),
      localidad: String(row.localidad),
      activa: Boolean(row.activa),
    };
  }

  async buscarProductoPorId(id: string): Promise<Producto | null> {
    const rows = await this.db.query<ProductoRow>(
      'SELECT id, cooperativa_id, nombre, precio_unitario, stock, activo FROM productos WHERE id = ?',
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
      precioUnitario: Number(row.precio_unitario),
      stock: Number(row.stock),
      activo: Boolean(row.activo),
    };
  }

  async actualizarStockProducto(productoId: string, nuevoStock: number): Promise<void> {
    await this.runStatement('UPDATE productos SET stock = ? WHERE id = ?', [
      nuevoStock,
      productoId,
    ]);
  }

  async guardarPedido(pedido: Pedido): Promise<void> {
    await this.runStatement(
      `INSERT INTO pedidos (id, cooperativa_id, estado, total, creado_en, actualizado_en)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        pedido.id,
        pedido.cooperativaId,
        pedido.estado,
        pedido.total,
        pedido.creadoEn,
        pedido.actualizadoEn,
      ],
    );

    for (const item of pedido.items) {
      await this.runStatement(
        `INSERT INTO pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario, descuento)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          pedido.id,
          item.productoId,
          item.cantidad,
          item.precioUnitario,
          item.descuento,
        ],
      );
    }
  }

  async buscarPedidoPorId(id: string): Promise<Pedido | null> {
    const pedidoRows = await this.db.query<PedidoRow>(
      `SELECT id, cooperativa_id, estado, total, creado_en, actualizado_en
       FROM pedidos
       WHERE id = ?`,
      [id],
    );
    const row = pedidoRows[0];
    if (!row) {
      return null;
    }

    const itemRows = await this.db.query<PedidoItemRow>(
      `SELECT id, producto_id, cantidad, precio_unitario, descuento
       FROM pedido_items
       WHERE pedido_id = ?`,
      [id],
    );

    const items: PedidoItem[] = itemRows.map((item) => ({
      id: String(item.id),
      productoId: String(item.producto_id),
      cantidad: Number(item.cantidad),
      precioUnitario: Number(item.precio_unitario),
      descuento: Number(item.descuento),
    }));

    return {
      id: String(row.id),
      cooperativaId: String(row.cooperativa_id),
      estado: row.estado as EstadoPedido,
      total: Number(row.total),
      creadoEn: String(row.creado_en),
      actualizadoEn: String(row.actualizado_en),
      items,
    };
  }

  async actualizarEstadoPedido(
    id: string,
    estado: EstadoPedido,
    actualizadoEn: string,
  ): Promise<void> {
    await this.runStatement('UPDATE pedidos SET estado = ?, actualizado_en = ? WHERE id = ?', [
      estado,
      actualizadoEn,
      id,
    ]);
  }
}
