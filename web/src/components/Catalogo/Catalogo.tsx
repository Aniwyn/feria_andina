import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { cargarCatalogo } from '../../store/catalogoSlice';
import {
  ETIQUETAS_TECNICA,
  TECNICAS_PRODUCTO,
  type ProductoCatalogo,
  type TecnicaProducto,
} from '../../types/producto';
import { TarjetaProducto } from '../TarjetaProducto/TarjetaProducto';
import styles from './Catalogo.module.css';

export interface CatalogoProps {
  cooperativaId: string;
  onAgregarAlCarrito?: (producto: ProductoCatalogo) => void;
}

/**
 * Muestra el catálogo paginado de una cooperativa usando el slice `catalogo` de Redux,
 * con filtro por técnica artesanal.
 */
export function Catalogo({ cooperativaId, onAgregarAlCarrito }: CatalogoProps) {
  const dispatch = useAppDispatch();
  const { items, estado, error, pagina, porPagina, tecnica } = useAppSelector(
    (state) => state.catalogo,
  );
  const solicitudActivaRef = useRef<{ abort: () => void } | null>(null);

  const solicitarCatalogo = (numeroPagina: number, tecnicaSeleccionada: TecnicaProducto | null) => {
    solicitudActivaRef.current?.abort();
    const promesa = dispatch(
      cargarCatalogo({ cooperativaId, pagina: numeroPagina, tecnica: tecnicaSeleccionada }),
    );
    solicitudActivaRef.current = promesa;
  };

  useEffect(() => {
    const promesa = dispatch(cargarCatalogo({ cooperativaId, pagina: 1, tecnica: null }));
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

      <div className={styles.filtros} role="group" aria-label="Filtrar por técnica">
        <button
          type="button"
          aria-pressed={tecnica === null}
          className={`${styles.chip} ${tecnica === null ? styles.chipActivo : ''}`}
          onClick={() => solicitarCatalogo(1, null)}
        >
          Todas
        </button>
        {TECNICAS_PRODUCTO.map((opcion) => (
          <button
            key={opcion}
            type="button"
            aria-pressed={tecnica === opcion}
            className={`${styles.chip} ${tecnica === opcion ? styles.chipActivo : ''}`}
            onClick={() => solicitarCatalogo(1, opcion)}
          >
            {ETIQUETAS_TECNICA[opcion]}
          </button>
        ))}
      </div>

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
        <div className={styles.estado}>
          <span>
            {tecnica
              ? `No hay productos disponibles para la técnica ${ETIQUETAS_TECNICA[tecnica]}.`
              : 'No hay productos disponibles para esta cooperativa.'}
          </span>
          {tecnica && (
            <button
              type="button"
              className={styles.botonLimpiar}
              onClick={() => solicitarCatalogo(1, null)}
            >
              Ver todas las técnicas
            </button>
          )}
        </div>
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
              onClick={() => solicitarCatalogo(Math.max(1, pagina - 1), tecnica)}
            >
              Anterior
            </button>
            <span>Página {pagina}</span>
            <button
              type="button"
              className={styles.botonPagina}
              disabled={!hayPaginaSiguiente}
              onClick={() => solicitarCatalogo(pagina + 1, tecnica)}
            >
              Siguiente
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
