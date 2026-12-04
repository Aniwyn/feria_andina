import type { ItemCalculoPedido } from '../models/pedidos.types.js';

function redondearADosDecimales(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula el total de un pedido aplicando descuentos proporcionales en [0, 1]
 * y redondeando a 2 decimales. Valida precios, cantidades y rangos de descuento.
 */
export function calcularTotalPedido(items: readonly ItemCalculoPedido[]): number {
  let total = 0;

  for (const item of items) {
    if (!Number.isFinite(item.precioUnitario) || item.precioUnitario < 0) {
      throw new Error('Precio inválido');
    }

    if (!Number.isFinite(item.cantidad) || !Number.isInteger(item.cantidad) || item.cantidad <= 0) {
      throw new Error('Cantidad inválida');
    }

    const descuento = item.descuento ?? 0;
    if (!Number.isFinite(descuento) || descuento < 0 || descuento > 1) {
      throw new Error('El descuento debe estar entre 0 y 1');
    }

    total += item.precioUnitario * item.cantidad * (1 - descuento);
  }

  return redondearADosDecimales(total);
}
