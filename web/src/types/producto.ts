export interface ProductoCatalogo {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
}

export interface RespuestaCatalogo {
  cooperativaId: string;
  pagina: number;
  porPagina: number;
  items: ProductoCatalogo[];
}

export type EstadoCarga = 'inactivo' | 'cargando' | 'exito' | 'error';
