export interface ItemCarrito {
  precio: number;
  cantidad: number;
  /** Descuento proporcional entre 0 y 1 (por ejemplo, 0.2 = 20 %). */
  descuento?: number;
}

/**
 * Calcula el total del carrito aplicando el descuento de cada item.
 * El redondeo a 2 decimales se aplica una sola vez, sobre el total final.
 *
 * @throws {Error} "Cantidad inválida" si algún item tiene cantidad negativa.
 */
export function calcularTotal(items: readonly ItemCarrito[]): number {
  const total = items.reduce((acumulado, item) => {
    if (item.cantidad < 0) {
      throw new Error('Cantidad inválida');
    }

    const descuento = item.descuento ?? 0;
    return acumulado + item.precio * item.cantidad * (1 - descuento);
  }, 0);

  return redondearADosDecimales(total);
}

function redondearADosDecimales(valor: number): number {
  // Number.EPSILON compensa errores de punto flotante (p. ej. 1.005 -> 1.01).
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}
