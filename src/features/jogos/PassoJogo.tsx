import { novaParticipacao } from '../../domain/jogo'
import type { Atleta, Jogo, Participacao } from '../../domain/types'
import { Avatar } from '../../ui/Avatar'
import { Campo, Entrada, Selecao } from '../../ui/ui'
import { Contador } from '../../ui/Contador'

export function PassoJogo({
  jogo,
  parts,
  atletas,
  mudarJogo,
  mudarParts,
}: {
  jogo: Jogo
  parts: Participacao[]
  atletas: Atleta[]
  mudarJogo: (m: Partial<Jogo>) => void
  mudarParts: (fn: (p: Participacao[]) => Participacao[]) => void
}) {
  const relacionadas = new Set(parts.map((p) => p.atletaId))

  function alternar(a: Atleta) {
    mudarParts((ps) =>
      relacionadas.has(a.id) ? ps.filter((p) => p.atletaId !== a.id) : [...ps, novaParticipacao(jogo.id, a.id)],
    )
  }

  const todas = atletas.length > 0 && atletas.every((a) => relacionadas.has(a.id))

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <Campo rotulo="Adversário">
          <Entrada
            value={jogo.adversario}
            onChange={(e) => mudarJogo({ adversario: e.target.value })}
            placeholder="Nome do time adversário"
            autoFocus={!jogo.adversario}
          />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Data">
            <Entrada type="date" value={jogo.data} onChange={(e) => e.target.value && mudarJogo({ data: e.target.value })} />
          </Campo>
          <Campo rotulo="Mando">
            <Selecao value={jogo.mando} onChange={(e) => mudarJogo({ mando: e.target.value as Jogo['mando'] })}>
              <option value="CASA">Em casa</option>
              <option value="FORA">Fora</option>
              <option value="NEUTRO">Campo neutro</option>
            </Selecao>
          </Campo>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Competição">
            <Entrada
              value={jogo.competicao ?? ''}
              onChange={(e) => mudarJogo({ competicao: e.target.value || undefined })}
              placeholder="Opcional"
            />
          </Campo>
          <Campo rotulo="Duração (min)">
            <Entrada
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              value={jogo.duracaoMin}
              onChange={(e) => mudarJogo({ duracaoMin: Math.max(1, Number(e.target.value) || 1) })}
            />
          </Campo>
        </div>
        <div className="flex items-center justify-around pt-1">
          <Contador rotulo="Gols a favor" valor={jogo.golsPro} aoMudar={(v) => mudarJogo({ golsPro: v })} />
          <span className="text-2xl font-light text-slate-300">×</span>
          <Contador rotulo="Gols contra" valor={jogo.golsContra} aoMudar={(v) => mudarJogo({ golsContra: v })} />
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-bold">
            Relacionadas <span className="font-normal text-slate-500">({relacionadas.size})</span>
          </h2>
          <button
            type="button"
            className="text-sm font-semibold text-time"
            onClick={() =>
              mudarParts((ps) =>
                todas
                  ? []
                  : [...ps, ...atletas.filter((a) => !relacionadas.has(a.id)).map((a) => novaParticipacao(jogo.id, a.id))],
              )
            }
          >
            {todas ? 'Desmarcar todas' : 'Marcar todas'}
          </button>
        </div>
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
          {atletas.map((a) => (
            <li key={a.id}>
              <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-time"
                  checked={relacionadas.has(a.id)}
                  onChange={() => alternar(a)}
                />
                <Avatar atleta={a} tamanho={36} />
                <span className="flex-1 font-medium">{a.apelido || a.nome}</span>
                {a.numero !== undefined && <span className="text-slate-400">{a.numero}</span>}
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
