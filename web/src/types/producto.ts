export const TECNICAS_PRODUCTO = [
  'telar',
  'tejido',
  'ceramica',
  'cesteria',
  'alimentos',
  'otros',
] as const;

export type TecnicaProducto = (typeof TECNICAS_PRODUCTO)[number];

export const ETIQUETAS_TECNICA: Readonly<Record<TecnicaProducto, string>> = {
  telar: 'Telar',
  tejido: 'Tejido a mano',
  ceramica: 'Cerámica',
  cesteria: 'Cestería',
  alimentos: 'Alimentos regionales',
  otros: 'Otros',
};

export interface Cooperativa {
  id: string;
  nombre: string;
  localidad: string;
  activa: boolean;
}

export interface ProductoCatalogo {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  tecnica?: TecnicaProducto;
}

export interface ProductoGestion extends ProductoCatalogo {
  cooperativaId: string;
}

export interface RespuestaCatalogo {
  cooperativaId: string;
  pagina: number;
  porPagina: number;
  tecnica?: TecnicaProducto | null;
  items: ProductoCatalogo[];
}

export type EstadoCarga = 'inactivo' | 'cargando' | 'exito' | 'error';
