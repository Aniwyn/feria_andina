import { Router } from 'express';
import type { ProductosController } from '../controllers/productos.controller.js';
import { requireAuth, requireRole, type UserTokenResolver } from '../middlewares/auth.js';

export function createProductosRouter(
  controller: ProductosController,
  userResolver?: UserTokenResolver,
): Router {
  const router = Router();
  router.get('/', controller.listar);

  if (userResolver) {
    const auth = requireAuth(userResolver);
    const soloCooperativa = requireRole('cooperativa');
    router.post('/', auth, soloCooperativa, controller.crear);
    router.put('/:id', auth, soloCooperativa, controller.actualizar);
    router.delete('/:id', auth, soloCooperativa, controller.eliminar);
  }

  return router;
}
