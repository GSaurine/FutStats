import { Link } from 'react-router-dom'
import { Cartao, EmBreve } from '../../ui/ui'

export default function JogosPage() {
  return (
    <div className="space-y-4">
      <EmBreve
        titulo="Jogos"
        fase={3}
        texto="Aqui você vai lançar cada jogo depois da partida: placar, relacionadas, campo, minutos, eventos e notas."
      />
      <Link to="/jogos/campo" className="block">
        <Cartao className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden>
            🟩
          </span>
          <div className="flex-1">
            <p className="font-semibold">Testar o campo livre</p>
            <p className="text-sm text-slate-500">Arraste as atletas do elenco para qualquer lugar do campo.</p>
          </div>
          <span className="text-slate-400">›</span>
        </Cartao>
      </Link>
    </div>
  )
}
