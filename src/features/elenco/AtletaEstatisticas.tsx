import { Link } from 'react-router-dom'
import { historicoDaAtleta, totais } from '../../domain/estatisticas'
import { formatarNota, jogou, minutosJogados, resultado } from '../../domain/jogo'
import type { Atleta } from '../../domain/types'
import { Cartao, Vazio } from '../../ui/ui'
import { useDadosCategoria } from '../estatisticas/useDadosCategoria'
import { COR_RESULTADO, dataCurta } from '../jogos/formato'

export function AtletaEstatisticas({ atleta }: { atleta: Atleta }) {
  const dados = useDadosCategoria(atleta.categoriaId)
  if (!dados) return null
  const historico = historicoDaAtleta(atleta.id, dados.jogos, dados.parts)
  if (historico.length === 0) return <Vazio>Ainda sem jogos concluídos para esta atleta.</Vazio>
  const t = totais(historico.map((h) => h.p))

  const numeros: [string, string | number][] = [
    ['Jogos', `${t.jogos}/${t.relacionada}`],
    ['Minutos', t.minutos],
    ['Nota média', formatarNota(t.notaMedia)],
    ['Gols', t.gols],
    ['Assistências', t.assistencias],
    ['Titular', t.titular],
    ['Desarmes', t.desarmes],
    ['Defesas', t.defesas],
    ['Cartões', `${t.amarelos}A ${t.vermelhos}V`],
  ]
  const comNota = historico.filter((h) => jogou(h.p) && h.p.nota !== undefined)

  return (
    <div className="space-y-4">
      <Cartao>
        <dl className="grid grid-cols-3 gap-y-3 text-center">
          {numeros.map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dd className="text-xl font-black tabular-nums">{valor}</dd>
              <dt className="text-xs text-slate-500">{rotulo}</dt>
            </div>
          ))}
        </dl>
        {t.golsPor90 !== undefined && (
          <p className="mt-3 text-center text-xs text-slate-500">
            {t.golsPor90.toFixed(2).replace('.', ',')} gols a cada 90 minutos · nota ponderada pelos minutos{' '}
            {formatarNota(t.notaPonderada)}
          </p>
        )}
      </Cartao>

      {comNota.length >= 2 && <GraficoNotas notas={comNota.map((h) => ({ data: h.jogo.data, nota: h.p.nota! }))} />}

      <div>
        <h2 className="mb-2 font-bold">Jogos</h2>
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
          {[...historico].reverse().map(({ jogo, p }) => {
            const r = resultado(jogo)
            const detalhes = [
              p.gols && `${p.gols} gol${p.gols > 1 ? 's' : ''}`,
              p.assistencias && `${p.assistencias} assist.`,
              p.desarmes && `${p.desarmes} des.`,
              p.defesas && `${p.defesas} def.`,
            ].filter(Boolean)
            return (
              <li key={jogo.id}>
                <Link to={`/jogos/${jogo.id}`} className="flex items-center gap-3 px-4 py-2.5">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold ${COR_RESULTADO[r]}`}>{r}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {jogo.adversario} <span className="font-normal text-slate-400">{jogo.golsPro}×{jogo.golsContra}</span>
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {dataCurta(jogo.data)} ·{' '}
                      {jogou(p) ? `${minutosJogados(p)} min${p.titular ? '' : ' (entrou)'}` : 'não entrou'}
                      {detalhes.length > 0 && ` · ${detalhes.join(', ')}`}
                    </p>
                  </div>
                  <span className="font-bold tabular-nums">{jogou(p) ? formatarNota(p.nota) : ''}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/** Barras com a nota de cada jogo, do mais antigo para o mais recente. */
function GraficoNotas({ notas }: { notas: { data: string; nota: number }[] }) {
  const ultimas = notas.slice(-12)
  const W = 320
  const H = 120
  const base = 100
  const largura = W / ultimas.length
  const media = ultimas.reduce((s, n) => s + n.nota, 0) / ultimas.length
  return (
    <Cartao>
      <p className="mb-2 text-sm font-semibold">Nota por jogo {notas.length > 12 && <span className="font-normal text-slate-400">(últimos 12)</span>}</p>
      <svg viewBox={`0 0 ${W} ${H + 14}`} className="w-full" role="img" aria-label="Nota por jogo">
        <line x1="0" x2={W} y1={base - media * 9} y2={base - media * 9} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
        {ultimas.map((n, i) => {
          const h = n.nota * 9
          const x = i * largura + largura * 0.2
          return (
            <g key={i}>
              <rect x={x} y={base - h} width={largura * 0.6} height={h} rx="2" className="fill-time" opacity={0.85} />
              <text x={x + largura * 0.3} y={base - h - 3} textAnchor="middle" fontSize="9" fontWeight="600" fill="#334155">
                {formatarNota(n.nota)}
              </text>
              <text x={x + largura * 0.3} y={base + 12} textAnchor="middle" fontSize="8" fill="#64748b">
                {n.data.slice(8, 10)}/{n.data.slice(5, 7)}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="text-xs text-slate-500">Linha tracejada: média de {formatarNota(Math.round(media * 10) / 10)}.</p>
    </Cartao>
  )
}
