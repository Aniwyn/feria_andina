import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import {
  actualizarCantidadItem,
  confirmarPedido,
  quitarItemDelCarrito,
} from '../../store/carritoSlice';
import { cargarCatalogo } from '../../store/catalogoSlice';
import { formatearPrecioARS } from '../../utils/formatoPrecio';
import styles from './CarritoPedido.module.css';

export function CarritoPedido() {
  const dispatch = useAppDispatch();
  const { cooperativaId, items, estado, error, ultimoPedido } = useAppSelector(
    (state) => state.carrito,
  );
  const token = useAppSelector((state) => state.auth.token);

  const total =
    Math.round(
      (items.reduce((acc, item) => acc + item.precio * item.cantidad, 0) + Number.EPSILON) * 100,
    ) / 100;

  const handleConfirmar = async () => {
    if (!cooperativaId || items.length === 0) {
      return;
    }
    const resultado = await dispatch(confirmarPedido({ cooperativaId, items, token }));
    if (confirmarPedido.fulfilled.match(resultado)) {
      void dispatch(cargarCatalogo({ cooperativaId, pagina: 1 }));
    }
  };

  return (
    <section className={styles.panel} aria-labelledby="carrito-titulo">
      <h2 id="carrito-titulo" className={styles.titulo}>
        Tu pedido
      </h2>

      {ultimoPedido && (
        <div role="status" className={styles.exito}>
          <strong>Pedido confirmado</strong> ({ultimoPedido.estado}) · Total:{' '}
          {formatearPrecioARS(ultimoPedido.total)} · Código: <code>{ultimoPedido.id}</code>
        </div>
      )}

      {estado === 'error' && error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className={styles.vacio}>
          Todavía no agregaste productos. Elegí productos del catálogo para armar tu pedido.
        </p>
      ) : (
        <>
          <ul className={styles.lista} aria-label="Productos en tu pedido">
            {items.map((item) => (
              <li key={item.productoId} className={styles.item}>
                <div className={styles.info}>
                  <strong>{item.nombre}</strong>
                  <span>
                    {formatearPrecioARS(item.precio)} c/u · Máx. {item.stockDisponible}
                  </span>
                </div>
                <div className={styles.controles}>
                  <button
                    type="button"
                    className={styles.botonCantidad}
                    aria-label={`Restar ${item.nombre}`}
                    onClick={() =>
                      dispatch(
                        actualizarCantidadItem({
                          productoId: item.productoId,
                          cantidad: item.cantidad - 1,
                        }),
                      )
                    }
                  >
                    −
                  </button>
                  <span>{item.cantidad}</span>
                  <button
                    type="button"
                    className={styles.botonCantidad}
                    aria-label={`Sumar ${item.nombre}`}
                    disabled={item.cantidad >= item.stockDisponible}
                    onClick={() =>
                      dispatch(
                        actualizarCantidadItem({
                          productoId: item.productoId,
                          cantidad: item.cantidad + 1,
                        }),
                      )
                    }
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className={styles.botonQuitar}
                    onClick={() => dispatch(quitarItemDelCarrito(item.productoId))}
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className={styles.resumen}>
            <span>Total</span>
            <span>{formatearPrecioARS(total)}</span>
          </div>

          <button
            type="button"
            className={styles.botonConfirmar}
            disabled={estado === 'cargando'}
            onClick={() => void handleConfirmar()}
          >
            {estado === 'cargando' ? 'Confirmando...' : 'Confirmar pedido'}
          </button>
        </>
      )}
    </section>
  );
}
