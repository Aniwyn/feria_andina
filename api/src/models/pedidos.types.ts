export type EstadoPedido = 'recibido' | 'preparado' | 'entregado' | 'cancelado';

export interface Cooperativa {
  id: string;
  nombre: string;
  localidad: string;
  activa: boolean;
}

export interface Producto {
  id: string;
  cooperativaId: string;
  nombre: string;
  precioUnitario: number;
  stock: number;
  activo: boolean;
}

export interface PedidoItem {
  id: string;
  productoId: string;
  productoNombre?: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
}

export interface Pedido {
  id: string;
  cooperativaId: string;
  compradorId: string | null;
  estado: EstadoPedido;
  total: number;
  creadoEn: string;
  actualizadoEn: string;
  items: PedidoItem[];
}

export interface ItemCalculoPedido {
  precioUnitario: number;
  cantidad: number;
  descuento?: number;
}
