export const TECNICAS_PRODUCTO = [
  'telar',
  'tejido',
  'ceramica',
  'cesteria',
  'alimentos',
  'otros',
] as const;

export type TecnicaProducto = (typeof TECNICAS_PRODUCTO)[number];

/**
 * Representación de un producto tal como lo consume el catálogo del frontend.
 * Incluye únicamente las columnas necesarias para la vista.
 */
export interface ProductoCatalogo {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  tecnica: TecnicaProducto;
}

export interface ProductoGestion extends ProductoCatalogo {
  cooperativaId: string;
}

export interface ResultadoCatalogo {
  cooperativaId: string;
  pagina: number;
  porPagina: number;
  tecnica: TecnicaProducto | null;
  items: ProductoCatalogo[];
}
