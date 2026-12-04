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
  comprador_id: string | null;
  estado: string;
  total: number | string;
  creado_en: string;
  actualizado_en: string;
}

interface PedidoItemRow extends Record<string, unknown> {
  id: string;
  pedido_id: string;
  producto_id: string;
  producto_nombre: string | null;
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

  private async cargarItemsDePedido(pedidoId: string): Promise<PedidoItem[]> {
    const itemRows = await this.db.query<PedidoItemRow>(
      `SELECT pi.id, pi.pedido_id, pi.producto_id, pr.nombre AS producto_nombre,
              pi.cantidad, pi.precio_unitario, pi.descuento
       FROM pedido_items pi
       LEFT JOIN productos pr ON pr.id = pi.producto_id
       WHERE pi.pedido_id = ?`,
      [pedidoId],
    );

    return itemRows.map((item) => ({
      id: String(item.id),
      productoId: String(item.producto_id),
      ...(item.producto_nombre ? { productoNombre: String(item.producto_nombre) } : {}),
      cantidad: Number(item.cantidad),
      precioUnitario: Number(item.precio_unitario),
      descuento: Number(item.descuento),
    }));
  }

  private mapearPedido(row: PedidoRow, items: PedidoItem[]): Pedido {
    return {
      id: String(row.id),
      cooperativaId: String(row.cooperativa_id),
      compradorId: row.comprador_id ? String(row.comprador_id) : null,
      estado: row.estado as EstadoPedido,
      total: Number(row.total),
      creadoEn: String(row.creado_en),
      actualizadoEn: String(row.actualizado_en),
      items,
    };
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
      `INSERT INTO pedidos (id, cooperativa_id, comprador_id, estado, total, creado_en, actualizado_en)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        pedido.id,
        pedido.cooperativaId,
        pedido.compradorId,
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
      `SELECT id, cooperativa_id, comprador_id, estado, total, creado_en, actualizado_en
       FROM pedidos
       WHERE id = ?`,
      [id],
    );
    const row = pedidoRows[0];
    if (!row) {
      return null;
    }

    const items = await this.cargarItemsDePedido(id);
    return this.mapearPedido(row, items);
  }

  async listarPedidosPorCooperativa(cooperativaId: string): Promise<Pedido[]> {
    const pedidoRows = await this.db.query<PedidoRow>(
      `SELECT id, cooperativa_id, comprador_id, estado, total, creado_en, actualizado_en
       FROM pedidos
       WHERE cooperativa_id = ?
       ORDER BY creado_en DESC`,
      [cooperativaId],
    );

    const resultado: Pedido[] = [];
    for (const row of pedidoRows) {
      const items = await this.cargarItemsDePedido(String(row.id));
      resultado.push(this.mapearPedido(row, items));
    }
    return resultado;
  }

  async listarPedidosPorComprador(compradorId: string): Promise<Pedido[]> {
    const pedidoRows = await this.db.query<PedidoRow>(
      `SELECT id, cooperativa_id, comprador_id, estado, total, creado_en, actualizado_en
       FROM pedidos
       WHERE comprador_id = ?
       ORDER BY creado_en DESC`,
      [compradorId],
    );

    const resultado: Pedido[] = [];
    for (const row of pedidoRows) {
      const items = await this.cargarItemsDePedido(String(row.id));
      resultado.push(this.mapearPedido(row, items));
    }
    return resultado;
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
