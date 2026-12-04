import { Router } from 'express';
import type { AuthController } from '../controllers/auth.controller.js';
import { requireAuth, type UserTokenResolver } from '../middlewares/auth.js';

export function createAuthRouter(
  controller: AuthController,
  userResolver: UserTokenResolver,
): Router {
  const router = Router();
  router.post('/login', controller.login);
  router.get('/me', requireAuth(userResolver), controller.me);
  return router;
}

export function createCooperativasRouter(controller: AuthController): Router {
  const router = Router();
  router.get('/', controller.listarCooperativas);
  return router;
}
