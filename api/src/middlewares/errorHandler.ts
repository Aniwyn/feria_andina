import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';

/**
 * Middleware centralizado de errores.
 * Garantiza un formato JSON consistente { error: string } sin exponer detalles internos.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  void _next;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'JSON inválido en el cuerpo de la solicitud' });
    return;
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[API Error]', err);
  }

  res.status(500).json({ error: 'Error interno del servidor' });
}
