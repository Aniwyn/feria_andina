/**
 * Representación de un producto tal como lo consume el catálogo del frontend.
 * Incluye únicamente las columnas necesarias para la vista.
 */
export interface ProductoCatalogo {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
}

export interface ResultadoCatalogo {
  cooperativaId: string;
  pagina: number;
  porPagina: number;
  items: ProductoCatalogo[];
}
