import type { EstadoPedido, Pedido, ReporteVentas } from '../types/pedido';
import { apiRequest } from './apiClient';

export interface CrearPedidoPayload {
  cooperativaId: string;
  items: Array<{ productoId: string; cantidad: number; descuento?: number }>;
}

export async function crearPedidoApi(
  payload: CrearPedidoPayload,
  token?: string | null,
): Promise<Pedido> {
  return apiRequest<Pedido>('/pedidos', {
    method: 'POST',
    body: payload,
    token,
  });
}

export async function listarPedidosApi(token: string): Promise<Pedido[]> {
  const data = await apiRequest<{ items: Pedido[] }>('/pedidos', {
    token,
  });
  return data.items;
}

export async function cambiarEstadoPedidoApi(
  pedidoId: string,
  estado: EstadoPedido,
  token: string,
): Promise<Pedido> {
  return apiRequest<Pedido>(`/pedidos/${encodeURIComponent(pedidoId)}/estado`, {
    method: 'PATCH',
    body: { estado },
    token,
  });
}

export async function obtenerReporteVentasApi(
  token: string,
  mes?: string,
): Promise<ReporteVentas> {
  const query = mes && mes.trim().length > 0 ? `?mes=${encodeURIComponent(mes.trim())}` : '';
  return apiRequest<ReporteVentas>(`/reportes/ventas${query}`, {
    token,
  });
}
