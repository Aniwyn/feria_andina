import { render, screen, waitFor } from '@testing-library/react';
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
          items: [
            { id: 'prod-1', nombre: 'Poncho de llama', precio: 45000, stock: 3 },
            { id: 'prod-2', nombre: 'Quinoa orgánica 1kg', precio: 4200.5, stock: 0 },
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
