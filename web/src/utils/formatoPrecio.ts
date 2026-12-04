const formateadorARS = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formatea un monto numérico en pesos argentinos (ej. "$ 45.000,00").
 */
export function formatearPrecioARS(precio: number): string {
  return formateadorARS.format(precio);
}
