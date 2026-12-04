import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createMapTokenResolver } from '../src/middlewares/auth.js';
import { PedidosRepository } from '../src/repositories/pedidos.repository.js';
import { ProductosRepository } from '../src/repositories/productos.repository.js';
import { PedidosService } from '../src/services/pedidos.service.js';
import { ProductosService } from '../src/services/productos.service.js';
import { createSqliteTestDb, type SqliteTestDbHandle } from './helpers/sqliteTestDb.js';

describe('POST /pedidos (integración con Supertest y base SQLite en memoria)', () => {
  let testDb: SqliteTestDbHandle;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    testDb = createSqliteTestDb();

    testDb.db.exec(`
      INSERT INTO cooperativas (id, nombre, localidad, activa) VALUES
        ('coop-quebrada', 'Manos de la Quebrada', 'Tilcara, Jujuy', 1),
        ('coop-puna', 'Tejidos de la Puna', 'Abra Pampa, Jujuy', 1),
        ('coop-inactiva', 'Cooperativa Pausada', 'Humahuaca, Jujuy', 0);

      INSERT INTO productos (id, cooperativa_id, nombre, precio_unitario, stock, activo) VALUES
        ('prod-poncho', 'coop-quebrada', 'Poncho de llama', 10000, 5, 1),
        ('prod-quinoa', 'coop-quebrada', 'Quinoa orgánica 1kg', 4200.5, 2, 1),
        ('prod-otra-coop', 'coop-puna', 'Bufanda de alpaca', 8000, 10, 1),
        ('prod-inactivo', 'coop-quebrada', 'Producto discontinuado', 2500, 10, 0);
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
  });

  afterEach(() => {
    testDb.close();
  });

  it('crea un pedido válido (201), persiste el snapshot y descuenta stock en la base', async () => {
    const res = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-quebrada',
        items: [
          { productoId: 'prod-poncho', cantidad: 2, descuento: 0.1 },
          { productoId: 'prod-quinoa', cantidad: 1 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      cooperativaId: 'coop-quebrada',
      estado: 'pendiente',
      total: 22200.5,
    });
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items[0]).toMatchObject({
      productoId: 'prod-poncho',
      cantidad: 2,
      precioUnitario: 10000,
      descuento: 0.1,
    });

    // Verifica persistencia real y descuento de stock en la base de prueba
    const productoRow = testDb.db
      .prepare('SELECT stock FROM productos WHERE id = ?')
      .get('prod-poncho') as { stock: number };
    expect(productoRow.stock).toBe(3);

    const pedidoRow = testDb.db
      .prepare('SELECT total, estado FROM pedidos WHERE id = ?')
      .get(res.body.id as string) as { total: number; estado: string };
    expect(pedidoRow).toEqual({ total: 22200.5, estado: 'pendiente' });
  });

  it('devuelve 400 cuando el pedido no tiene productos', async () => {
    const res = await request(app).post('/pedidos').send({
      cooperativaId: 'coop-quebrada',
      items: [],
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'El pedido no tiene productos' });
  });

  it('devuelve 400 cuando el descuento está fuera de [0, 1] o la cantidad es negativa', async () => {
    const resCantidad = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: 'prod-poncho', cantidad: -1 }],
      });
    expect(resCantidad.status).toBe(400);
    expect(resCantidad.body).toEqual({ error: 'Cantidad inválida' });

    const resDescuento = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: 'prod-poncho', cantidad: 1, descuento: 20 }],
      });
    expect(resDescuento.status).toBe(400);
    expect(resDescuento.body).toEqual({ error: 'El descuento debe estar entre 0 y 1' });
  });

  it('devuelve 400 cuando algún producto pertenece a otra cooperativa', async () => {
    const res = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: 'prod-otra-coop', cantidad: 1 }],
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: 'El producto prod-otra-coop no pertenece a la cooperativa indicada',
    });
  });

  it('devuelve 409 cuando no hay stock suficiente y mantiene el stock intacto', async () => {
    const res = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: 'prod-quinoa', cantidad: 5 }],
      });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: 'Stock insuficiente para el producto prod-quinoa',
    });

    const productoRow = testDb.db
      .prepare('SELECT stock FROM productos WHERE id = ?')
      .get('prod-quinoa') as { stock: number };
    expect(productoRow.stock).toBe(2);
  });

  it('devuelve 404 cuando la cooperativa no existe', async () => {
    const res = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-fantasma',
        items: [{ productoId: 'prod-poncho', cantidad: 1 }],
      });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Cooperativa no encontrada' });
  });

  it('permite consultar un pedido existente con GET /pedidos/:id y devuelve 404 si no existe', async () => {
    const creado = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: 'prod-poncho', cantidad: 1 }],
      });
    const pedidoId = creado.body.id as string;

    const consulta = await request(app)
      .get(`/pedidos/${pedidoId}`)
      .set('Authorization', 'Bearer token-coop-quebrada');
    expect(consulta.status).toBe(200);
    expect(consulta.body).toMatchObject({
      id: pedidoId,
      cooperativaId: 'coop-quebrada',
      estado: 'pendiente',
      total: 10000,
    });

    const inexistente = await request(app)
      .get('/pedidos/ped-no-existe')
      .set('Authorization', 'Bearer token-coop-quebrada');
    expect(inexistente.status).toBe(404);
    expect(inexistente.body).toEqual({ error: 'Pedido no encontrado' });
  });

  it('permite transiciones válidas, restituye stock al cancelar y rechaza transiciones inválidas (409)', async () => {
    const creado = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: 'prod-poncho', cantidad: 2 }],
      });
    const pedidoId = creado.body.id as string;

    const preparado = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set('Authorization', 'Bearer token-coop-quebrada')
      .send({ estado: 'preparado' });
    expect(preparado.status).toBe(200);
    expect(preparado.body.estado).toBe('preparado');

    const cancelado = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set('Authorization', 'Bearer token-coop-quebrada')
      .send({ estado: 'cancelado' });
    expect(cancelado.status).toBe(200);
    expect(cancelado.body.estado).toBe('cancelado');

    // Al cancelar se debe haber restituido el stock original (5)
    const productoRow = testDb.db
      .prepare('SELECT stock FROM productos WHERE id = ?')
      .get('prod-poncho') as { stock: number };
    expect(productoRow.stock).toBe(5);

    // Desde cancelado no se puede pasar a entregado
    const invalido = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set('Authorization', 'Bearer token-coop-quebrada')
      .send({ estado: 'entregado' });
    expect(invalido.status).toBe(409);
    expect(invalido.body).toEqual({
      error: 'Transición de estado no permitida: cancelado -> entregado',
    });
  });
});
