import { describe, expect, it } from 'vitest';
import { calcularTotalPedido } from '../src/domain/totales.js';

describe('calcularTotalPedido (regla de descuentos y totales con casos borde)', () => {
  it('devuelve 0 para un pedido vacío', () => {
    expect(calcularTotalPedido([])).toBe(0);
  });

  it('respeta el límite inferior de descuento (0) y sin descuento definido', () => {
    expect(calcularTotalPedido([{ precioUnitario: 1500, cantidad: 2, descuento: 0 }])).toBe(9999);
    expect(calcularTotalPedido([{ precioUnitario: 1500, cantidad: 2 }])).toBe(3000);
  });

  it('respeta el límite superior de descuento (1 = 100 % bonificado)', () => {
    expect(calcularTotalPedido([{ precioUnitario: 45000, cantidad: 1, descuento: 1 }])).toBe(0);
  });

  it('acepta el límite precio = 0 para muestras o productos bonificados', () => {
    expect(
      calcularTotalPedido([
        { precioUnitario: 0, cantidad: 3 },
        { precioUnitario: 1000, cantidad: 1, descuento: 0.25 },
      ]),
    ).toBe(750);
  });

  it('maneja errores de punto flotante y redondea el total a 2 decimales', () => {
    // 19.99 * 3 = 59.97; con 15 % de descuento = 50.9745 -> 50.97
    expect(calcularTotalPedido([{ precioUnitario: 19.99, cantidad: 3, descuento: 0.15 }])).toBe(
      50.97,
    );
    // 1.005 redondea hacia arriba a 1.01 gracias a Number.EPSILON
    expect(calcularTotalPedido([{ precioUnitario: 1.005, cantidad: 1 }])).toBe(1.01);
  });

  it.each([-0.01, 1.01, 20, Number.NaN, Number.POSITIVE_INFINITY])(
    'rechaza descuentos fuera de [0, 1] o no finitos (%s)',
    (descuentoInvalido) => {
      expect(() =>
        calcularTotalPedido([
          { precioUnitario: 1000, cantidad: 1, descuento: descuentoInvalido },
        ]),
      ).toThrowError('El descuento debe estar entre 0 y 1');
    },
  );

  it.each([-1, -0.01, Number.NaN, Number.POSITIVE_INFINITY])(
    'rechaza precios negativos o no finitos (%s)',
    (precioInvalido) => {
      expect(() =>
        calcularTotalPedido([{ precioUnitario: precioInvalido, cantidad: 1 }]),
      ).toThrowError('Precio inválido');
    },
  );

  it.each([0, -1, 1.5, Number.NaN])(
    'rechaza cantidades <= 0, decimales o no finitas (%s)',
    (cantidadInvalida) => {
      expect(() =>
        calcularTotalPedido([{ precioUnitario: 500, cantidad: cantidadInvalida }]),
      ).toThrowError('Cantidad inválida');
    },
  );
});
