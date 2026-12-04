import { describe, expect, it } from 'vitest';
import { calcularTotal } from './calcularTotal';

describe('calcularTotal', () => {
  it('devuelve 0 cuando el carrito está vacío', () => {
    expect(calcularTotal([])).toBe(0);
  });

  it('calcula el total de un producto con descuento redondeado a 2 decimales', () => {
    expect(calcularTotal([{ precio: 100, cantidad: 2, descuento: 0.15 }])).toBe(
      170,
    );
    expect(calcularTotal([{ precio: 99.99, cantidad: 1, descuento: 0.15 }])).toBe(
      84.99,
    );
  });

  it('calcula el total de múltiples productos con y sin descuento', () => {
    const items = [
      { precio: 19.99, cantidad: 2 },
      { precio: 33.33, cantidad: 1, descuento: 0.1 },
    ];

    expect(calcularTotal(items)).toBe(69.98);
  });

  it('lanza un error con "Cantidad inválida" si alguna cantidad es negativa', () => {
    expect(() =>
      calcularTotal([{ precio: 50, cantidad: -1 }]),
    ).toThrowError(new Error('Cantidad inválida'));

    expect(() =>
      calcularTotal([
        { precio: 100, cantidad: 2 },
        { precio: 25, cantidad: -3, descuento: 0.1 },
      ]),
    ).toThrowError(new Error('Cantidad inválida'));
  });
});
