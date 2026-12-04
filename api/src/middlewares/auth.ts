import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

export type TokenResolver = (token: string) => string | null;

function tokensIguales(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

/**
 * Crea un resolvedor de tokens usando comparación en tiempo constante.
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

/**
 * Middleware de autenticación Bearer para proteger operaciones sobre pedidos por cooperativa.
 */
export function requireCooperativaAuth(resolveToken: TokenResolver): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.header('authorization');
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Autenticación requerida' });
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    const cooperativaId = token.length > 0 ? resolveToken(token) : null;
    if (!cooperativaId) {
      res.status(401).json({ error: 'Autenticación requerida' });
      return;
    }

    res.locals.cooperativaAutenticadaId = cooperativaId;
    next();
  };
}
