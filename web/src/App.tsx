import { useEffect, useState } from 'react';
import styles from './App.module.css';
import { CarritoPedido } from './components/CarritoPedido/CarritoPedido';
import { Catalogo } from './components/Catalogo/Catalogo';
import { GestionPedidos } from './components/GestionPedidos/GestionPedidos';
import { GestionProductos } from './components/GestionProductos/GestionProductos';
import { LoginForm } from './components/LoginForm/LoginForm';
import { PanelVentas } from './components/PanelVentas/PanelVentas';
import { useAppDispatch, useAppSelector } from './hooks/redux';
import { listarCooperativas } from './services/catalogoApi';
import { cerrarSesion } from './store/authSlice';
import { agregarProductoAlCarrito } from './store/carritoSlice';
import type { Cooperativa } from './types/producto';

type TabCooperativa = 'productos' | 'pedidos' | 'ventas';
type TabComprador = 'catalogo' | 'mis-pedidos';

const COOPERATIVAS_FALLBACK: Cooperativa[] = [
  { id: 'coop-quebrada', nombre: 'Manos de la Quebrada', localidad: 'Tilcara, Jujuy', activa: true },
  { id: 'coop-puna', nombre: 'Tejidos de la Puna', localidad: 'Abra Pampa, Jujuy', activa: true },
];

export function App() {
  const dispatch = useAppDispatch();
  const { usuario, token } = useAppSelector((state) => state.auth);
  const cantidadEnCarrito = useAppSelector((state) =>
    state.carrito.items.reduce((acc, item) => acc + item.cantidad, 0),
  );

  const [cooperativas, setCooperativas] = useState<Cooperativa[]>(COOPERATIVAS_FALLBACK);
  const [cooperativaSeleccionada, setCooperativaSeleccionada] = useState('coop-quebrada');
  const [tabCoop, setTabCoop] = useState<TabCooperativa>('productos');
  const [tabComprador, setTabComprador] = useState<TabComprador>('catalogo');
  const [mostrarLoginPublico, setMostrarLoginPublico] = useState(true);

  useEffect(() => {
    let cancelado = false;
    void listarCooperativas()
      .then((lista) => {
        if (!cancelado && lista.length > 0) {
          setCooperativas(lista);
          const primera = lista[0];
          if (primera) {
            setCooperativaSeleccionada((actual) =>
              lista.some((c) => c.id === actual) ? actual : primera.id,
            );
          }
        }
      })
      .catch(() => {
        // Mantiene las cooperativas por defecto si la API aún no está levantada.
      });
    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <h1 className={styles.marca}>Feria Andina</h1>
          <div className={styles.usuarioBar}>
            {usuario ? (
              <>
                <span className={styles.rolBadge}>{usuario.rol}</span>
                <span>{usuario.nombre}</span>
                <button
                  type="button"
                  className={styles.botonHeader}
                  onClick={() => dispatch(cerrarSesion())}
                >
                  Salir
                </button>
              </>
            ) : (
              <button
                type="button"
                className={styles.botonHeader}
                onClick={() => setMostrarLoginPublico((prev) => !prev)}
              >
                {mostrarLoginPublico ? 'Ver catálogo sin ingresar' : 'Ingresar'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className={styles.main}>
        {!usuario && mostrarLoginPublico && <LoginForm />}

        {!usuario && !mostrarLoginPublico && (
          <>
            <div className={styles.selectorCoop}>
              <label htmlFor="selector-coop-publico">Cooperativa:</label>
              <select
                id="selector-coop-publico"
                className={styles.select}
                value={cooperativaSeleccionada}
                onChange={(e) => setCooperativaSeleccionada(e.target.value)}
              >
                {cooperativas.map((coop) => (
                  <option key={coop.id} value={coop.id}>
                    {coop.nombre} ({coop.localidad})
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.layoutComprador}>
              <Catalogo
                cooperativaId={cooperativaSeleccionada}
                onAgregarAlCarrito={(producto) =>
                  dispatch(
                    agregarProductoAlCarrito({ cooperativaId: cooperativaSeleccionada, producto }),
                  )
                }
              />
              <CarritoPedido />
            </div>
          </>
        )}

        {usuario?.rol === 'comprador' && token && (
          <>
            <nav className={styles.tabs} aria-label="Navegación de comprador">
              <button
                type="button"
                className={`${styles.tab} ${tabComprador === 'catalogo' ? styles.tabActiva : ''}`}
                onClick={() => setTabComprador('catalogo')}
              >
                Catálogo y pedido {cantidadEnCarrito > 0 ? `(${cantidadEnCarrito})` : ''}
              </button>
              <button
                type="button"
                className={`${styles.tab} ${tabComprador === 'mis-pedidos' ? styles.tabActiva : ''}`}
                onClick={() => setTabComprador('mis-pedidos')}
              >
                Mis pedidos
              </button>
            </nav>

            {tabComprador === 'catalogo' ? (
              <>
                <div className={styles.selectorCoop}>
                  <label htmlFor="selector-coop-comprador">Cooperativa:</label>
                  <select
                    id="selector-coop-comprador"
                    className={styles.select}
                    value={cooperativaSeleccionada}
                    onChange={(e) => setCooperativaSeleccionada(e.target.value)}
                  >
                    {cooperativas.map((coop) => (
                      <option key={coop.id} value={coop.id}>
                        {coop.nombre} ({coop.localidad})
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.layoutComprador}>
                  <Catalogo
                    cooperativaId={cooperativaSeleccionada}
                    onAgregarAlCarrito={(producto) =>
                      dispatch(
                        agregarProductoAlCarrito({
                          cooperativaId: cooperativaSeleccionada,
                          producto,
                        }),
                      )
                    }
                  />
                  <CarritoPedido />
                </div>
              </>
            ) : (
              <GestionPedidos token={token} soloLectura />
            )}
          </>
        )}

        {usuario?.rol === 'cooperativa' && usuario.cooperativaId && token && (
          <>
            <nav className={styles.tabs} aria-label="Panel de cooperativa">
              <button
                type="button"
                className={`${styles.tab} ${tabCoop === 'productos' ? styles.tabActiva : ''}`}
                onClick={() => setTabCoop('productos')}
              >
                Productos (ABM)
              </button>
              <button
                type="button"
                className={`${styles.tab} ${tabCoop === 'pedidos' ? styles.tabActiva : ''}`}
                onClick={() => setTabCoop('pedidos')}
              >
                Pedidos
              </button>
              <button
                type="button"
                className={`${styles.tab} ${tabCoop === 'ventas' ? styles.tabActiva : ''}`}
                onClick={() => setTabCoop('ventas')}
              >
                Ventas
              </button>
            </nav>

            {tabCoop === 'productos' && (
              <GestionProductos cooperativaId={usuario.cooperativaId} token={token} />
            )}
            {tabCoop === 'pedidos' && <GestionPedidos token={token} />}
            {tabCoop === 'ventas' && <PanelVentas token={token} />}
          </>
        )}
      </main>
    </div>
  );
}
