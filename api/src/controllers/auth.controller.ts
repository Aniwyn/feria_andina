import type { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser } from '../middlewares/auth.js';
import type { AuthService } from '../services/auth.service.js';
import { loginBodySchema } from '../validations/auth.schema.js';

export class AuthController {
  private readonly service: AuthService;

  constructor(service: AuthService) {
    this.service = service;
  }

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = loginBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const mensaje = parsed.error.issues[0]?.message ?? 'Datos de login inválidos';
        res.status(400).json({ error: mensaje });
        return;
      }

      const resultado = await this.service.login(parsed.data);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  me = (_req: Request, res: Response): void => {
    const usuario = getAuthenticatedUser(res);
    if (!usuario) {
      res.status(401).json({ error: 'Autenticación requerida' });
      return;
    }
    res.status(200).json({ usuario });
  };

  listarCooperativas = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const items = await this.service.listarCooperativas();
      res.status(200).json({ items });
    } catch (error) {
      next(error);
    }
  };
}
