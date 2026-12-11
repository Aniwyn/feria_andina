import { useEffect, useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import {
  actualizarProductoApi,
  crearProductoApi,
  eliminarProductoApi,
} from '../../services/catalogoApi';
import { cargarCatalogo } from '../../store/catalogoSlice';
import {
  ETIQUETAS_TECNICA,
  TECNICAS_PRODUCTO,
  type ProductoCatalogo,
  type TecnicaProducto,
} from '../../types/producto';
import { formatearPrecioARS } from '../../utils/formatoPrecio';
import styles from './GestionProductos.module.css';

export interface GestionProductosProps {
  cooperativaId: string;
  token: string;
}

export function GestionProductos({ cooperativaId, token }: GestionProductosProps) {
  const dispatch = useAppDispatch();
  const { items, estado } = useAppSelector((state) => state.catalogo);
  const [nombre, setNombre] = useState('');
  const [tecnica, setTecnica] = useState<TecnicaProducto>('telar');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [tecnicaEdit, setTecnicaEdit] = useState<TecnicaProducto>('otros');
  const [precioEdit, setPrecioEdit] = useState('');
  const [stockEdit, setStockEdit] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(cargarCatalogo({ cooperativaId, pagina: 1 }));
  }, [dispatch, cooperativaId]);

  const handleCrear = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAviso(null);
    setError(null);
    try {
      await crearProductoApi(
        {
          nombre: nombre.trim(),
          precio: Number(precio),
          stock: Number.parseInt(stock, 10),
          tecnica,
        },
        token,
      );
      setNombre('');
      setTecnica('telar');
      setPrecio('');
      setStock('');
      setAviso('Producto publicado correctamente.');
      void dispatch(cargarCatalogo({ cooperativaId, pagina: 1 }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo publicar el producto');
    }
  };

  const iniciarEdicion = (producto: ProductoCatalogo) => {
    setEditandoId(producto.id);
    setTecnicaEdit(producto.tecnica ?? 'otros');
    setPrecioEdit(String(producto.precio));
    setStockEdit(String(producto.stock));
    setAviso(null);
    setError(null);
  };

  const guardarEdicion = async (id: string) => {
    setAviso(null);
    setError(null);
    try {
      await actualizarProductoApi(
        id,
        {
          tecnica: tecnicaEdit,
          precio: Number(precioEdit),
          stock: Number.parseInt(stockEdit, 10),
        },
        token,
      );
      setEditandoId(null);
      setAviso('Producto actualizado.');
      void dispatch(cargarCatalogo({ cooperativaId, pagina: 1 }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el producto');
    }
  };

  const handleEliminar = async (id: string) => {
    setAviso(null);
    setError(null);
    try {
      await eliminarProductoApi(id, token);
      setAviso('Producto dado de baja del catálogo.');
      void dispatch(cargarCatalogo({ cooperativaId, pagina: 1 }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el producto');
    }
  };

  return (
    <section className={styles.seccion} aria-labelledby="abm-productos-titulo">
      <div className={styles.tarjetaForm}>
        <h2 id="abm-productos-titulo" className={styles.titulo}>
          Publicar producto
        </h2>
        <form className={styles.gridForm} onSubmit={(e) => void handleCrear(e)}>
          <label className={styles.campo}>
            Nombre
            <input
              type="text"
              className={styles.input}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Manta tejida a telar"
              required
            />
          </label>
          <label className={styles.campo}>
            Técnica
            <select
              className={styles.input}
              value={tecnica}
              onChange={(e) => setTecnica(e.target.value as TecnicaProducto)}
            >
              {TECNICAS_PRODUCTO.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {ETIQUETAS_TECNICA[opcion]}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.campo}>
            Precio (ARS)
            <input
              type="number"
              min="0"
              step="0.01"
              className={styles.input}
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              placeholder="15000"
              required
            />
          </label>
          <label className={styles.campo}>
            Stock
            <input
              type="number"
              min="0"
              step="1"
              className={styles.input}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="10"
              required
            />
          </label>
          <button type="submit" className={styles.botonPrimario}>
            Publicar
          </button>
        </form>
      </div>

      {aviso && (
        <p role="status" className={styles.mensaje}>
          {aviso}
        </p>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <div>
        <h3 className={styles.titulo}>Productos publicados</h3>
        {estado === 'cargando' && <p role="status">Cargando productos...</p>}
        {estado === 'exito' && items.length === 0 && (
          <p>Todavía no publicaste productos en esta cooperativa.</p>
        )}
        <ul className={styles.lista} aria-label="Productos de la cooperativa">
          {items.map((producto) => (
            <li key={producto.id} className={styles.fila}>
              <div>
                <strong>{producto.nombre}</strong>
                <div>
                  {producto.tecnica ? `${ETIQUETAS_TECNICA[producto.tecnica]} · ` : ''}
                  {formatearPrecioARS(producto.precio)} ·{' '}
                  {producto.stock === 0 ? 'Sin stock' : `Stock: ${producto.stock}`}
                </div>
              </div>

              {editandoId === producto.id ? (
                <div className={styles.acciones}>
                  <select
                    aria-label={`Técnica de ${producto.nombre}`}
                    className={styles.inputChico}
                    value={tecnicaEdit}
                    onChange={(e) => setTecnicaEdit(e.target.value as TecnicaProducto)}
                  >
                    {TECNICAS_PRODUCTO.map((opcion) => (
                      <option key={opcion} value={opcion}>
                        {ETIQUETAS_TECNICA[opcion]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    aria-label={`Precio de ${producto.nombre}`}
                    className={styles.inputChico}
                    value={precioEdit}
                    onChange={(e) => setPrecioEdit(e.target.value)}
                  />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    aria-label={`Stock de ${producto.nombre}`}
                    className={styles.inputChico}
                    value={stockEdit}
                    onChange={(e) => setStockEdit(e.target.value)}
                  />
                  <button
                    type="button"
                    className={styles.botonPrimario}
                    onClick={() => void guardarEdicion(producto.id)}
                  >
                    Guardar
                  </button>
                  <button
                    type="button"
                    className={styles.botonSecundario}
                    onClick={() => setEditandoId(null)}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <div className={styles.acciones}>
                  <button
                    type="button"
                    className={styles.botonSecundario}
                    onClick={() => iniciarEdicion(producto)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className={styles.botonPeligro}
                    onClick={() => void handleEliminar(producto.id)}
                  >
                    Dar de baja
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
