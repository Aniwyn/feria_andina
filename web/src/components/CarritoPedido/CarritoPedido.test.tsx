import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { agregarProductoAlCarrito } from '../../store/carritoSlice';
import { createAppStore } from '../../store/store';
import { CarritoPedido } from './CarritoPedido';

describe('CarritoPedido', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('limita la cantidad al stock disponible y confirma el pedido contra POST /pedidos', async () => {
    const store = createAppStore();
    store.dispatch(
      agregarProductoAlCarrito({
        cooperativaId: 'coop-quebrada',
        producto: { id: 'prod-1', nombre: 'Poncho de llama', precio: 45000, stock: 2 },
      }),
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/pedidos')) {
        return new Response(
          JSON.stringify({
            id: 'ped-nuevo-1',
            cooperativaId: 'coop-quebrada',
            compradorId: null,
            estado: 'recibido',
            total: 90000,
            creadoEn: '2026-12-04T15:00:00.000Z',
            actualizadoEn: '2026-12-04T15:00:00.000Z',
            items: [],
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({ cooperativaId: 'coop-quebrada', pagina: 1, porPagina: 20, items: [] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    render(
      <Provider store={store}>
        <CarritoPedido />
      </Provider>,
    );

    const botonSumar = screen.getByRole('button', { name: 'Sumar Poncho de llama' });
    fireEvent.click(botonSumar);
    // Con stock 2, al llegar a 2 el botón "+" queda deshabilitado
    expect(botonSumar).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    const confirmacion = await screen.findByRole('status');
    expect(confirmacion).toHaveTextContent('Pedido confirmado');
    expect(confirmacion).toHaveTextContent('recibido');
    expect(confirmacion).toHaveTextContent('ped-nuevo-1');
  });

  it('muestra alerta de error si la API responde 409 sin stock', async () => {
    const store = createAppStore();
    store.dispatch(
      agregarProductoAlCarrito({
        cooperativaId: 'coop-quebrada',
        producto: { id: 'prod-1', nombre: 'Poncho de llama', precio: 45000, stock: 1 },
      }),
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Stock insuficiente para el producto prod-1' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <Provider store={store}>
        <CarritoPedido />
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Stock insuficiente para el producto prod-1');
  });
});
