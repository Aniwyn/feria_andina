import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { RolUsuario, UsuarioAutenticado } from '../models/auth.types.js';
import { verifyAuthToken } from '../utils/tokens.js';

export type TokenResolver = (token: string) => string | null;
export type UserTokenResolver = (token: string) => UsuarioAutenticado | null;

function tokensIguales(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

/**
 * Crea un resolvedor de tokens estáticos por cooperativa usando comparación en tiempo constante.
 */
export function createMapTokenResolver(
  tokenToCooperativa: Readonly<Record<string, string>>,
): TokenResolver {
  const entries = Object.entries(tokenToCooperativa);

  return (token: string): string | null => {
    for (const [configuredToken, cooperativaId] of entries) {
      if (tokensIguales(token, configuredToken)) {
        return cooperativaId;
      }
    }
    return null;
  };
}

/**
 * Combina validación de tokens firmados (login) con tokens estáticos de cooperativa.
 */
export function createCombinedUserResolver(
  authSecret: string,
  legacyCooperativaResolver?: TokenResolver,
): UserTokenResolver {
  return (token: string): UsuarioAutenticado | null => {
    const fromSigned = verifyAuthToken(token, authSecret);
    if (fromSigned) {
      return fromSigned;
    }

    if (legacyCooperativaResolver) {
      const cooperativaId = legacyCooperativaResolver(token);
      if (cooperativaId) {
        return {
          id: `token-${cooperativaId}`,
          email: `${cooperativaId}@feriaandina.local`,
          nombre: `Cooperativa ${cooperativaId}`,
          rol: 'cooperativa',
          cooperativaId,
        };
      }
    }

    return null;
  };
}

/**
 * Parsea la variable COOPERATIVA_TOKENS con formato "token1:coop-1,token2:coop-2".
 */
export function parseCooperativaTokens(raw: string): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const par of raw.split(',')) {
    const trimmed = par.trim();
    if (!trimmed) {
      continue;
    }
    const separador = trimmed.indexOf(':');
    if (separador <= 0 || separador === trimmed.length - 1) {
      continue;
    }
    const token = trimmed.slice(0, separador).trim();
    const cooperativaId = trimmed.slice(separador + 1).trim();
    if (token && cooperativaId) {
      mapa[token] = cooperativaId;
    }
  }
  return mapa;
}

function extraerBearerToken(req: Request): string | null {
  const header = req.header('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

/**
 * Extrae el usuario autenticado de res.locals sin usar any.
 */
export function getAuthenticatedUser(res: Response): UsuarioAutenticado | null {
  const value: unknown = res.locals.usuarioAutenticado;
  if (typeof value === 'object' && value !== null && 'id' in value && 'rol' in value) {
    return value as UsuarioAutenticado;
  }
  return null;
}

/**
 * Middleware que exige un token Bearer válido y expone res.locals.usuarioAutenticado.
 */
export function requireAuth(resolveUser: UserTokenResolver): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = extraerBearerToken(req);
    const usuario = token ? resolveUser(token) : null;
    if (!usuario) {
      res.status(401).json({ error: 'Autenticación requerida' });
      return;
    }

    res.locals.usuarioAutenticado = usuario;
    if (usuario.cooperativaId) {
      res.locals.cooperativaAutenticadaId = usuario.cooperativaId;
    }
    next();
  };
}

/**
 * Middleware opcional: si llega un Bearer válido adjunta el usuario; si no llega, continúa.
 */
export function optionalAuth(resolveUser: UserTokenResolver): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = extraerBearerToken(req);
    if (token) {
      const usuario = resolveUser(token);
      if (usuario) {
        res.locals.usuarioAutenticado = usuario;
        if (usuario.cooperativaId) {
          res.locals.cooperativaAutenticadaId = usuario.cooperativaId;
        }
      }
    }
    next();
  };
}

/**
 * Middleware que restringe la ruta a un rol específico (cooperativa o comprador).
 */
export function requireRole(rol: RolUsuario): RequestHandler {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const usuario = getAuthenticatedUser(res);
    if (!usuario) {
      res.status(401).json({ error: 'Autenticación requerida' });
      return;
    }
    if (usuario.rol !== rol) {
      res.status(403).json({ error: 'No tenés permiso para realizar esta acción' });
      return;
    }
    if (rol === 'cooperativa' && !usuario.cooperativaId) {
      res.status(403).json({ error: 'El usuario no tiene una cooperativa asignada' });
      return;
    }
    next();
  };
}

/**
 * Alias de compatibilidad para rutas que solo aceptan TokenResolver simple de cooperativa.
 */
export function requireCooperativaAuth(resolveToken: TokenResolver): RequestHandler {
  const userResolver: UserTokenResolver = (token) => {
    const cooperativaId = resolveToken(token);
    if (!cooperativaId) {
      return null;
    }
    return {
      id: `token-${cooperativaId}`,
      email: `${cooperativaId}@feriaandina.local`,
      nombre: `Cooperativa ${cooperativaId}`,
      rol: 'cooperativa',
      cooperativaId,
    };
  };
  return requireAuth(userResolver);
}
