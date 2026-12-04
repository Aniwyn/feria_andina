import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { iniciarSesionApi } from '../services/authApi';
import type { RespuestaLogin, UsuarioAutenticado } from '../types/auth';
import type { EstadoCarga } from '../types/producto';

const STORAGE_KEY = 'feria_andina_sesion';

interface SesionGuardada {
  token: string;
  usuario: UsuarioAutenticado;
}

function leerSesionGuardada(): SesionGuardada | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'token' in parsed &&
      'usuario' in parsed &&
      typeof (parsed as SesionGuardada).token === 'string'
    ) {
      return parsed as SesionGuardada;
    }
  } catch {
    return null;
  }
  return null;
}

function guardarSesion(sesion: SesionGuardada | null): void {
  try {
    if (!sesion) {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(sesion));
    }
  } catch {
    // Entornos sin sessionStorage disponible (p. ej. ciertos tests).
  }
}

export interface AuthState {
  usuario: UsuarioAutenticado | null;
  token: string | null;
  estado: EstadoCarga;
  error: string | null;
}

const sesionInicial = typeof window !== 'undefined' ? leerSesionGuardada() : null;

const initialState: AuthState = {
  usuario: sesionInicial?.usuario ?? null,
  token: sesionInicial?.token ?? null,
  estado: sesionInicial ? 'exito' : 'inactivo',
  error: null,
};

export const iniciarSesion = createAsyncThunk<
  RespuestaLogin,
  { email: string; password: string },
  { rejectValue: string }
>('auth/iniciarSesion', async ({ email, password }, { rejectWithValue }) => {
  try {
    return await iniciarSesionApi(email, password);
  } catch (error: unknown) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo iniciar sesión';
    return rejectWithValue(mensaje);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    cerrarSesion(state) {
      state.usuario = null;
      state.token = null;
      state.estado = 'inactivo';
      state.error = null;
      guardarSesion(null);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(iniciarSesion.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(iniciarSesion.fulfilled, (state, action) => {
        state.estado = 'exito';
        state.token = action.payload.token;
        state.usuario = action.payload.usuario;
        state.error = null;
        guardarSesion({ token: action.payload.token, usuario: action.payload.usuario });
      })
      .addCase(iniciarSesion.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload ?? action.error.message ?? 'Credenciales inválidas';
      });
  },
});

export const { cerrarSesion } = authSlice.actions;
export const authReducer = authSlice.reducer;
