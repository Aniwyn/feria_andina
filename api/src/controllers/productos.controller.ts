import type { NextFunction, Request, Response } from 'express';
import type { ProductosService } from '../services/productos.service.js';
import { listarProductosQuerySchema } from '../validations/productos.schema.js';

export class ProductosController {
  private readonly service: ProductosService;

  constructor(service: ProductosService) {
    this.service = service;
  }

  listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = listarProductosQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        const mensaje = parsed.error.issues[0]?.message ?? 'Parámetros de consulta inválidos';
        res.status(400).json({ error: mensaje });
        return;
      }

      const resultado = await this.service.obtenerCatalogo(parsed.data);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}
