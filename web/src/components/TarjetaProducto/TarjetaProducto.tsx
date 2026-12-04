import type { ProductoCatalogo } from '../../types/producto';
import { formatearPrecioARS } from '../../utils/formatoPrecio';
import styles from './TarjetaProducto.module.css';

export interface TarjetaProductoProps {
  producto: ProductoCatalogo;
}

export function TarjetaProducto({ producto }: TarjetaProductoProps) {
  const sinStock = producto.stock === 0;

  return (
    <article className={styles.tarjeta}>
      <h3 className={styles.nombre}>{producto.nombre}</h3>
      <p className={sinStock ? styles.precioSinStock : styles.precio}>
        {formatearPrecioARS(producto.precio)}
      </p>
      {sinStock ? (
        <p className={styles.sinStock}>Sin stock</p>
      ) : (
        <p className={styles.stock}>Stock: {producto.stock}</p>
      )}
    </article>
  );
}
