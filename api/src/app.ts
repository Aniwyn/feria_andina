import cors from 'cors';
import express, { type Express } from 'express';
import { PedidosController } from './controllers/pedidos.controller.js';
import { ProductosController } from './controllers/productos.controller.js';
import { createMapTokenResolver, type TokenResolver } from './middlewares/auth.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { createPedidosRouter } from './routes/pedidos.routes.js';
import { createProductosRouter } from './routes/productos.routes.js';
import type { PedidosService } from './services/pedidos.service.js';
import type { ProductosService } from './services/productos.service.js';

export interface AppDependencies {
  productosService: ProductosService;
  pedidosService?: PedidosService;
  tokenResolver?: TokenResolver;
}

/**
 * Construye la instancia de Express sin abrir ningún puerto (testeable con Supertest).
 */
export function createApp({
  productosService,
  pedidosService,
  tokenResolver = createMapTokenResolver({}),
}: AppDependencies): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const productosController = new ProductosController(productosService);
  app.use('/productos', createProductosRouter(productosController));

  if (pedidosService) {
    const pedidosController = new PedidosController(pedidosService);
    app.use('/pedidos', createPedidosRouter(pedidosController, tokenResolver));
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Recurso no encontrado' });
  });

  app.use(errorHandler);

  return app;
}
