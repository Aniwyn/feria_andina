import cors from 'cors';
import express, { type Express } from 'express';
import { AuthController } from './controllers/auth.controller.js';
import { PedidosController } from './controllers/pedidos.controller.js';
import { ProductosController } from './controllers/productos.controller.js';
import { ReportesController } from './controllers/reportes.controller.js';
import {
  createCombinedUserResolver,
  createMapTokenResolver,
  type TokenResolver,
  type UserTokenResolver,
} from './middlewares/auth.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { createAuthRouter, createCooperativasRouter } from './routes/auth.routes.js';
import { createPedidosRouter } from './routes/pedidos.routes.js';
import { createProductosRouter } from './routes/productos.routes.js';
import { createReportesRouter } from './routes/reportes.routes.js';
import type { AuthService } from './services/auth.service.js';
import type { PedidosService } from './services/pedidos.service.js';
import type { ProductosService } from './services/productos.service.js';
import type { ReportesService } from './services/reportes.service.js';

export interface AppDependencies {
  productosService: ProductosService;
  pedidosService?: PedidosService;
  authService?: AuthService;
  reportesService?: ReportesService;
  tokenResolver?: TokenResolver;
  userResolver?: UserTokenResolver;
  authSecret?: string;
}

/**
 * Construye la instancia de Express sin abrir ningún puerto (testeable con Supertest).
 */
export function createApp({
  productosService,
  pedidosService,
  authService,
  reportesService,
  tokenResolver = createMapTokenResolver({}),
  userResolver,
  authSecret = 'feria-andina-test-secret-local',
}: AppDependencies): Express {
  const app = express();
  const resolvedUserResolver =
    userResolver ?? createCombinedUserResolver(authSecret, tokenResolver);

  app.use(cors());
  app.use(express.json());

  if (authService) {
    const authController = new AuthController(authService);
    app.use('/auth', createAuthRouter(authController, resolvedUserResolver));
    app.use('/cooperativas', createCooperativasRouter(authController));
  }

  const productosController = new ProductosController(productosService);
  app.use('/productos', createProductosRouter(productosController, resolvedUserResolver));

  if (pedidosService) {
    const pedidosController = new PedidosController(pedidosService);
    app.use('/pedidos', createPedidosRouter(pedidosController, resolvedUserResolver));
  }

  if (reportesService) {
    const reportesController = new ReportesController(reportesService);
    app.use('/reportes', createReportesRouter(reportesController, resolvedUserResolver));
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Recurso no encontrado' });
  });

  app.use(errorHandler);

  return app;
}
