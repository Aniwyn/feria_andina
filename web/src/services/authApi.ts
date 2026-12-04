import type { RespuestaLogin } from '../types/auth';
import { apiRequest } from './apiClient';

export async function iniciarSesionApi(email: string, password: string): Promise<RespuestaLogin> {
  return apiRequest<RespuestaLogin>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}
