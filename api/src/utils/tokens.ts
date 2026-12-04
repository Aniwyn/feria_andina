import { createHmac, timingSafeEqual } from 'node:crypto';
import type { RolUsuario, UsuarioAutenticado } from '../models/auth.types.js';

interface TokenPayload {
  sub: string;
  email: string;
  nombre: string;
  rol: RolUsuario;
  cooperativaId: string | null;
  exp: number;
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24;

function firmarSegmento(data: string, secret: string): string {
  return createHmac('sha256', secret).update(data).digest('base64url');
}

/**
 * Emite un token Bearer firmado con HMAC-SHA256 sin dependencias externas.
 */
export function signAuthToken(
  usuario: UsuarioAutenticado,
  secret: string,
  ttlSeconds = DEFAULT_TTL_SECONDS,
): string {
  const payload: TokenPayload = {
    sub: usuario.id,
    email: usuario.email,
    nombre: usuario.nombre,
    rol: usuario.rol,
    cooperativaId: usuario.cooperativaId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = firmarSegmento(encoded, secret);
  return `${encoded}.${signature}`;
}

/**
 * Valida la firma HMAC-SHA256 (tiempo constante) y la expiración de un token Bearer.
 */
export function verifyAuthToken(token: string, secret: string): UsuarioAutenticado | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) {
    return null;
  }

  const expectedSig = firmarSegmento(encoded, secret);
  const bufProvided = Buffer.from(providedSig, 'utf8');
  const bufExpected = Buffer.from(expectedSig, 'utf8');
  if (bufProvided.length !== bufExpected.length || !timingSafeEqual(bufProvided, bufExpected)) {
    return null;
  }

  try {
    const raw: unknown = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (typeof raw !== 'object' || raw === null) {
      return null;
    }
    const data = raw as Partial<TokenPayload>;
    if (
      typeof data.sub !== 'string' ||
      typeof data.email !== 'string' ||
      typeof data.nombre !== 'string' ||
      (data.rol !== 'cooperativa' && data.rol !== 'comprador') ||
      (data.cooperativaId !== null && typeof data.cooperativaId !== 'string') ||
      typeof data.exp !== 'number'
    ) {
      return null;
    }
    if (data.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    return {
      id: data.sub,
      email: data.email,
      nombre: data.nombre,
      rol: data.rol,
      cooperativaId: data.cooperativaId,
    };
  } catch {
    return null;
  }
}
