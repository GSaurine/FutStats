import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCategoriaAtiva } from '../../app/useCategoriaAtiva'
import { estatisticasDoElenco, ordenarLinhas, resumoDoTime, type Coluna } from '../../domain/estatisticas'
import { formatarNota } from '../../domain/jogo'
import { exportarExcel } from '../../export/exportarExcel'
import { Botao, Cartao, Titulo, Vazio } from '../../ui/ui'
import { useDadosCategoria } from './useDadosCategoria'

const COLUNAS: { id: Coluna; curto: string; nome: string }[] = [
  { id: 'jogos', curto: 'J', nome: 'Jogos' },
  { id: 'minutos', curto: 'Min', nome: 'Minutos' },
  { id: 'gols', curto: 'G', nome: 'Gols' },
  { id: 'assistencias', curto: 'A', nome: 'Assistências' },
  { id: 'desarmes', curto: 'Des', nome: 'Desarmes' },
  { id: 'defesas', curto: 'Def', nome: 'Defesas' },
  { id: 'amarelos', curto: 'CA', nome: 'Cartões amarelos' },
  { id: 'vermelhos', curto: 'CV', nome: 'Cartões vermelhos' },
  { id: 'notaMedia', curto: 'Nota', nome: 'Nota média' },
]

export default function EstatisticasPage() {
  const categoria = useCategoriaAtiva()
  const dados = useDadosCategoria(categoria?.id)
  const [ordem, setOrdem] = useState<{ coluna: Coluna; crescente: boolean }>({ coluna: 'minutos', crescente: false })
  const [exportando, setExportando] = useState(false)
  const [erro, setErro] = useState('')

  if (!categoria || !dados) return null
  const time = resumoDoTime(dados.jogos)
  const linhas = ordenarLinhas(estatisticasDoElenco(dados.atletas, dados.jogos, dados.parts), ordem.coluna, ordem.crescente)

  function ordenarPor(coluna: Coluna) {
    setOrdem((o) => (o.coluna === coluna ? { coluna, crescente: !o.crescente } : { coluna, crescente: coluna === 'nome' }))
  }

  async function exportar() {
    setExportando(true)
    setErro('')
    try {
      await exportarExcel(categoria!)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErro('Não foi possível gerar a planilha.')
    } finally {
      setExportando(false)
    }
  }

  const seta = (c: Coluna) => (ordem.coluna === c ? (ordem.crescente ? ' ▲' : ' ▼') : '')

  return (
    <div className="space-y-4">
      <Titulo
        acao={
          <Botao variante="secundario" onClick={() => void exportar()} disabled={exportando || time.jogos === 0}>
            {exportando ? 'Gerando…' : 'Exportar Excel'}
          </Botao>
        }
      >
        Estatísticas
      </Titulo>
      {erro && <p className="text-sm text-red-700">{erro}</p>}

      {time.jogos === 0 ? (
        <Vazio>As estatísticas aparecem aqui depois do primeiro jogo concluído do {categoria.nome}.</Vazio>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              ['Jogos', time.jogos, 'text-slate-900'],
              ['Vitórias', time.vitorias, 'text-green-700'],
              ['Empates', time.empates, 'text-slate-600'],
              ['Derrotas', time.derrotas, 'text-red-700'],
            ].map(([rotulo, valor, cor]) => (
              <Cartao key={rotulo as string} className="!p-2">
                <p className={`text-2xl font-black ${cor}`}>{valor}</p>
                <p className="text-xs text-slate-500">{rotulo}</p>
              </Cartao>
            ))}
          </div>
          <p className="text-center text-sm text-slate-600">
            Gols: <strong>{time.golsPro}</strong> marcados · <strong>{time.golsContra}</strong> sofridos · saldo{' '}
            <strong>{time.golsPro - time.golsContra > 0 ? '+' : ''}{time.golsPro - time.golsContra}</strong>
          </p>

          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
            <table className="w-full text-sm tabular-nums">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="sticky left-0 bg-slate-50 px-3 py-2 text-left font-medium">
                    <button type="button" onClick={() => ordenarPor('nome')}>Atleta{seta('nome')}</button>
                  </th>
                  {COLUNAS.map((c) => (
                    <th key={c.id} className="px-1.5 py-2 font-medium whitespace-nowrap" title={c.nome}>
                      <button type="button" onClick={() => ordenarPor(c.id)} className={ordem.coluna === c.id ? 'font-bold text-time' : ''}>
                        {c.curto}
                        {seta(c.id)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-center">
                {linhas.map((l) => (
                  <tr key={l.atleta.id} className={l.atleta.ativa ? '' : 'text-slate-400'}>
                    <td className="sticky left-0 max-w-32 truncate bg-white px-3 py-2 text-left">
                      <Link to={`/elenco/${l.atleta.id}`} className="font-medium">
                        {l.atleta.numero !== undefined && <span className="text-slate-400">{l.atleta.numero} </span>}
                        {l.atleta.apelido || l.atleta.nome}
                      </Link>
                    </td>
                    <td className="px-1.5">{l.jogos}</td>
                    <td className="px-1.5">{l.minutos}</td>
                    <td className="px-1.5">{l.gols || <span className="text-slate-300">0</span>}</td>
                    <td className="px-1.5">{l.assistencias || <span className="text-slate-300">0</span>}</td>
                    <td className="px-1.5">{l.desarmes || <span className="text-slate-300">0</span>}</td>
                    <td className="px-1.5">{l.defesas || <span className="text-slate-300">0</span>}</td>
                    <td className="px-1.5">{l.amarelos || <span className="text-slate-300">0</span>}</td>
                    <td className="px-1.5">{l.vermelhos || <span className="text-slate-300">0</span>}</td>
                    <td className="px-1.5 font-bold">{formatarNota(l.notaMedia)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Toque no título de uma coluna para ordenar. J = jogos em que entrou, CA/CV = cartões amarelos/vermelhos.
            Rascunhos não entram nas contas.
          </p>
        </>
      )}
    </div>
  )
}
