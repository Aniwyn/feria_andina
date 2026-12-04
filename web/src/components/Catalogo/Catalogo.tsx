import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { cargarCatalogo } from '../../store/catalogoSlice';
import type { ProductoCatalogo } from '../../types/producto';
import { TarjetaProducto } from '../TarjetaProducto/TarjetaProducto';
import styles from './Catalogo.module.css';

export interface CatalogoProps {
  cooperativaId: string;
  onAgregarAlCarrito?: (producto: ProductoCatalogo) => void;
}

/**
 * Muestra el catálogo paginado de una cooperativa usando el slice `catalogo` de Redux.
 */
export function Catalogo({ cooperativaId, onAgregarAlCarrito }: CatalogoProps) {
  const dispatch = useAppDispatch();
  const { items, estado, error, pagina, porPagina } = useAppSelector((state) => state.catalogo);
  const solicitudActivaRef = useRef<{ abort: () => void } | null>(null);

  const solicitarPagina = (numeroPagina: number) => {
    solicitudActivaRef.current?.abort();
    const promesa = dispatch(cargarCatalogo({ cooperativaId, pagina: numeroPagina }));
    solicitudActivaRef.current = promesa;
  };

  useEffect(() => {
    const promesa = dispatch(cargarCatalogo({ cooperativaId, pagina: 1 }));
    solicitudActivaRef.current = promesa;
    return () => {
      promesa.abort();
      solicitudActivaRef.current = null;
    };
  }, [dispatch, cooperativaId]);

  const hayPaginaSiguiente = items.length === porPagina;

  return (
    <section className={styles.seccion} aria-labelledby="catalogo-titulo">
      <h2 id="catalogo-titulo" className={styles.titulo}>
        Catálogo de productos
      </h2>

      {estado === 'cargando' && (
        <p role="status" className={styles.estado}>
          Cargando catálogo...
        </p>
      )}

      {estado === 'error' && (
        <p role="alert" className={styles.error}>
          {error ?? 'Ocurrió un error al cargar el catálogo.'}
        </p>
      )}

      {estado === 'exito' && items.length === 0 && (
        <p className={styles.estado}>No hay productos disponibles para esta cooperativa.</p>
      )}

      {estado === 'exito' && items.length > 0 && (
        <>
          <ul className={styles.grilla} aria-label="Listado de productos">
            {items.map((producto) => (
              <li key={producto.id}>
                <TarjetaProducto producto={producto} onAgregar={onAgregarAlCarrito} />
              </li>
            ))}
          </ul>

          <nav className={styles.paginacion} aria-label="Paginación del catálogo">
            <button
              type="button"
              className={styles.botonPagina}
              disabled={pagina === 1}
              onClick={() => solicitarPagina(Math.max(1, pagina - 1))}
            >
              Anterior
            </button>
            <span>Página {pagina}</span>
            <button
              type="button"
              className={styles.botonPagina}
              disabled={!hayPaginaSiguiente}
              onClick={() => solicitarPagina(pagina + 1)}
            >
              Siguiente
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
