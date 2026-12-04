import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { iniciarSesion } from '../../store/authSlice';
import styles from './LoginForm.module.css';

export function LoginForm() {
  const dispatch = useAppDispatch();
  const { estado, error } = useAppSelector((state) => state.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void dispatch(iniciarSesion({ email, password }));
  };

  const completarDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('feria2026');
  };

  return (
    <section className={styles.contenedor} aria-labelledby="login-titulo">
      <h2 id="login-titulo" className={styles.titulo}>
        Ingresar a Feria Andina
      </h2>
      <p className={styles.subtitulo}>
        Elegí tu cuenta de cooperativa o comprador para gestionar la feria.
      </p>

      <form className={styles.formulario} onSubmit={handleSubmit}>
        <label className={styles.campo}>
          Email
          <input
            type="email"
            className={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@cooperativa.org"
            required
          />
        </label>

        <label className={styles.campo}>
          Contraseña
          <input
            type="password"
            className={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </label>

        {estado === 'error' && error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}

        <button
          type="submit"
          className={styles.botonIngresar}
          disabled={estado === 'cargando'}
        >
          {estado === 'cargando' ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>

      <div className={styles.accesosDemo}>
        <p className={styles.tituloDemo}>Accesos rápidos de demostración (clave: feria2026):</p>
        <button
          type="button"
          className={styles.botonDemo}
          onClick={() => completarDemo('rosa@manosdelaquebrada.org')}
        >
          Cooperativa · Rosa Vilte (Manos de la Quebrada)
        </button>
        <button
          type="button"
          className={styles.botonDemo}
          onClick={() => completarDemo('carlos@tejidosdelapuna.org')}
        >
          Cooperativa · Carlos Quispe (Tejidos de la Puna)
        </button>
        <button
          type="button"
          className={styles.botonDemo}
          onClick={() => completarDemo('comprador@feriaandina.org')}
        >
          Comprador · Lucía Compradora
        </button>
      </div>
    </section>
  );
}
