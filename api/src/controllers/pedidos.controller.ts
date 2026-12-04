import type { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser } from '../middlewares/auth.js';
import type { PedidosService } from '../services/pedidos.service.js';
import {
  actualizarEstadoBodySchema,
  crearPedidoBodySchema,
  pedidoIdParamsSchema,
} from '../validations/pedidos.schema.js';

export class PedidosController {
  private readonly service: PedidosService;

  constructor(service: PedidosService) {
    this.service = service;
  }

  crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = crearPedidoBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const mensaje = parsed.error.issues[0]?.message ?? 'Datos de pedido inválidos';
        res.status(400).json({ error: mensaje });
        return;
      }

      const usuario = getAuthenticatedUser(res);
      const compradorId = usuario?.rol === 'comprador' ? usuario.id : null;
      const pedido = await this.service.crearPedido(parsed.data, compradorId);
      res.status(201).json(pedido);
    } catch (error) {
      next(error);
    }
  };

  listar = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuario = getAuthenticatedUser(res);
      if (!usuario) {
        res.status(401).json({ error: 'Autenticación requerida' });
        return;
      }

      const items = await this.service.listarPedidosParaUsuario(usuario);
      res.status(200).json({ items });
    } catch (error) {
      next(error);
    }
  };

  obtenerPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuario = getAuthenticatedUser(res);
      if (!usuario) {
        res.status(401).json({ error: 'Autenticación requerida' });
        return;
      }

      const parsedParams = pedidoIdParamsSchema.safeParse(req.params);
      if (!parsedParams.success) {
        const mensaje = parsedParams.error.issues[0]?.message ?? 'ID de pedido inválido';
        res.status(400).json({ error: mensaje });
        return;
      }

      const pedido = await this.service.obtenerPedidoPorId(parsedParams.data.id, usuario);
      res.status(200).json(pedido);
    } catch (error) {
      next(error);
    }
  };

  actualizarEstado = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuario = getAuthenticatedUser(res);
      if (!usuario) {
        res.status(401).json({ error: 'Autenticación requerida' });
        return;
      }

      const parsedParams = pedidoIdParamsSchema.safeParse(req.params);
      if (!parsedParams.success) {
        const mensaje = parsedParams.error.issues[0]?.message ?? 'ID de pedido inválido';
        res.status(400).json({ error: mensaje });
        return;
      }

      const parsedBody = actualizarEstadoBodySchema.safeParse(req.body);
      if (!parsedBody.success) {
        const mensaje = parsedBody.error.issues[0]?.message ?? 'Estado de pedido inválido';
        res.status(400).json({ error: mensaje });
        return;
      }

      const pedido = await this.service.cambiarEstadoPedido(
        parsedParams.data.id,
        parsedBody.data.estado,
        usuario,
      );
      res.status(200).json(pedido);
    } catch (error) {
      next(error);
    }
  };
}
