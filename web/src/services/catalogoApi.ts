import type { RespuestaCatalogo } from '../types/producto';

const DEFAULT_API_URL = 'http://localhost:3001';

function obtenerApiUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  return configured && configured.length > 0 ? configured.replace(/\/+$/, '') : DEFAULT_API_URL;
}

function extraerMensajeError(payload: unknown): string | null {
  if (typeof payload === 'object' && payload !== null && 'error' in payload) {
    const posibleError = (payload as { error: unknown }).error;
    if (typeof posibleError === 'string' && posibleError.trim().length > 0) {
      return posibleError;
    }
  }
  return null;
}

/**
 * Consulta GET /productos filtrando por cooperativa y página.
 */
export async function obtenerProductosPorCooperativa(
  cooperativaId: string,
  pagina = 1,
  signal?: AbortSignal,
): Promise<RespuestaCatalogo> {
  const params = new URLSearchParams({
    cooperativaId,
    pagina: String(pagina),
  });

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
