import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import type { SqlClient } from '../src/db/mysql.js';
import { ProductosRepository } from '../src/repositories/productos.repository.js';
import { ProductosService } from '../src/services/productos.service.js';

function crearAppDePrueba(db: SqlClient) {
  const repository = new ProductosRepository(db);
  const service = new ProductosService(repository);
  return createApp({ productosService: service });
}

describe('GET /productos', () => {
  it('devuelve 200 con productos de la cooperativa usando SQL parametrizado y solo columnas del front', async () => {
    const queryMock = vi.fn().mockResolvedValue([
      { id: 'prod-1', nombre: 'Poncho de llama', precio: '45000.00', stock: 3, tecnica: 'telar' },
      {
        id: 'prod-2',
        nombre: 'Quinoa orgánica 1kg',
        precio: '4200.50',
        stock: 0,
        tecnica: 'alimentos',
      },
    ]);
    const db: SqlClient = { query: queryMock };
    const app = crearAppDePrueba(db);

    const res = await request(app).get('/productos').query({ cooperativaId: 'coop-quebrada' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      cooperativaId: 'coop-quebrada',
      pagina: 1,
      porPagina: 20,
      tecnica: null,
      items: [
        { id: 'prod-1', nombre: 'Poncho de llama', precio: 45000, stock: 3, tecnica: 'telar' },
        {
          id: 'prod-2',
          nombre: 'Quinoa orgánica 1kg',
          precio: 4200.5,
          stock: 0,
          tecnica: 'alimentos',
        },
      ],
    });

    expect(queryMock).toHaveBeenCalledTimes(1);
    const [sql, params] = queryMock.mock.calls[0] as [string, readonly unknown[]];
    expect(sql).not.toContain('SELECT *');
    expect(sql).not.toContain('coop-quebrada');
    expect(sql).toContain('WHERE cooperativa_id = ?');
    expect(sql).toContain('LIMIT ? OFFSET ?');
    expect(params).toEqual(['coop-quebrada', 20, 0]);
  });

  it('filtra por técnica usando SQL parametrizado y normaliza mayúsculas/espacios', async () => {
    const queryMock = vi.fn().mockResolvedValue([
      { id: 'prod-1', nombre: 'Poncho de llama', precio: '45000.00', stock: 3, tecnica: 'telar' },
    ]);
    const db: SqlClient = { query: queryMock };
    const app = crearAppDePrueba(db);

    const res = await request(app)
      .get('/productos')
      .query({ cooperativaId: 'coop-quebrada', tecnica: '  Telar ' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      cooperativaId: 'coop-quebrada',
      pagina: 1,
      porPagina: 20,
      tecnica: 'telar',
      items: [
        { id: 'prod-1', nombre: 'Poncho de llama', precio: 45000, stock: 3, tecnica: 'telar' },
      ],
    });

    const [sql, params] = queryMock.mock.calls[0] as [string, readonly unknown[]];
    expect(sql).toContain('AND tecnica = ?');
    expect(sql).not.toContain('telar');
    expect(params).toEqual(['coop-quebrada', 'telar', 20, 0]);
  });

  it('combina filtro de técnica con paginación (?pagina=2)', async () => {
    const queryMock = vi.fn().mockResolvedValue([]);
    const db: SqlClient = { query: queryMock };
    const app = crearAppDePrueba(db);

    const res = await request(app)
      .get('/productos')
      .query({ cooperativaId: 'coop-quebrada', tecnica: 'ceramica', pagina: '2' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      cooperativaId: 'coop-quebrada',
      pagina: 2,
      porPagina: 20,
      tecnica: 'ceramica',
      items: [],
    });

    const [, params] = queryMock.mock.calls[0] as [string, readonly unknown[]];
    expect(params).toEqual(['coop-quebrada', 'ceramica', 20, 20]);
  });

  it('pagina de a 20 productos cuando se envía ?pagina=3', async () => {
    const queryMock = vi.fn().mockResolvedValue([]);
    const db: SqlClient = { query: queryMock };
    const app = crearAppDePrueba(db);

    const res = await request(app)
      .get('/productos')
      .query({ cooperativaId: 'coop-quebrada', pagina: '3' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      cooperativaId: 'coop-quebrada',
      pagina: 3,
      porPagina: 20,
      tecnica: null,
      items: [],
    });

    const [, params] = queryMock.mock.calls[0] as [string, readonly unknown[]];
    expect(params).toEqual(['coop-quebrada', 20, 40]);
  });

  it('devuelve 400 con { error } cuando falta cooperativaId', async () => {
    const queryMock = vi.fn();
    const db: SqlClient = { query: queryMock };
    const app = crearAppDePrueba(db);

    const res = await request(app).get('/productos');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'cooperativaId es obligatorio' });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('devuelve 400 con { error } cuando cooperativaId está vacío', async () => {
    const queryMock = vi.fn();
    const db: SqlClient = { query: queryMock };
    const app = crearAppDePrueba(db);

    const res = await request(app).get('/productos').query({ cooperativaId: '   ' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'cooperativaId es obligatorio' });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it.each(['', '   ', 'metalurgia', 'telar; DROP TABLE productos'])(
    'devuelve 400 con { error } cuando tecnica es inválida (%s)',
    async (tecnicaInvalida) => {
      const queryMock = vi.fn();
      const db: SqlClient = { query: queryMock };
      const app = crearAppDePrueba(db);

      const res = await request(app)
        .get('/productos')
        .query({ cooperativaId: 'coop-quebrada', tecnica: tecnicaInvalida });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Técnica inválida' });
      expect(queryMock).not.toHaveBeenCalled();
    },
  );

  it.each(['0', '-2', 'abc', '1.5', ''])(
    'devuelve 400 con { error } cuando pagina es inválida (%s)',
    async (paginaInvalida) => {
      const queryMock = vi.fn();
      const db: SqlClient = { query: queryMock };
      const app = crearAppDePrueba(db);

      const res = await request(app)
        .get('/productos')
        .query({ cooperativaId: 'coop-quebrada', pagina: paginaInvalida });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: 'pagina debe ser un número entero mayor o igual a 1',
      });
      expect(queryMock).not.toHaveBeenCalled();
    },
  );

  it('devuelve 500 con { error } genérico si falla la consulta SQL', async () => {
    const queryMock = vi.fn().mockRejectedValue(new Error('ECONNREFUSED 127.0.0.1:3306'));
    const db: SqlClient = { query: queryMock };
    const app = crearAppDePrueba(db);

    const res = await request(app).get('/productos').query({ cooperativaId: 'coop-quebrada' });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Error interno del servidor' });
  });
});
