import { ETIQUETAS_TECNICA, type ProductoCatalogo } from '../../types/producto';
import { formatearPrecioARS } from '../../utils/formatoPrecio';
import styles from './TarjetaProducto.module.css';

export interface TarjetaProductoProps {
  producto: ProductoCatalogo;
  onAgregar?: (producto: ProductoCatalogo) => void;
}

export function TarjetaProducto({ producto, onAgregar }: TarjetaProductoProps) {
  const sinStock = producto.stock === 0;

  return (
    <article className={styles.tarjeta}>
      {producto.tecnica && (
        <span className={styles.tecnica}>{ETIQUETAS_TECNICA[producto.tecnica]}</span>
      )}
      <h3 className={styles.nombre}>{producto.nombre}</h3>
      <p className={sinStock ? styles.precioSinStock : styles.precio}>
        {formatearPrecioARS(producto.precio)}
      </p>
      {sinStock ? (
        <p className={styles.sinStock}>Sin stock</p>
      ) : (
        <p className={styles.stock}>Stock: {producto.stock}</p>
      )}
      {onAgregar && !sinStock && (
        <button
          type="button"
          className={styles.botonAgregar}
          onClick={() => onAgregar(producto)}
        >
          Agregar al pedido
        </button>
      )}
    </article>
  );
}
