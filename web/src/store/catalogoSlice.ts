import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { obtenerProductosPorCooperativa } from '../services/catalogoApi';
import type { EstadoCarga, ProductoCatalogo, RespuestaCatalogo } from '../types/producto';

export interface CatalogoState {
  items: ProductoCatalogo[];
  cooperativaId: string | null;
  pagina: number;
  porPagina: number;
  estado: EstadoCarga;
  error: string | null;
}

export interface CargarCatalogoParams {
  cooperativaId: string;
  pagina?: number;
}

const initialState: CatalogoState = {
  items: [],
  cooperativaId: null,
  pagina: 1,
  porPagina: 20,
  estado: 'inactivo',
  error: null,
};

export const cargarCatalogo = createAsyncThunk<
  RespuestaCatalogo,
  CargarCatalogoParams,
  { rejectValue: string }
>('catalogo/cargarCatalogo', async ({ cooperativaId, pagina = 1 }, { rejectWithValue, signal }) => {
  try {
    return await obtenerProductosPorCooperativa(cooperativaId, pagina, signal);
  } catch (error: unknown) {
    if (signal.aborted) {
      throw error;
    }
    const mensaje =
      error instanceof Error ? error.message : 'No se pudo cargar el catálogo de productos';
    return rejectWithValue(mensaje);
  }
});

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarCatalogo.pending, (state, action) => {
        state.estado = 'cargando';
        state.pagina = action.meta.arg.pagina ?? 1;
        state.cooperativaId = action.meta.arg.cooperativaId;
        state.error = null;
      })
      .addCase(cargarCatalogo.fulfilled, (state, action) => {
        state.estado = 'exito';
        state.items = action.payload.items;
        state.cooperativaId = action.payload.cooperativaId;
        state.pagina = action.payload.pagina;
        state.porPagina = action.payload.porPagina;
        state.error = null;
      })
      .addCase(cargarCatalogo.rejected, (state, action) => {
        if (action.meta.aborted) {
          return;
        }
        state.estado = 'error';
        state.error = action.payload ?? action.error.message ?? 'Error al cargar el catálogo';
      });
  },
});

export const catalogoReducer = catalogoSlice.reducer;
