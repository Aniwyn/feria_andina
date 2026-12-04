import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import type { AppEnv } from '../config/env.js';

export interface SqlClient {
  query<T extends Record<string, unknown>>(sql: string, params: readonly unknown[]): Promise<T[]>;
  execute?(sql: string, params: readonly unknown[]): Promise<void>;
}

export interface MysqlClientHandle {
  client: SqlClient;
  close: () => Promise<void>;
}

/**
 * Crea un pool de conexiones MySQL con consultas parametrizadas.
 * Se usa pool.query(sql, params) para enviar placeholders '?' de forma segura
 * evitando problemas de tipos en prepared statements con LIMIT/OFFSET.
 */
export function createMysqlClient(env: AppEnv): MysqlClientHandle {
  const pool: Pool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    decimalNumbers: true,
    allowPublicKeyRetrieval: env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL,
    ...(env.DB_SSL ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  const client: SqlClient = {
    async query<T extends Record<string, unknown>>(
      sql: string,
      params: readonly unknown[],
    ): Promise<T[]> {
      const [rows] = await pool.query<RowDataPacket[]>(sql, [...params]);
      return rows as unknown as T[];
    },
    async execute(sql: string, params: readonly unknown[]): Promise<void> {
      await pool.query(sql, [...params]);
    },
  };

  return {
    client,
    close: () => pool.end(),
  };
}
