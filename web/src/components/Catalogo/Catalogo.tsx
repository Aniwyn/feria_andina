import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { cargarCatalogo } from '../../store/catalogoSlice';
import { TarjetaProducto } from '../TarjetaProducto/TarjetaProducto';
import styles from './Catalogo.module.css';

export interface CatalogoProps {
  cooperativaId: string;
}

export function Catalogo({ cooperativaId }: CatalogoProps) {
  const dispatch = useAppDispatch();
  const { items, estado, error, porPagina } = useAppSelector((state) => state.catalogo);
  const [paginacion, setPaginacion] = useState({ cooperativaId, pagina: 1 });

  const pagina = paginacion.cooperativaId === cooperativaId ? paginacion.pagina : 1;

  useEffect(() => {
    const promesa = dispatch(cargarCatalogo({ cooperativaId, pagina }));
    return () => {
      promesa.abort();
    };
  }, [dispatch, cooperativaId, pagina]);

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
                <TarjetaProducto producto={producto} />
              </li>
            ))}
          </ul>

          <nav className={styles.paginacion} aria-label="Paginación del catálogo">
            <button
              type="button"
              className={styles.botonPagina}
              disabled={pagina === 1}
              onClick={() =>
                setPaginacion({ cooperativaId, pagina: Math.max(1, pagina - 1) })
              }
            >
              Anterior
            </button>
            <span>Página {pagina}</span>
            <button
              type="button"
              className={styles.botonPagina}
              disabled={!hayPaginaSiguiente}
              onClick={() => setPaginacion({ cooperativaId, pagina: pagina + 1 })}
            >
              Siguiente
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
