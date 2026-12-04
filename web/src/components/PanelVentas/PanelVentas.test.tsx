import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PanelVentas } from './PanelVentas';

describe('PanelVentas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra KPIs, ventas por producto y ventas por mes desde GET /reportes/ventas', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          cooperativaId: 'coop-quebrada',
          mesFiltro: null,
          resumen: {
            totalVendido: 98401,
            cantidadPedidos: 2,
            unidadesVendidas: 4,
          },
          porProducto: [
            { productoId: 'prod-1', nombre: 'Poncho de llama', unidades: 2, total: 90000 },
            { productoId: 'prod-2', nombre: 'Quinoa orgánica 1kg', unidades: 2, total: 8401 },
          ],
          porMes: [
            { mes: '2026-12', cantidadPedidos: 1, unidades: 1, total: 45000 },
            { mes: '2026-11', cantidadPedidos: 1, unidades: 3, total: 53401 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<PanelVentas token="token-demo" />);

    expect(await screen.findByText('Poncho de llama')).toBeInTheDocument();
    expect(screen.getByText('Quinoa orgánica 1kg')).toBeInTheDocument();
    expect(screen.getByText('2026-12')).toBeInTheDocument();
    expect(screen.getByText('2026-11')).toBeInTheDocument();
    expect(screen.getByText(/\$\s*98\.401,00/)).toBeInTheDocument();
  });

  it('muestra una alerta cuando falla la consulta del reporte', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'No tenés permiso para consultar reportes de ventas' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<PanelVentas token="token-invalido" />);

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('No tenés permiso para consultar reportes de ventas');
  });
});
