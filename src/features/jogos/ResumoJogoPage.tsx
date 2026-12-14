import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { apagarJogo } from '../../db/jogos'
import { formatarNota, jogou, minutosJogados, noCampoDe, resultado } from '../../domain/jogo'
import { CampoLivre } from '../campo/CampoLivre'
import { LinhaDoTempo } from '../aovivo/LinhaDoTempo'
import { nomeCurto } from '../../domain/campo'
import { Botao, Cartao, Vazio } from '../../ui/ui'
import { COR_RESULTADO, dataCurta, MANDO } from './formato'

export default function ResumoJogoPage() {
  const { jogoId = '' } = useParams()
  const navegar = useNavigate()
  const dados = useLiveQuery(async () => {
    const jogo = await db.jogos.get(jogoId)
    if (!jogo) return null
    const [parts, atletas, config] = await Promise.all([
      db.participacoes.where('jogoId').equals(jogoId).toArray(),
      db.atletas.where('categoriaId').equals(jogo.categoriaId).toArray(),
      db.configuracao.get('app'),
    ])
    return { jogo, parts, atletas, cor: config?.corPrimaria }
  }, [jogoId])

  if (dados === undefined) return null
  if (dados === null) return <Vazio>Jogo não encontrado.</Vazio>
  const { jogo, parts, atletas, cor } = dados
  const porId = new Map(atletas.map((a) => [a.id, a]))
  const r = resultado(jogo)

  const linhas = parts
    .filter(jogou)
    .sort((a, b) => Number(b.titular) - Number(a.titular) || (porId.get(a.atletaId)?.numero ?? 999) - (porId.get(b.atletaId)?.numero ?? 999))
  const naoEntraram = parts.filter((p) => !jogou(p))
  const relacionadas = atletas.filter((a) => parts.some((p) => p.atletaId === a.id))

  async function apagar() {
    if (!confirm(`Apagar o jogo contra ${jogo.adversario || 'sem adversário'}? Isso não pode ser desfeito.`)) return
    await apagarJogo(jogo.id)
    navegar('/jogos', { replace: true })
  }

  const num = (n: number) => (n ? n : <span className="text-slate-300">0</span>)

  return (
    <div className="space-y-4">
      <Link to="/jogos" className="text-sm font-semibold text-time">
        ← Jogos
      </Link>

      <Cartao className="text-center">
        <p className="text-xs text-slate-500">
          {dataCurta(jogo.data)} · {MANDO[jogo.mando]}
          {jogo.competicao && ` · ${jogo.competicao}`}
        </p>
        <div className="mt-1 flex items-center justify-center gap-4">
          <span className="text-4xl font-black tabular-nums">{jogo.golsPro}</span>
          <span className={`rounded-lg px-2 py-0.5 text-sm font-bold ${COR_RESULTADO[r]}`}>{r}</span>
          <span className="text-4xl font-black tabular-nums">{jogo.golsContra}</span>
        </div>
        <p className="mt-1 font-semibold">{jogo.adversario || 'Sem adversário'}</p>
        {jogo.rascunho && <p className="mt-1 text-xs font-bold uppercase text-amber-700">Rascunho</p>}
      </Cartao>

      {noCampoDe(parts).length > 0 && (
        <CampoLivre relacionadas={relacionadas} noCampo={noCampoDe(parts)} cor={cor} somenteLeitura />
      )}

      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Atleta</th>
              <th className="px-1 py-2 font-medium" title="Minutos">Min</th>
              <th className="px-1 py-2 font-medium" title="Gols">G</th>
              <th className="px-1 py-2 font-medium" title="Assistências">A</th>
              <th className="px-1 py-2 font-medium" title="Desarmes">Des</th>
              <th className="px-1 py-2 font-medium" title="Defesas">Def</th>
              <th className="px-1 py-2 font-medium" title="Cartões">Cart</th>
              <th className="px-3 py-2 text-right font-medium">Nota</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-center tabular-nums">
            {linhas.map((p) => {
              const a = porId.get(p.atletaId)
              return (
                <tr key={p.id}>
                  <td className="max-w-32 truncate px-3 py-2 text-left">
                    <Link to={`/elenco/${p.atletaId}`} className="font-medium">
                      {a?.numero !== undefined && <span className="text-slate-400">{a.numero} </span>}
                      {a ? a.apelido || a.nome : '?'}
                    </Link>
                    {!p.titular && <span className="ml-1 text-xs text-slate-400">({p.entrouMin}')</span>}
                  </td>
                  <td className="px-1">{minutosJogados(p)}</td>
                  <td className="px-1">{num(p.gols)}</td>
                  <td className="px-1">{num(p.assistencias)}</td>
                  <td className="px-1">{num(p.desarmes)}</td>
                  <td className="px-1">{num(p.defesas)}</td>
                  <td className="px-1">
                    {p.amarelos > 0 && <span className="mr-0.5 inline-block h-3.5 w-2.5 rounded-sm bg-yellow-400 align-middle" />}
                    {p.amarelos > 1 && <span className="mr-0.5 inline-block h-3.5 w-2.5 rounded-sm bg-yellow-400 align-middle" />}
                    {p.vermelho && <span className="inline-block h-3.5 w-2.5 rounded-sm bg-red-600 align-middle" />}
                  </td>
                  <td className="px-3 text-right font-bold">{formatarNota(p.nota)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {linhas.length === 0 && <p className="p-4 text-center text-slate-500">Nenhuma atleta jogou.</p>}
      </div>

      {naoEntraram.length > 0 && (
        <p className="text-sm text-slate-500">
          Relacionadas que não entraram:{' '}
          {naoEntraram.map((p) => porId.get(p.atletaId)?.apelido || porId.get(p.atletaId)?.nome).join(', ')}
        </p>
      )}
      {jogo.aoVivo && jogo.aoVivo.lances.length > 0 && (
        <section>
          <h2 className="mb-2 font-bold">Linha do tempo</h2>
          <LinhaDoTempo
            aoVivo={jogo.aoVivo}
            duracaoMin={jogo.duracaoMin}
            nome={(id) => {
              const a = id ? porId.get(id) : undefined
              return a ? nomeCurto(a) : '?'
            }}
          />
        </section>
      )}
      {jogo.observacoes && <Cartao className="text-sm">{jogo.observacoes}</Cartao>}

      <div className="grid grid-cols-2 gap-3">
        <Botao variante="secundario" onClick={() => navegar(`/jogos/${jogo.id}/editar`)}>
          Editar
        </Botao>
        <Botao variante="perigo" onClick={() => void apagar()}>
          Apagar
        </Botao>
      </div>
    </div>
  )
}
