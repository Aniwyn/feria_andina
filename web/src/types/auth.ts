export type RolUsuario = 'cooperativa' | 'comprador';

export interface UsuarioAutenticado {
  id: string;
  email: string;
  nombre: string;
  rol: RolUsuario;
  cooperativaId: string | null;
}

export interface RespuestaLogin {
  token: string;
  usuario: UsuarioAutenticado;
}
