import { Catalogo } from './components/Catalogo/Catalogo';

const COOPERATIVA_POR_DEFECTO = 'coop-quebrada';

export function App() {
  return (
    <main>
      <Catalogo cooperativaId={COOPERATIVA_POR_DEFECTO} />
    </main>
  );
}
