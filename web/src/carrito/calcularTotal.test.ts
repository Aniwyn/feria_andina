import { describe, expect, it } from 'vitest';
import { calcularTotal } from './calcularTotal';

describe('calcularTotal', () => {
  it('devuelve 0 para un carrito vacío', () => {
    expect(calcularTotal([])).toBe(0);
  });

  it('aplica el descuento de un producto y redondea a 2 decimales', () => {
    // 3 x 19.99 = 59.97; con 15 % de descuento = 50.9745 -> 50.97
    const total = calcularTotal([{ precio: 19.99, cantidad: 3, descuento: 0.15 }]);

    expect(total).toBe(50.97);
  });

  it('lanza "Cantidad inválida" si alguna cantidad es negativa', () => {
    expect(() =>
      calcularTotal([
        { precio: 100, cantidad: 1 },
        { precio: 50, cantidad: -2 },
      ]),
    ).toThrowError(new Error('Cantidad inválida'));
  });
});
