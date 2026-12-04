import { Router } from 'express';
import type { ProductosController } from '../controllers/productos.controller.js';

export function createProductosRouter(controller: ProductosController): Router {
  const router = Router();
  router.get('/', controller.listar);
  return router;
}
