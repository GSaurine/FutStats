import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { trocarCategoria, useCategoriaAtiva, useCategorias } from './useCategoriaAtiva'
import { IconeAjustes, IconeElenco, IconeInicio, IconeJogos, IconeNumeros } from '../ui/Icones'
import PrimeiraCategoria from '../features/categorias/PrimeiraCategoria'

const ABAS = [
  { to: '/', label: 'Início', Icone: IconeInicio },
  { to: '/jogos', label: 'Ao vivo', Icone: IconeJogos },
  { to: '/elenco', label: 'Elenco', Icone: IconeElenco },
  { to: '/estatisticas', label: 'Números', Icone: IconeNumeros },
  { to: '/ajustes', label: 'Ajustes', Icone: IconeAjustes },
]

export default function Layout() {
  const categorias = useCategorias()
  const ativa = useCategoriaAtiva()
  const config = useLiveQuery(() => db.configuracao.get('app'), [])
  const { pathname } = useLocation()
  const cor = config?.corPrimaria || ativa?.cor || undefined

  if (categorias === undefined || ativa === undefined) return null
  // Sem nenhuma categoria, só a tela de boas-vindas (e Ajustes, para restaurar backup)
  const semCategoria = ativa === null && pathname !== '/ajustes'

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col">
      <header
        className="sticky top-0 z-10 flex items-center gap-3 bg-time px-4 py-3 text-white shadow"
        style={cor ? { backgroundColor: cor } : undefined}
      >
        <span className="text-lg font-bold">{config?.nomeTime || 'FutStats'}</span>
        {categorias.length > 0 && ativa && (
          <select
            aria-label="Categoria ativa"
            className="ml-auto rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium text-white outline-none"
            value={ativa.id}
            onChange={(e) => void trocarCategoria(e.target.value)}
          >
            {categorias.map((c) => (
              <option key={c.id} value={c.id} className="text-slate-900">
                {c.nome} · {c.temporada}
              </option>
            ))}
          </select>
        )}
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-24 pt-4">
        {semCategoria ? <PrimeiraCategoria /> : <Outlet />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-xl border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        {ABAS.map((aba) => (
          <NavLink
            key={aba.to}
            to={aba.to}
            end={aba.to === '/'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${isActive ? 'font-semibold text-time' : 'text-slate-500'}`
            }
          >
            <aba.Icone />
            {aba.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
