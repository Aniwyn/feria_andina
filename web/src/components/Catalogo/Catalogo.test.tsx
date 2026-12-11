import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../../store/store';
import { Catalogo } from './Catalogo';

function renderCatalogo(cooperativaId = 'coop-quebrada') {
  const store = createAppStore();
  return render(
    <Provider store={store}>
      <Catalogo cooperativaId={cooperativaId} />
    </Provider>,
  );
}

describe('Catalogo', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra estado de carga y luego renderiza los productos obtenidos de la API', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          cooperativaId: 'coop-quebrada',
          pagina: 1,
          porPagina: 20,
          tecnica: null,
          items: [
            { id: 'prod-1', nombre: 'Poncho de llama', precio: 45000, stock: 3, tecnica: 'telar' },
            {
              id: 'prod-2',
              nombre: 'Quinoa orgánica 1kg',
              precio: 4200.5,
              stock: 0,
              tecnica: 'alimentos',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderCatalogo('coop-quebrada');

    expect(screen.getByRole('status')).toHaveTextContent('Cargando catálogo...');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Poncho de llama' })).toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { name: 'Quinoa orgánica 1kg' })).toBeInTheDocument();
    expect(screen.getByText('Stock: 3')).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
  });

  it('permite filtrar por técnica y limpiar el filtro cuando no hay resultados', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url.includes('tecnica=telar')) {
        return new Response(
          JSON.stringify({
            cooperativaId: 'coop-quebrada',
            pagina: 1,
            porPagina: 20,
            tecnica: 'telar',
            items: [
              { id: 'prod-1', nombre: 'Poncho de llama', precio: 45000, stock: 3, tecnica: 'telar' },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (url.includes('tecnica=cesteria')) {
        return new Response(
          JSON.stringify({
            cooperativaId: 'coop-quebrada',
            pagina: 1,
            porPagina: 20,
            tecnica: 'cesteria',
            items: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response(
        JSON.stringify({
          cooperativaId: 'coop-quebrada',
          pagina: 1,
          porPagina: 20,
          tecnica: null,
          items: [
            { id: 'prod-1', nombre: 'Poncho de llama', precio: 45000, stock: 3, tecnica: 'telar' },
            {
              id: 'prod-6',
              nombre: 'Vasija de barro',
              precio: 16500,
              stock: 4,
              tecnica: 'ceramica',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    renderCatalogo('coop-quebrada');

    expect(await screen.findByRole('heading', { name: 'Vasija de barro' })).toBeInTheDocument();

    const botonTelar = screen.getByRole('button', { name: 'Telar' });
    fireEvent.click(botonTelar);

    expect(botonTelar).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Vasija de barro' })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { name: 'Poncho de llama' })).toBeInTheDocument();

    // Selecciona una técnica sin productos y verifica mensaje + botón para limpiar filtro
    fireEvent.click(screen.getByRole('button', { name: 'Cestería' }));

    expect(
      await screen.findByText('No hay productos disponibles para la técnica Cestería.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver todas las técnicas' }));
    expect(await screen.findByRole('heading', { name: 'Vasija de barro' })).toBeInTheDocument();

    const urls = fetchSpy.mock.calls.map(([arg]) => (typeof arg === 'string' ? arg : arg.toString()));
    expect(urls.some((u) => u.includes('tecnica=telar'))).toBe(true);
    expect(urls.some((u) => u.includes('tecnica=cesteria'))).toBe(true);
  });

  it('muestra una alerta de error cuando falla la consulta del catálogo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'cooperativaId es obligatorio' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    renderCatalogo('');

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('cooperativaId es obligatorio');
  });
});
