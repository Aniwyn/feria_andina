import 'dotenv/config';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createMysqlClient } from './db/mysql.js';
import {
  createCombinedUserResolver,
  createMapTokenResolver,
  parseCooperativaTokens,
} from './middlewares/auth.js';
import { AuthRepository } from './repositories/auth.repository.js';
import { PedidosRepository } from './repositories/pedidos.repository.js';
import { ProductosRepository } from './repositories/productos.repository.js';
import { ReportesRepository } from './repositories/reportes.repository.js';
import { AuthService } from './services/auth.service.js';
import { PedidosService } from './services/pedidos.service.js';
import { ProductosService } from './services/productos.service.js';
import { ReportesService } from './services/reportes.service.js';

const env = loadEnv();
const mysqlHandle = createMysqlClient(env);

const authRepository = new AuthRepository(mysqlHandle.client);
const authService = new AuthService(authRepository, env.AUTH_SECRET);

const productosRepository = new ProductosRepository(mysqlHandle.client);
const productosService = new ProductosService(productosRepository);

const pedidosRepository = new PedidosRepository(mysqlHandle.client);
const pedidosService = new PedidosService(pedidosRepository);

const reportesRepository = new ReportesRepository(mysqlHandle.client);
const reportesService = new ReportesService(reportesRepository);

const legacyTokenResolver = createMapTokenResolver(parseCooperativaTokens(env.COOPERATIVA_TOKENS));
const userResolver = createCombinedUserResolver(env.AUTH_SECRET, legacyTokenResolver);

const app = createApp({
  productosService,
  pedidosService,
  authService,
  reportesService,
  userResolver,
  authSecret: env.AUTH_SECRET,
});

const server = app.listen(env.PORT, () => {
  console.log(`API Feria Andina escuchando en http://localhost:${env.PORT}`);
});

async function shutdown(): Promise<void> {
  server.close();
  await mysqlHandle.close();
}

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});
