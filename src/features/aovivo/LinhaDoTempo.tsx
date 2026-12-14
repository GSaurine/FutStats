import { minutoNoRelogio } from '../../domain/aoVivo'
import type { AoVivo, Id } from '../../domain/types'
import { textoDoLance } from './textoDoLance'

function Marca({ tipo }: { tipo: AoVivo['lances'][number]['tipo'] }) {
  if (tipo === 'AMARELO') return <span className="inline-block h-4 w-3 rounded-sm bg-yellow-400" />
  if (tipo === 'VERMELHO') return <span className="inline-block h-4 w-3 rounded-sm bg-red-600" />
  const rotulo = { SUB: '⇄', ENTRADA: '↑', SAIDA: '↓', GOL: 'GOL', GOL_SOFRIDO: 'GOL' }[tipo]
  const cor =
    tipo === 'GOL' ? 'bg-time text-white' : tipo === 'GOL_SOFRIDO' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${cor}`}>{rotulo}</span>
}

export function LinhaDoTempo({
  aoVivo,
  duracaoMin,
  nome,
}: {
  aoVivo: AoVivo
  duracaoMin: number
  nome: (id: Id | undefined) => string
}) {
  const lances = aoVivo.lances
  if (lances.length === 0) return <p className="text-sm text-slate-400">Nenhum lance ainda.</p>
  return (
    <ol className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
      {[...lances].reverse().map((l) => (
        <li key={l.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
          <span className="w-12 shrink-0 text-right font-bold tabular-nums text-slate-500">{minutoNoRelogio(aoVivo, l, duracaoMin)}</span>
          <span className="flex w-9 shrink-0 justify-center">
            <Marca tipo={l.tipo} />
          </span>
          <span className="min-w-0 flex-1">{textoDoLance(l, nome)}</span>
        </li>
      ))}
    </ol>
  )
}
