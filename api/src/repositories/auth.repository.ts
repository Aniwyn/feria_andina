import type { SqlClient } from '../db/mysql.js';
import type { RolUsuario, UsuarioConHash } from '../models/auth.types.js';
import type { Cooperativa } from '../models/pedidos.types.js';

interface UsuarioRow extends Record<string, unknown> {
  id: string;
  email: string;
  nombre: string;
  password_hash: string;
  rol: string;
  cooperativa_id: string | null;
}

interface CooperativaRow extends Record<string, unknown> {
  id: string;
  nombre: string;
  localidad: string;
  activa: number | boolean;
}

export class AuthRepository {
  private readonly db: SqlClient;

  constructor(db: SqlClient) {
    this.db = db;
  }

  async buscarUsuarioPorEmail(email: string): Promise<UsuarioConHash | null> {
    const rows = await this.db.query<UsuarioRow>(
      `SELECT id, email, nombre, password_hash, rol, cooperativa_id
       FROM usuarios
       WHERE email = ?`,
      [email],
    );
    const row = rows[0];
    if (!row) {
      return null;
    }
    return {
      id: String(row.id),
      email: String(row.email),
      nombre: String(row.nombre),
      passwordHash: String(row.password_hash),
      rol: row.rol as RolUsuario,
      cooperativaId: row.cooperativa_id ? String(row.cooperativa_id) : null,
    };
  }

  async listarCooperativasActivas(): Promise<Cooperativa[]> {
    const rows = await this.db.query<CooperativaRow>(
      `SELECT id, nombre, localidad, activa
       FROM cooperativas
       WHERE activa = 1
       ORDER BY nombre ASC`,
      [],
    );
    return rows.map((row) => ({
      id: String(row.id),
      nombre: String(row.nombre),
      localidad: String(row.localidad),
      activa: Boolean(row.activa),
    }));
  }
}
