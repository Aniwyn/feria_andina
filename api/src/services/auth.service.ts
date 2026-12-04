import { AppError } from '../errors/AppError.js';
import type { RespuestaLogin, UsuarioAutenticado } from '../models/auth.types.js';
import type { Cooperativa } from '../models/pedidos.types.js';
import type { AuthRepository } from '../repositories/auth.repository.js';
import { verifyPassword } from '../utils/password.js';
import { signAuthToken } from '../utils/tokens.js';
import type { LoginInput } from '../validations/auth.schema.js';

export class AuthService {
  private readonly repository: AuthRepository;
  private readonly authSecret: string;

  constructor(repository: AuthRepository, authSecret: string) {
    this.repository = repository;
    this.authSecret = authSecret;
  }

  async login(input: LoginInput): Promise<RespuestaLogin> {
    const usuarioConHash = await this.repository.buscarUsuarioPorEmail(input.email);
    if (!usuarioConHash || !verifyPassword(input.password, usuarioConHash.passwordHash)) {
      throw new AppError('Credenciales inválidas', 401);
    }

    const usuario: UsuarioAutenticado = {
      id: usuarioConHash.id,
      email: usuarioConHash.email,
      nombre: usuarioConHash.nombre,
      rol: usuarioConHash.rol,
      cooperativaId: usuarioConHash.cooperativaId,
    };

    const token = signAuthToken(usuario, this.authSecret);
    return { token, usuario };
  }

  async listarCooperativas(): Promise<Cooperativa[]> {
    return this.repository.listarCooperativasActivas();
  }
}
