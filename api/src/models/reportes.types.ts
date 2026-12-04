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

export interface ResumenVentas {
  totalVendido: number;
  cantidadPedidos: number;
  unidadesVendidas: number;
}

export interface ReporteVentas {
  cooperativaId: string;
  mesFiltro: string | null;
  resumen: ResumenVentas;
  porProducto: VentaPorProducto[];
  porMes: VentaPorMes[];
}
