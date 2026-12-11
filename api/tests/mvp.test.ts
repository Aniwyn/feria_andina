import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { AuthRepository } from '../src/repositories/auth.repository.js';
import { PedidosRepository } from '../src/repositories/pedidos.repository.js';
import { ProductosRepository } from '../src/repositories/productos.repository.js';
import { ReportesRepository } from '../src/repositories/reportes.repository.js';
import { AuthService } from '../src/services/auth.service.js';
import { PedidosService } from '../src/services/pedidos.service.js';
import { ProductosService } from '../src/services/productos.service.js';
import { ReportesService } from '../src/services/reportes.service.js';
import { hashPassword } from '../src/utils/password.js';
import { createSqliteTestDb, type SqliteTestDbHandle } from './helpers/sqliteTestDb.js';

const TEST_AUTH_SECRET = 'feria-andina-mvp-test-secret-2026';

describe('MVP Feria Andina · Recorrido completo RF1 a RF5 y control de acceso', () => {
  let testDb: SqliteTestDbHandle;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    testDb = createSqliteTestDb();

    const hashDemo = hashPassword('feria2026');
    testDb.db.exec(`
      INSERT INTO cooperativas (id, nombre, localidad, activa) VALUES
        ('coop-quebrada', 'Manos de la Quebrada', 'Tilcara, Jujuy', 1),
        ('coop-puna', 'Tejidos de la Puna', 'Abra Pampa, Jujuy', 1);
    `);

    const insertUser = testDb.db.prepare(
      `INSERT INTO usuarios (id, email, nombre, password_hash, rol, cooperativa_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    insertUser.run(
      'usr-rosa',
      'rosa@manosdelaquebrada.org',
      'Rosa Vilte',
      hashDemo,
      'cooperativa',
      'coop-quebrada',
    );
    insertUser.run(
      'usr-carlos',
      'carlos@tejidosdelapuna.org',
      'Carlos Quispe',
      hashDemo,
      'cooperativa',
      'coop-puna',
    );
    insertUser.run(
      'usr-comprador',
      'comprador@feriaandina.org',
      'Lucía Compradora',
      hashDemo,
      'comprador',
      null,
    );

    const authService = new AuthService(new AuthRepository(testDb.client), TEST_AUTH_SECRET);
    const productosService = new ProductosService(new ProductosRepository(testDb.client));
    const pedidosService = new PedidosService(new PedidosRepository(testDb.client));
    const reportesService = new ReportesService(new ReportesRepository(testDb.client));

    app = createApp({
      authService,
      productosService,
      pedidosService,
      reportesService,
      authSecret: TEST_AUTH_SECRET,
    });
  });

  afterEach(() => {
    testDb.close();
  });

  async function loginComo(email: string, password = 'feria2026'): Promise<string> {
    const res = await request(app).post('/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    return res.body.token as string;
  }

  it('RF1: autentica cooperativa y comprador, rechaza credenciales inválidas (401) y lista cooperativas', async () => {
    const invalido = await request(app)
      .post('/auth/login')
      .send({ email: 'rosa@manosdelaquebrada.org', password: 'incorrecta' });
    expect(invalido.status).toBe(401);
    expect(invalido.body).toEqual({ error: 'Credenciales inválidas' });

    const tokenRosa = await loginComo('rosa@manosdelaquebrada.org');
    const me = await request(app).get('/auth/me').set('Authorization', `Bearer ${tokenRosa}`);
    expect(me.status).toBe(200);
    expect(me.body.usuario).toMatchObject({
      email: 'rosa@manosdelaquebrada.org',
      rol: 'cooperativa',
      cooperativaId: 'coop-quebrada',
    });

    const coops = await request(app).get('/cooperativas');
    expect(coops.status).toBe(200);
    expect(coops.body.items).toHaveLength(2);
  });

  it('RF2: permite ABM de productos solo a la cooperativa dueña y bloquea a compradores y otras cooperativas (403)', async () => {
    const tokenRosa = await loginComo('rosa@manosdelaquebrada.org');
    const tokenCarlos = await loginComo('carlos@tejidosdelapuna.org');
    const tokenComprador = await loginComo('comprador@feriaandina.org');

    // Comprador no puede crear productos
    const intentoComprador = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${tokenComprador}`)
      .send({ nombre: 'Intento no autorizado', precio: 1000, stock: 5 });
    expect(intentoComprador.status).toBe(403);

    // Rosa crea un producto en coop-quebrada
    const creado = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ nombre: 'Tapiz andino', precio: 25000, stock: 4 });
    expect(creado.status).toBe(201);
    const productoId = creado.body.id as string;
    expect(creado.body).toMatchObject({
      cooperativaId: 'coop-quebrada',
      nombre: 'Tapiz andino',
      precio: 25000,
      stock: 4,
    });

    // Carlos (coop-puna) NO puede modificar ni eliminar el producto de Rosa (IDOR)
    const editAjeno = await request(app)
      .put(`/productos/${productoId}`)
      .set('Authorization', `Bearer ${tokenCarlos}`)
      .send({ stock: 99 });
    expect(editAjeno.status).toBe(403);

    const deleteAjeno = await request(app)
      .delete(`/productos/${productoId}`)
      .set('Authorization', `Bearer ${tokenCarlos}`);
    expect(deleteAjeno.status).toBe(403);

    // Rosa actualiza stock y precio
    const editado = await request(app)
      .put(`/productos/${productoId}`)
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ precio: 27500, stock: 6 });
    expect(editado.status).toBe(200);
    expect(editado.body).toMatchObject({ precio: 27500, stock: 6 });

    // Rosa elimina (baja lógica) el producto y deja de aparecer en GET /productos
    const eliminado = await request(app)
      .delete(`/productos/${productoId}`)
      .set('Authorization', `Bearer ${tokenRosa}`);
    expect(eliminado.status).toBe(200);
    expect(eliminado.body).toEqual({ id: productoId, eliminado: true });

    const catalogo = await request(app)
      .get('/productos')
      .query({ cooperativaId: 'coop-quebrada' });
    expect(catalogo.status).toBe(200);
    expect(catalogo.body.items).toEqual([]);
  });

  it('RF3 + RF4 + RF5: recorrido completo publicar -> pedir -> recibido -> preparado -> entregado -> reporte de ventas por producto y por mes', async () => {
    const tokenRosa = await loginComo('rosa@manosdelaquebrada.org');
    const tokenCarlos = await loginComo('carlos@tejidosdelapuna.org');
    const tokenComprador = await loginComo('comprador@feriaandina.org');

    // 1. Publicar 2 productos en Manos de la Quebrada
    const p1 = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ nombre: 'Poncho de llama', precio: 45000, stock: 3 });
    const p2 = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ nombre: 'Quinoa 1kg', precio: 4000, stock: 5 });
    const ponchoId = p1.body.id as string;
    const quinoaId = p2.body.id as string;

    // 2. Comprador intenta pedir más que el stock -> 409
    const sinStock = await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${tokenComprador}`)
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: ponchoId, cantidad: 4 }],
      });
    expect(sinStock.status).toBe(409);

    // 3. Comprador confirma pedido válido -> 201 (estado: recibido)
    const pedidoRes = await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${tokenComprador}`)
      .send({
        cooperativaId: 'coop-quebrada',
        items: [
          { productoId: ponchoId, cantidad: 2 },
          { productoId: quinoaId, cantidad: 3 },
        ],
      });
    expect(pedidoRes.status).toBe(201);
    expect(pedidoRes.body.estado).toBe('recibido');
    expect(pedidoRes.body.total).toBe(102000);
    const pedidoId = pedidoRes.body.id as string;

    // 4. Comprador no puede cambiar el estado del pedido -> 403
    const intentoEstadoComprador = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set('Authorization', `Bearer ${tokenComprador}`)
      .send({ estado: 'preparado' });
    expect(intentoEstadoComprador.status).toBe(403);

    // 5. Rosa lista sus pedidos y avanza recibido -> preparado -> entregado
    const listaRosa = await request(app)
      .get('/pedidos')
      .set('Authorization', `Bearer ${tokenRosa}`);
    expect(listaRosa.status).toBe(200);
    expect(listaRosa.body.items).toHaveLength(1);
    expect(listaRosa.body.items[0].id).toBe(pedidoId);

    // Carlos (otra cooperativa) ve 0 pedidos
    const listaCarlos = await request(app)
      .get('/pedidos')
      .set('Authorization', `Bearer ${tokenCarlos}`);
    expect(listaCarlos.status).toBe(200);
    expect(listaCarlos.body.items).toHaveLength(0);

    const preparado = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ estado: 'preparado' });
    expect(preparado.status).toBe(200);
    expect(preparado.body.estado).toBe('preparado');

    const entregado = await request(app)
      .patch(`/pedidos/${pedidoId}/estado`)
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ estado: 'entregado' });
    expect(entregado.status).toBe(200);
    expect(entregado.body.estado).toBe('entregado');

    // Pedido adicional cancelado NO debe sumar en el reporte de ventas
    const pedidoCancelable = await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${tokenComprador}`)
      .send({
        cooperativaId: 'coop-quebrada',
        items: [{ productoId: quinoaId, cantidad: 1 }],
      });
    await request(app)
      .patch(`/pedidos/${pedidoCancelable.body.id as string}/estado`)
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ estado: 'cancelado' });

    // 6. RF5: Reporte de ventas por producto y por mes
    const reporteComprador = await request(app)
      .get('/reportes/ventas')
      .set('Authorization', `Bearer ${tokenComprador}`);
    expect(reporteComprador.status).toBe(403);

    const mesInvalido = await request(app)
      .get('/reportes/ventas')
      .query({ mes: '2026-13' })
      .set('Authorization', `Bearer ${tokenRosa}`);
    expect(mesInvalido.status).toBe(400);

    const reporteRosa = await request(app)
      .get('/reportes/ventas')
      .set('Authorization', `Bearer ${tokenRosa}`);
    expect(reporteRosa.status).toBe(200);
    expect(reporteRosa.body.resumen).toEqual({
      totalVendido: 102000,
      cantidadPedidos: 1,
      unidadesVendidas: 5,
    });
    expect(reporteRosa.body.porProducto).toEqual([
      { productoId: ponchoId, nombre: 'Poncho de llama', unidades: 2, total: 90000 },
      { productoId: quinoaId, nombre: 'Quinoa 1kg', unidades: 3, total: 12000 },
    ]);
    expect(reporteRosa.body.porMes).toHaveLength(1);
    expect(reporteRosa.body.porMes[0]).toMatchObject({
      cantidadPedidos: 1,
      unidades: 5,
      total: 102000,
    });

    // Carlos no ve las ventas de Rosa
    const reporteCarlos = await request(app)
      .get('/reportes/ventas')
      .set('Authorization', `Bearer ${tokenCarlos}`);
    expect(reporteCarlos.status).toBe(200);
    expect(reporteCarlos.body.resumen.totalVendido).toBe(0);
  });

  it('HU-6: permite publicar, editar y filtrar el catálogo por técnica en SQLite real', async () => {
    const tokenRosa = await loginComo('rosa@manosdelaquebrada.org');

    const telar = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ nombre: 'Poncho en telar', precio: 48000, stock: 3, tecnica: 'telar' });
    expect(telar.status).toBe(201);
    expect(telar.body.tecnica).toBe('telar');

    const ceramica = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ nombre: 'Vasija de barro', precio: 16500, stock: 5, tecnica: 'ceramica' });
    expect(ceramica.status).toBe(201);

    // Sin técnica: usa default 'otros'
    const porDefecto = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ nombre: 'Producto artesanal varios', precio: 5000, stock: 2 });
    expect(porDefecto.status).toBe(201);
    expect(porDefecto.body.tecnica).toBe('otros');

    // Filtra por telar -> solo devuelve el poncho
    const soloTelar = await request(app)
      .get('/productos')
      .query({ cooperativaId: 'coop-quebrada', tecnica: 'telar' });
    expect(soloTelar.status).toBe(200);
    expect(soloTelar.body.tecnica).toBe('telar');
    expect(soloTelar.body.items).toHaveLength(1);
    expect(soloTelar.body.items[0].nombre).toBe('Poncho en telar');

    // Filtra por técnica sin productos -> array vacío
    const sinResultados = await request(app)
      .get('/productos')
      .query({ cooperativaId: 'coop-quebrada', tecnica: 'cesteria' });
    expect(sinResultados.status).toBe(200);
    expect(sinResultados.body.items).toEqual([]);

    // Actualiza la técnica de la vasija a cesteria y verifica que aparece en el filtro
    const actualizado = await request(app)
      .put(`/productos/${ceramica.body.id as string}`)
      .set('Authorization', `Bearer ${tokenRosa}`)
      .send({ tecnica: 'cesteria' });
    expect(actualizado.status).toBe(200);
    expect(actualizado.body.tecnica).toBe('cesteria');

    const ahoraCesteria = await request(app)
      .get('/productos')
      .query({ cooperativaId: 'coop-quebrada', tecnica: 'cesteria' });
    expect(ahoraCesteria.status).toBe(200);
    expect(ahoraCesteria.body.items).toHaveLength(1);
    expect(ahoraCesteria.body.items[0].nombre).toBe('Vasija de barro');
  });
});
