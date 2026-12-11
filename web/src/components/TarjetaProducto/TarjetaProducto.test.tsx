import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TarjetaProducto } from './TarjetaProducto';

describe('TarjetaProducto', () => {
  it('muestra nombre, precio en pesos argentinos y stock disponible', () => {
    render(
      <TarjetaProducto
        producto={{
          id: 'prod-1',
          nombre: 'Poncho de llama',
          precio: 45000,
          stock: 3,
        }}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Poncho de llama' })).toBeInTheDocument();
    expect(screen.getByText(/\$\s*45\.000,00/)).toBeInTheDocument();
    expect(screen.getByText('Stock: 3')).toBeInTheDocument();
    expect(screen.queryByText('Sin stock')).not.toBeInTheDocument();
  });

  it('muestra "Sin stock" cuando el stock del producto es 0', () => {
    render(
      <TarjetaProducto
        producto={{
          id: 'prod-2',
          nombre: 'Quinoa orgánica 1kg',
          precio: 4200.5,
          stock: 0,
        }}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Quinoa orgánica 1kg' })).toBeInTheDocument();
    expect(screen.getByText(/\$\s*4\.200,50/)).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
    expect(screen.queryByText(/Stock:/)).not.toBeInTheDocument();
  });

  it('muestra la etiqueta de técnica artesanal cuando está presente', () => {
    render(
      <TarjetaProducto
        producto={{
          id: 'prod-3',
          nombre: 'Poncho de llama',
          precio: 45000,
          stock: 2,
          tecnica: 'telar',
        }}
      />,
    );

    expect(screen.getByText('Telar')).toBeInTheDocument();
  });
});
