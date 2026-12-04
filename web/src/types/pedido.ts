export type EstadoPedido = 'recibido' | 'preparado' | 'entregado' | 'cancelado';

export interface ItemCarrito {
  productoId: string;
  nombre: string;
  precio: number;
  stockDisponible: number;
  cantidad: number;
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

export interface VentaPorProducto {
  productoId: string;
  nombre: string;
  unidades: number;
  total: number;
}

export interface VentaPorMes {
  mes: string;
  cantidadPedidos: number;
  unidades: number;
  total: number;
}

export interface ReporteVentas {
  cooperativaId: string;
  mesFiltro: string | null;
  resumen: {
    totalVendido: number;
    cantidadPedidos: number;
    unidadesVendidas: number;
  };
  porProducto: VentaPorProducto[];
  porMes: VentaPorMes[];
}
