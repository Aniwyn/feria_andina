import { Router } from 'express';
import type { PedidosController } from '../controllers/pedidos.controller.js';

export function createPedidosRouter(controller: PedidosController): Router {
  const router = Router();
  router.post('/', controller.crear);
  router.get('/:id', controller.obtenerPorId);
  router.patch('/:id/estado', controller.actualizarEstado);
  return router;
}
