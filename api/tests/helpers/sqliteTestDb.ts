import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SqlClient } from '../../src/db/mysql.js';

export interface SqliteTestDbHandle {
  db: DatabaseSync;
  client: SqlClient;
  close: () => void;
}

/**
 * Crea una base de datos SQLite real en memoria (node:sqlite) con el esquema de Feria Andina
 * para tests de integración con Supertest sin requerir un servidor MySQL levantado.
 */
export function createSqliteTestDb(): SqliteTestDbHandle {
  const db = new DatabaseSync(':memory:');

  db.exec(`
    CREATE TABLE cooperativas (
      id TEXT NOT NULL PRIMARY KEY,
      nombre TEXT NOT NULL,
      localidad TEXT NOT NULL,
      activa INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE usuarios (
      id TEXT NOT NULL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      nombre TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      rol TEXT NOT NULL,
      cooperativa_id TEXT NULL,
      FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id)
    );

    CREATE TABLE productos (
      id TEXT NOT NULL PRIMARY KEY,
      cooperativa_id TEXT NOT NULL,
      nombre TEXT NOT NULL,
      precio_unitario REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      tecnica TEXT NOT NULL DEFAULT 'otros',
      activo INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id)
    );

    CREATE TABLE pedidos (
      id TEXT NOT NULL PRIMARY KEY,
      cooperativa_id TEXT NOT NULL,
      comprador_id TEXT NULL,
      estado TEXT NOT NULL,
      total REAL NOT NULL,
      creado_en TEXT NOT NULL,
      actualizado_en TEXT NOT NULL,
      FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id)
    );

    CREATE TABLE pedido_items (
      id TEXT NOT NULL PRIMARY KEY,
      pedido_id TEXT NOT NULL,
      producto_id TEXT NOT NULL,
      cantidad INTEGER NOT NULL,
      precio_unitario REAL NOT NULL,
      descuento REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
      FOREIGN KEY (producto_id) REFERENCES productos(id)
    );
  `);

  const toSqlParams = (params: readonly unknown[]): SQLInputValue[] =>
    params.map((value) => {
      if (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'bigint' ||
        value instanceof Uint8Array
      ) {
        return value;
      }
      if (typeof value === 'boolean') {
        return value ? 1 : 0;
      }
      throw new Error(`Parámetro SQL no soportado: ${typeof value}`);
    });

  const client: SqlClient = {
    async query<T extends Record<string, unknown>>(
      sql: string,
      params: readonly unknown[],
    ): Promise<T[]> {
      const stmt = db.prepare(sql);
      return stmt.all(...toSqlParams(params)) as unknown as T[];
    },
    async execute(sql: string, params: readonly unknown[]): Promise<void> {
      const stmt = db.prepare(sql);
      stmt.run(...toSqlParams(params));
    },
  };

  return {
    db,
    client,
    close: () => db.close(),
  };
}
