import { useCallback, useEffect, useState } from 'react';
import { cambiarEstadoPedidoApi, listarPedidosApi } from '../../services/pedidosApi';
import type { EstadoPedido, Pedido } from '../../types/pedido';
import { formatearPrecioARS } from '../../utils/formatoPrecio';
import styles from './GestionPedidos.module.css';

export interface GestionPedidosProps {
  token: string;
  soloLectura?: boolean;
}

export function GestionPedidos({ token, soloLectura = false }: GestionPedidosProps) {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarPedidosApi(token);
      setPedidos(lista);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los pedidos');
    } finally {
      setCargando(false);
    }
  }, [token]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const avanzarEstado = async (pedidoId: string, nuevoEstado: EstadoPedido) => {
    setError(null);
    try {
      const actualizado = await cambiarEstadoPedidoApi(pedidoId, nuevoEstado, token);
      setPedidos((prev) => prev.map((p) => (p.id === pedidoId ? actualizado : p)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado');
    }
  };

  return (
    <section className={styles.seccion} aria-labelledby="gestion-pedidos-titulo">
      <div className={styles.encabezado}>
        <h2 id="gestion-pedidos-titulo" className={styles.titulo}>
          {soloLectura ? 'Mis pedidos' : 'Pedidos recibidos'}
        </h2>
        <button type="button" className={styles.botonRefrescar} onClick={() => void cargar()}>
          Actualizar
        </button>
      </div>

      {cargando && <p role="status">Cargando pedidos...</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {!cargando && pedidos.length === 0 && <p>No hay pedidos registrados todavía.</p>}

      <ul className={styles.lista} aria-label="Listado de pedidos">
        {pedidos.map((pedido) => (
          <li key={pedido.id} className={styles.tarjeta}>
            <div className={styles.cabeceraPedido}>
              <div>
                <strong>Pedido #{pedido.id.slice(0, 8)}</strong> ·{' '}
                <span>{new Date(pedido.creadoEn).toLocaleDateString('es-AR')}</span>
              </div>
              <span className={`${styles.badge} ${styles[pedido.estado]}`}>{pedido.estado}</span>
            </div>

            <ul className={styles.items}>
              {pedido.items.map((item) => (
                <li key={item.id}>
                  {item.cantidad} × {item.productoNombre ?? item.productoId} (
                  {formatearPrecioARS(item.precioUnitario)})
                </li>
              ))}
            </ul>

            <div>
              <strong>Total: {formatearPrecioARS(pedido.total)}</strong>
            </div>

            {!soloLectura && pedido.estado === 'recibido' && (
              <div className={styles.acciones}>
                <button
                  type="button"
                  className={styles.botonAvanzar}
                  onClick={() => void avanzarEstado(pedido.id, 'preparado')}
                >
                  Marcar preparado
                </button>
                <button
                  type="button"
                  className={styles.botonCancelar}
                  onClick={() => void avanzarEstado(pedido.id, 'cancelado')}
                >
                  Cancelar pedido
                </button>
              </div>
            )}

            {!soloLectura && pedido.estado === 'preparado' && (
              <div className={styles.acciones}>
                <button
                  type="button"
                  className={styles.botonAvanzar}
                  onClick={() => void avanzarEstado(pedido.id, 'entregado')}
                >
                  Marcar entregado
                </button>
                <button
                  type="button"
                  className={styles.botonCancelar}
                  onClick={() => void avanzarEstado(pedido.id, 'cancelado')}
                >
                  Cancelar pedido
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
