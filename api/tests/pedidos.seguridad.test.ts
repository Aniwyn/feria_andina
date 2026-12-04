import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createMapTokenResolver } from '../src/middlewares/auth.js';
import { PedidosRepository } from '../src/repositories/pedidos.repository.js';
import { ProductosRepository } from '../src/repositories/productos.repository.js';
import { PedidosService } from '../src/services/pedidos.service.js';
import { ProductosService } from '../src/services/productos.service.js';
import { createSqliteTestDb, type SqliteTestDbHandle } from './helpers/sqliteTestDb.js';

describe('Seguridad OWASP A01:2025 · Control de acceso en /pedidos (IDOR)', () => {
  let testDb: SqliteTestDbHandle;
  let app: ReturnType<typeof createApp>;
  let pedidoQuebradaId: string;

  beforeEach(async () => {
    testDb = createSqliteTestDb();

    testDb.db.exec(`
      INSERT INTO cooperativas (id, nombre, localidad, activa) VALUES
        ('coop-quebrada', 'Manos de la Quebrada', 'Tilcara, Jujuy', 1),
        ('coop-puna', 'Tejidos de la Puna', 'Abra Pampa, Jujuy', 1);

      INSERT INTO productos (id, cooperativa_id, nombre, precio_unitario, stock, activo) VALUES
        ('prod-poncho', 'coop-quebrada', 'Poncho de llama', 10000, 5, 1);
    `);

    const productosRepository = new ProductosRepository(testDb.client);
    const productosService = new ProductosService(productosRepository);
    const pedidosRepository = new PedidosRepository(testDb.client);
    const pedidosService = new PedidosService(pedidosRepository);
    const tokenResolver = createMapTokenResolver({
      'token-coop-quebrada': 'coop-quebrada',
      'token-coop-puna': 'coop-puna',
    });
    app = createApp({ productosService, pedidosService, tokenResolver });

    const creado = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: 'prod-poncho', cantidad: 2 }],
      });
    pedidoQuebradaId = creado.body.id as string;
  });

  afterEach(() => {
    testDb.close();
  });

  it('rechaza con 401 la consulta de un pedido sin token de autorización', async () => {
    const res = await request(app).get(`/pedidos/${pedidoQuebradaId}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Autenticación requerida' });
  });

  it('rechaza con 403 cuando otra cooperativa intenta leer un pedido ajeno (IDOR)', async () => {
    const res = await request(app)
      .get(`/pedidos/${pedidoQuebradaId}`)
      .set('Authorization', 'Bearer token-coop-puna');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'No tenés permiso para acceder a este pedido' });
  });

  it('rechaza con 403 cuando otra cooperativa intenta cancelar un pedido ajeno y protege el stock', async () => {
    const res = await request(app)
      .patch(`/pedidos/${pedidoQuebradaId}/estado`)
      .set('Authorization', 'Bearer token-coop-puna')
      .send({ estado: 'cancelado' });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'No tenés permiso para acceder a este pedido' });

    // El pedido debe seguir pendiente y el stock no debe haberse modificado (sigue en 3)
    const pedidoRow = testDb.db
      .prepare('SELECT estado FROM pedidos WHERE id = ?')
      .get(pedidoQuebradaId) as { estado: string };
    expect(pedidoRow.estado).toBe('pendiente');

    const productoRow = testDb.db
      .prepare('SELECT stock FROM productos WHERE id = ?')
      .get('prod-poncho') as { stock: number };
    expect(productoRow.stock).toBe(3);
  });

  it('permite consultar y actualizar el estado cuando la cooperativa autenticada es la dueña', async () => {
    const consulta = await request(app)
      .get(`/pedidos/${pedidoQuebradaId}`)
      .set('Authorization', 'Bearer token-coop-quebrada');
    expect(consulta.status).toBe(200);
    expect(consulta.body.id).toBe(pedidoQuebradaId);

    const actualizado = await request(app)
      .patch(`/pedidos/${pedidoQuebradaId}/estado`)
      .set('Authorization', 'Bearer token-coop-quebrada')
      .send({ estado: 'preparado' });
    expect(actualizado.status).toBe(200);
    expect(actualizado.body.estado).toBe('preparado');
  });
});
