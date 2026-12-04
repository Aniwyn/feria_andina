import cors from 'cors';
import express, { type Express } from 'express';
import { ProductosController } from './controllers/productos.controller.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { createProductosRouter } from './routes/productos.routes.js';
import type { ProductosService } from './services/productos.service.js';

export interface AppDependencies {
  productosService: ProductosService;
}

/**
 * Construye la instancia de Express sin abrir ningún puerto (testeable con Supertest).
 */
export function createApp({ productosService }: AppDependencies): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const productosController = new ProductosController(productosService);
  app.use('/productos', createProductosRouter(productosController));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Recurso no encontrado' });
  });

  app.use(errorHandler);

  return app;
}
