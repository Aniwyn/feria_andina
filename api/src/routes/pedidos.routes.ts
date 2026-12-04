import { Router } from 'express';
import type { PedidosController } from '../controllers/pedidos.controller.js';
import {
  optionalAuth,
  requireAuth,
  requireRole,
  type UserTokenResolver,
} from '../middlewares/auth.js';

export function createPedidosRouter(
  controller: PedidosController,
  userResolver: UserTokenResolver,
): Router {
  const router = Router();
  const auth = requireAuth(userResolver);

  router.post('/', optionalAuth(userResolver), controller.crear);
  router.get('/', auth, controller.listar);
  router.get('/:id', auth, controller.obtenerPorId);
  router.patch('/:id/estado', auth, requireRole('cooperativa'), controller.actualizarEstado);

  return router;
}
