import 'dotenv/config';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createMysqlClient } from './db/mysql.js';
import { PedidosRepository } from './repositories/pedidos.repository.js';
import { ProductosRepository } from './repositories/productos.repository.js';
import { PedidosService } from './services/pedidos.service.js';
import { ProductosService } from './services/productos.service.js';

const env = loadEnv();
const mysqlHandle = createMysqlClient(env);
const productosRepository = new ProductosRepository(mysqlHandle.client);
const productosService = new ProductosService(productosRepository);
const pedidosRepository = new PedidosRepository(mysqlHandle.client);
const pedidosService = new PedidosService(pedidosRepository);
const app = createApp({ productosService, pedidosService });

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
