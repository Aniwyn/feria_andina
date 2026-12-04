const DEFAULT_API_URL = 'http://localhost:3001';

export function obtenerApiUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  return configured && configured.length > 0 ? configured.replace(/\/+$/, '') : DEFAULT_API_URL;
}

export function extraerMensajeError(payload: unknown): string | null {
  if (typeof payload === 'object' && payload !== null && 'error' in payload) {
    const posibleError = (payload as { error: unknown }).error;
    if (typeof posibleError === 'string' && posibleError.trim().length > 0) {
      return posibleError;
    }
  }
  return null;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${obtenerApiUrl()}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (!response.ok) {
    let mensaje = `Error en la solicitud (HTTP ${response.status})`;
    try {
      const cuerpo: unknown = await response.json();
      const errorApi = extraerMensajeError(cuerpo);
      if (errorApi) {
        mensaje = errorApi;
      }
    } catch {
      // Mantiene el mensaje con código HTTP si la respuesta no es JSON.
    }
    throw new Error(mensaje);
  }

  return (await response.json()) as T;
}
