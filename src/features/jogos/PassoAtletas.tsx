import { useState } from 'react'
import { ajustarCartoes, formatarNota, jogou, lerNota, marcarEntrada, minutosJogados } from '../../domain/jogo'
import type { Atleta, Id, Jogo, Participacao } from '../../domain/types'
import { Avatar } from '../../ui/Avatar'
import { Contador } from '../../ui/Contador'

export function PassoAtletas({
  jogo,
  parts,
  atletas,
  mudarPart,
  destaque,
}: {
  jogo: Jogo
  parts: Participacao[]
  atletas: Atleta[]
  mudarPart: (atletaId: Id, fn: (p: Participacao) => Participacao) => void
  destaque?: Set<Id>
}) {
  const porId = new Map(atletas.map((a) => [a.id, a]))
  const ordenadas = [...parts].sort(
    (a, b) =>
      Number(b.titular) - Number(a.titular) ||
      Number(jogou(b)) - Number(jogou(a)) ||
      (porId.get(a.atletaId)?.numero ?? 999) - (porId.get(b.atletaId)?.numero ?? 999),
  )
  if (parts.length === 0) return <p className="text-center text-slate-500">Nenhuma atleta relacionada.</p>
  return (
    <div className="space-y-3">
      {ordenadas.map((p) => {
        const a = porId.get(p.atletaId)
        return a ? (
          <CartaoAtleta
            key={p.id}
            atleta={a}
            p={p}
            duracao={jogo.duracaoMin}
            mudar={(fn) => mudarPart(p.atletaId, fn)}
            destaque={destaque?.has(p.atletaId)}
          />
        ) : null
      })}
    </div>
  )
}

function Minuto({ valor, aoMudar, rotulo }: { valor: number | null; aoMudar: (v: number) => void; rotulo: string }) {
  return (
    <label className="flex flex-col items-center">
      <span className="text-xs text-slate-500">{rotulo}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={200}
        className="mt-0.5 h-9 w-16 rounded-lg border border-slate-300 text-center text-lg font-bold outline-none focus:border-time"
        value={valor ?? ''}
        onChange={(e) => aoMudar(Math.max(0, Number(e.target.value) || 0))}
      />
    </label>
  )
}

function CartaoAtleta({
  atleta,
  p,
  duracao,
  mudar,
  destaque,
}: {
  atleta: Atleta
  p: Participacao
  duracao: number
  mudar: (fn: (p: Participacao) => Participacao) => void
  destaque?: boolean
}) {
  const [notaTexto, setNotaTexto] = useState(p.nota === undefined ? '' : formatarNota(p.nota))
  const entrou = jogou(p)

  return (
    <div className={`rounded-2xl bg-white p-4 ring-1 ${destaque ? 'ring-2 ring-amber-400' : 'ring-slate-200'}`}>
      <div className="flex items-center gap-3">
        <Avatar atleta={atleta} tamanho={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">
            {atleta.numero !== undefined && <span className="text-slate-400">{atleta.numero} · </span>}
            {atleta.apelido || atleta.nome}
          </p>
          <p className="text-xs text-slate-500">
            {p.titular ? 'Titular' : entrou ? 'Entrou no jogo' : 'Não entrou'}
            {entrou && ` · ${minutosJogados(p)} min`}
          </p>
        </div>
        {!p.titular && (
          <label className="flex items-center gap-2 text-sm font-medium">
            Entrou?
            <input
              type="checkbox"
              className="h-5 w-5 accent-time"
              checked={entrou}
              onChange={(e) => mudar((x) => marcarEntrada(x, e.target.checked ? Math.max(0, duracao - 15) : null, duracao))}
            />
          </label>
        )}
      </div>

      {entrou && (
        <>
          <div className="mt-3 flex items-end justify-around gap-2">
            {p.titular ? (
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-500">Entrou</span>
                <span className="mt-0.5 flex h-9 items-center text-lg font-bold text-slate-400">0</span>
              </div>
            ) : (
              <Minuto rotulo="Entrou (min)" valor={p.entrouMin} aoMudar={(v) => mudar((x) => ({ ...x, entrouMin: v, periodos: undefined }))} />
            )}
            <Minuto rotulo="Saiu (min)" valor={p.saiuMin} aoMudar={(v) => mudar((x) => ({ ...x, saiuMin: v, periodos: undefined }))} />
            <label className="flex flex-col items-center">
              <span className="text-xs text-slate-500">Nota (0 a 10)</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="–"
                className="mt-0.5 h-9 w-16 rounded-lg border border-slate-300 text-center text-lg font-bold outline-none focus:border-time"
                value={notaTexto}
                onChange={(e) => {
                  setNotaTexto(e.target.value)
                  const n = lerNota(e.target.value)
                  mudar((x) => ({ ...x, nota: n }))
                }}
                onBlur={() => setNotaTexto(p.nota === undefined ? '' : formatarNota(p.nota))}
              />
            </label>
          </div>
          {p.periodos && p.periodos.length > 1 && (
            <p className="mt-2 text-center text-xs text-slate-500">
              Em campo: {p.periodos.map((x) => `${x.de}' a ${x.ate ?? '…'}'`).join(', ')}. Mudar os minutos acima apaga essas idas e voltas.
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-y-3">
            <Contador rotulo="Gols" valor={p.gols} aoMudar={(v) => mudar((x) => ({ ...x, gols: v }))} />
            <Contador rotulo="Assistências" valor={p.assistencias} aoMudar={(v) => mudar((x) => ({ ...x, assistencias: v }))} />
            <Contador rotulo="Desarmes" valor={p.desarmes} aoMudar={(v) => mudar((x) => ({ ...x, desarmes: v }))} />
            <Contador rotulo="Defesas" valor={p.defesas} aoMudar={(v) => mudar((x) => ({ ...x, defesas: v }))} />
          </div>
          <div className="mt-3 flex items-center justify-center gap-3">
            <button
              type="button"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ${
                p.amarelos ? 'bg-yellow-100 ring-yellow-400' : 'ring-slate-200 text-slate-500'
              }`}
              onClick={() => mudar((x) => ajustarCartoes({ ...x, amarelos: ((x.amarelos + 1) % 3) as 0 | 1 | 2, vermelho: x.amarelos === 2 ? false : x.vermelho }))}
            >
              <span className="inline-block h-4 w-3 rounded-sm bg-yellow-400" /> {p.amarelos}
            </button>
            <button
              type="button"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ${
                p.vermelho ? 'bg-red-100 ring-red-400' : 'ring-slate-200 text-slate-500'
              }`}
              onClick={() => mudar((x) => ({ ...x, vermelho: !x.vermelho }))}
            >
              <span className="inline-block h-4 w-3 rounded-sm bg-red-600" /> {p.vermelho ? 'Expulsa' : 'Vermelho'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
