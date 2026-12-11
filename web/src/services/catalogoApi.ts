import type {
  Cooperativa,
  ProductoGestion,
  RespuestaCatalogo,
  TecnicaProducto,
} from '../types/producto';
import { apiRequest, extraerMensajeError, obtenerApiUrl } from './apiClient';

/**
 * Consulta GET /productos filtrando por cooperativa, página y técnica opcional.
 */
export async function obtenerProductosPorCooperativa(
  cooperativaId: string,
  pagina = 1,
  signal?: AbortSignal,
  tecnica?: TecnicaProducto | null,
): Promise<RespuestaCatalogo> {
  const params = new URLSearchParams({
    cooperativaId,
    pagina: String(pagina),
  });
  if (tecnica) {
    params.set('tecnica', tecnica);
  }

  const response = await fetch(`${obtenerApiUrl()}/productos?${params.toString()}`, {
    signal,
  });

  if (!response.ok) {
    let mensaje = `Error al cargar el catálogo (HTTP ${response.status})`;
    try {
      const cuerpo: unknown = await response.json();
      const errorApi = extraerMensajeError(cuerpo);
      if (errorApi) {
        mensaje = errorApi;
      }
    } catch {
      // Mantiene el mensaje genérico con código HTTP si la respuesta no es JSON.
    }
    throw new Error(mensaje);
  }

  return (await response.json()) as RespuestaCatalogo;
}

export async function listarCooperativas(): Promise<Cooperativa[]> {
  const data = await apiRequest<{ items: Cooperativa[] }>('/cooperativas');
  return data.items;
}

export interface CrearProductoPayload {
  nombre: string;
  precio: number;
  stock: number;
  tecnica?: TecnicaProducto;
}

export async function crearProductoApi(
  payload: CrearProductoPayload,
  token: string,
): Promise<ProductoGestion> {
  return apiRequest<ProductoGestion>('/productos', {
    method: 'POST',
    body: payload,
    token,
  });
}

export async function actualizarProductoApi(
  id: string,
  payload: Partial<CrearProductoPayload>,
  token: string,
): Promise<ProductoGestion> {
  return apiRequest<ProductoGestion>(`/productos/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
    token,
  });
}

export async function eliminarProductoApi(
  id: string,
  token: string,
): Promise<{ id: string; eliminado: true }> {
  return apiRequest<{ id: string; eliminado: true }>(`/productos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}
