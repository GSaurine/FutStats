import { HashRouter, Route, Routes } from 'react-router-dom'
import Layout from './Layout'
import InicioPage from '../features/inicio/InicioPage'
import ElencoPage from '../features/elenco/ElencoPage'
import AtletaPage from '../features/elenco/AtletaPage'
import JogosPage from '../features/jogos/JogosPage'
import LancarJogoPage from '../features/jogos/LancarJogoPage'
import AoVivoPage from '../features/aovivo/AoVivoPage'
import ResumoJogoPage from '../features/jogos/ResumoJogoPage'
import EstatisticasPage from '../features/estatisticas/EstatisticasPage'
import AjustesPage from '../features/ajustes/AjustesPage'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<InicioPage />} />
          <Route path="elenco" element={<ElencoPage />} />
          <Route path="elenco/:atletaId" element={<AtletaPage />} />
          <Route path="jogos" element={<JogosPage />} />
          <Route path="jogos/:jogoId" element={<ResumoJogoPage />} />
          <Route path="jogos/:jogoId/editar" element={<LancarJogoPage />} />
          <Route path="jogos/:jogoId/aovivo" element={<AoVivoPage />} />
          <Route path="estatisticas" element={<EstatisticasPage />} />
          <Route path="ajustes" element={<AjustesPage />} />
          <Route path="*" element={<InicioPage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
