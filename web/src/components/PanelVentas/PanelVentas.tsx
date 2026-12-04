import { useEffect, useState } from 'react';
import { obtenerReporteVentasApi } from '../../services/pedidosApi';
import type { ReporteVentas } from '../../types/pedido';
import { formatearPrecioARS } from '../../utils/formatoPrecio';
import styles from './PanelVentas.module.css';

export interface PanelVentasProps {
  token: string;
}

export function PanelVentas({ token }: PanelVentasProps) {
  const [mes, setMes] = useState('');
  const [reporte, setReporte] = useState<ReporteVentas | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    const cargar = async () => {
      setCargando(true);
      setError(null);
      try {
        const data = await obtenerReporteVentasApi(token, mes || undefined);
        if (!cancelado) {
          setReporte(data);
        }
      } catch (err: unknown) {
        if (!cancelado) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el reporte de ventas');
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    };

    void cargar();
    return () => {
      cancelado = true;
    };
  }, [token, mes]);

  const maxTotalProducto =
    reporte && reporte.porProducto.length > 0
      ? Math.max(...reporte.porProducto.map((p) => p.total), 1)
      : 1;

  return (
    <section className={styles.seccion} aria-labelledby="panel-ventas-titulo">
      <div className={styles.encabezado}>
        <h2 id="panel-ventas-titulo" className={styles.titulo}>
          Panel de ventas
        </h2>
        <label className={styles.filtro}>
          Filtrar mes
          <input
            type="month"
            className={styles.inputMes}
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            aria-label="Filtrar ventas por mes"
          />
        </label>
      </div>

      {cargando && <p role="status">Cargando reporte de ventas...</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      {!cargando && reporte && (
        <>
          <div className={styles.kpis}>
            <div className={styles.kpi}>
              <p className={styles.kpiEtiqueta}>Total vendido</p>
              <p className={styles.kpiValor}>{formatearPrecioARS(reporte.resumen.totalVendido)}</p>
            </div>
            <div className={styles.kpi}>
              <p className={styles.kpiEtiqueta}>Pedidos activos</p>
              <p className={styles.kpiValor}>{reporte.resumen.cantidadPedidos}</p>
            </div>
            <div className={styles.kpi}>
              <p className={styles.kpiEtiqueta}>Unidades vendidas</p>
              <p className={styles.kpiValor}>{reporte.resumen.unidadesVendidas}</p>
            </div>
          </div>

          <div className={styles.bloque}>
            <h3 className={styles.subtitulo}>Ventas por producto</h3>
            {reporte.porProducto.length === 0 ? (
              <p>Todavía no hay ventas registradas para este período.</p>
            ) : (
              <ul className={styles.listaBarras} aria-label="Ventas por producto">
                {reporte.porProducto.map((item) => {
                  const porcentaje = Math.round((item.total / maxTotalProducto) * 100);
                  return (
                    <li key={item.productoId} className={styles.filaBarra}>
                      <div className={styles.metaBarra}>
                        <strong>{item.nombre}</strong>
                        <span>
                          {item.unidades} u. · {formatearPrecioARS(item.total)}
                        </span>
                      </div>
                      <div className={styles.pistaBarra}>
                        <div className={styles.rellenoBarra} style={{ width: `${porcentaje}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className={styles.bloque}>
            <h3 className={styles.subtitulo}>Ventas por mes</h3>
            {reporte.porMes.length === 0 ? (
              <p>Sin movimientos mensuales.</p>
            ) : (
              <div className={styles.tablaContenedor}>
                <table className={styles.tabla}>
                  <thead>
                    <tr>
                      <th>Mes</th>
                      <th>Pedidos</th>
                      <th>Unidades</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reporte.porMes.map((fila) => (
                      <tr key={fila.mes}>
                        <td>{fila.mes}</td>
                        <td>{fila.cantidadPedidos}</td>
                        <td>{fila.unidades}</td>
                        <td>{formatearPrecioARS(fila.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
