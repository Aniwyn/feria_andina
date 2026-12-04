import { Router } from 'express';
import type { PedidosController } from '../controllers/pedidos.controller.js';
import { requireCooperativaAuth, type TokenResolver } from '../middlewares/auth.js';

export function createPedidosRouter(
  controller: PedidosController,
  tokenResolver: TokenResolver,
): Router {
  const router = Router();
  const auth = requireCooperativaAuth(tokenResolver);

  router.post('/', controller.crear);
  router.get('/:id', auth, controller.obtenerPorId);
  router.patch('/:id/estado', auth, controller.actualizarEstado);

  return router;
}
