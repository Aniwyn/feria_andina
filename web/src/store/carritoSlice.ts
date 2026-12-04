import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { crearPedidoApi } from '../services/pedidosApi';
import type { ItemCarrito, Pedido } from '../types/pedido';
import type { EstadoCarga, ProductoCatalogo } from '../types/producto';

export interface CarritoState {
  cooperativaId: string | null;
  items: ItemCarrito[];
  estado: EstadoCarga;
  error: string | null;
  ultimoPedido: Pedido | null;
}

const initialState: CarritoState = {
  cooperativaId: null,
  items: [],
  estado: 'inactivo',
  error: null,
  ultimoPedido: null,
};

export const confirmarPedido = createAsyncThunk<
  Pedido,
  { cooperativaId: string; items: readonly ItemCarrito[]; token?: string | null },
  { rejectValue: string }
>('carrito/confirmarPedido', async ({ cooperativaId, items, token }, { rejectWithValue }) => {
  try {
    return await crearPedidoApi(
      {
        cooperativaId,
        items: items.map((item) => ({
          productoId: item.productoId,
          cantidad: item.cantidad,
        })),
      },
      token,
    );
  } catch (error: unknown) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo confirmar el pedido';
    return rejectWithValue(mensaje);
  }
});

const carritoSlice = createSlice({
  name: 'carrito',
  initialState,
  reducers: {
    agregarProductoAlCarrito(
      state,
      action: PayloadAction<{ cooperativaId: string; producto: ProductoCatalogo }>,
    ) {
      const { cooperativaId, producto } = action.payload;
      if (producto.stock <= 0) {
        return;
      }

      // Un pedido pertenece a una sola cooperativa: si cambia, reinicia el carrito
      if (state.cooperativaId && state.cooperativaId !== cooperativaId) {
        state.items = [];
      }
      state.cooperativaId = cooperativaId;
      state.ultimoPedido = null;
      state.error = null;

      const existente = state.items.find((item) => item.productoId === producto.id);
      if (existente) {
        if (existente.cantidad < producto.stock) {
          existente.cantidad += 1;
          existente.stockDisponible = producto.stock;
        }
      } else {
        state.items.push({
          productoId: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          stockDisponible: producto.stock,
          cantidad: 1,
        });
      }
    },
    actualizarCantidadItem(
      state,
      action: PayloadAction<{ productoId: string; cantidad: number }>,
    ) {
      const { productoId, cantidad } = action.payload;
      if (cantidad <= 0) {
        state.items = state.items.filter((item) => item.productoId !== productoId);
        return;
      }
      const existente = state.items.find((item) => item.productoId === productoId);
      if (existente) {
        existente.cantidad = Math.min(cantidad, existente.stockDisponible);
      }
    },
    quitarItemDelCarrito(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.productoId !== action.payload);
    },
    limpiarCarrito(state) {
      state.items = [];
      state.error = null;
      state.estado = 'inactivo';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(confirmarPedido.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(confirmarPedido.fulfilled, (state, action) => {
        state.estado = 'exito';
        state.ultimoPedido = action.payload;
        state.items = [];
        state.error = null;
      })
      .addCase(confirmarPedido.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload ?? action.error.message ?? 'Error al confirmar el pedido';
      });
  },
});

export const {
  agregarProductoAlCarrito,
  actualizarCantidadItem,
  quitarItemDelCarrito,
  limpiarCarrito,
} = carritoSlice.actions;

export const carritoReducer = carritoSlice.reducer;
