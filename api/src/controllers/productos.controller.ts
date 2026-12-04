import type { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser } from '../middlewares/auth.js';
import type { ProductosService } from '../services/productos.service.js';
import {
  actualizarProductoBodySchema,
  crearProductoBodySchema,
  listarProductosQuerySchema,
  productoIdParamsSchema,
} from '../validations/productos.schema.js';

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

  crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuario = getAuthenticatedUser(res);
      if (!usuario?.cooperativaId) {
        res.status(403).json({ error: 'No tenés permiso para crear productos' });
        return;
      }

      const parsed = crearProductoBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const mensaje = parsed.error.issues[0]?.message ?? 'Datos de producto inválidos';
        res.status(400).json({ error: mensaje });
        return;
      }

      const creado = await this.service.crearProducto(usuario.cooperativaId, parsed.data);
      res.status(201).json(creado);
    } catch (error) {
      next(error);
    }
  };

  actualizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuario = getAuthenticatedUser(res);
      if (!usuario?.cooperativaId) {
        res.status(403).json({ error: 'No tenés permiso para modificar productos' });
        return;
      }

      const parsedParams = productoIdParamsSchema.safeParse(req.params);
      if (!parsedParams.success) {
        const mensaje = parsedParams.error.issues[0]?.message ?? 'ID de producto inválido';
        res.status(400).json({ error: mensaje });
        return;
      }

      const parsedBody = actualizarProductoBodySchema.safeParse(req.body);
      if (!parsedBody.success) {
        const mensaje = parsedBody.error.issues[0]?.message ?? 'Datos de actualización inválidos';
        res.status(400).json({ error: mensaje });
        return;
      }

      const actualizado = await this.service.actualizarProducto(
        parsedParams.data.id,
        usuario.cooperativaId,
        parsedBody.data,
      );
      res.status(200).json(actualizado);
    } catch (error) {
      next(error);
    }
  };

  eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuario = getAuthenticatedUser(res);
      if (!usuario?.cooperativaId) {
        res.status(403).json({ error: 'No tenés permiso para eliminar productos' });
        return;
      }

      const parsedParams = productoIdParamsSchema.safeParse(req.params);
      if (!parsedParams.success) {
        const mensaje = parsedParams.error.issues[0]?.message ?? 'ID de producto inválido';
        res.status(400).json({ error: mensaje });
        return;
      }

      const resultado = await this.service.eliminarProducto(
        parsedParams.data.id,
        usuario.cooperativaId,
      );
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}
