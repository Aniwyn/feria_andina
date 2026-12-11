import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { obtenerProductosPorCooperativa } from '../services/catalogoApi';
import type {
  EstadoCarga,
  ProductoCatalogo,
  RespuestaCatalogo,
  TecnicaProducto,
} from '../types/producto';

export interface CatalogoState {
  items: ProductoCatalogo[];
  cooperativaId: string | null;
  pagina: number;
  porPagina: number;
  tecnica: TecnicaProducto | null;
  estado: EstadoCarga;
  error: string | null;
}

export interface CargarCatalogoParams {
  cooperativaId: string;
  pagina?: number;
  tecnica?: TecnicaProducto | null;
}

const initialState: CatalogoState = {
  items: [],
  cooperativaId: null,
  pagina: 1,
  porPagina: 20,
  tecnica: null,
  estado: 'inactivo',
  error: null,
};

export const cargarCatalogo = createAsyncThunk<
  RespuestaCatalogo,
  CargarCatalogoParams,
  { rejectValue: string }
>(
  'catalogo/cargarCatalogo',
  async ({ cooperativaId, pagina = 1, tecnica = null }, { rejectWithValue, signal }) => {
    try {
      return await obtenerProductosPorCooperativa(cooperativaId, pagina, signal, tecnica);
    } catch (error: unknown) {
      if (signal.aborted) {
        throw error;
      }
      const mensaje =
        error instanceof Error ? error.message : 'No se pudo cargar el catálogo de productos';
      return rejectWithValue(mensaje);
    }
  },
);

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
        state.tecnica = action.meta.arg.tecnica ?? null;
        state.error = null;
      })
      .addCase(cargarCatalogo.fulfilled, (state, action) => {
        state.estado = 'exito';
        state.items = action.payload.items;
        state.cooperativaId = action.payload.cooperativaId;
        state.pagina = action.payload.pagina;
        state.porPagina = action.payload.porPagina;
        state.tecnica = action.payload.tecnica ?? action.meta.arg.tecnica ?? null;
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
