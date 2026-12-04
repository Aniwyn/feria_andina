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
}

export interface ProductoGestion extends ProductoCatalogo {
  cooperativaId: string;
}

export interface RespuestaCatalogo {
  cooperativaId: string;
  pagina: number;
  porPagina: number;
  items: ProductoCatalogo[];
}

export type EstadoCarga = 'inactivo' | 'cargando' | 'exito' | 'error';
