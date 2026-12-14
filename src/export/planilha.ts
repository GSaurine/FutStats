import type { Cell } from 'write-excel-file/browser'
import { estatisticasDoElenco, jogosValidos } from '../domain/estatisticas'
import { jogou, minutosJogados, resultado } from '../domain/jogo'
import { POSICOES, type Atleta, type Categoria, type Jogo, type Participacao } from '../domain/types'

type Celula = Cell

export interface Aba {
  sheet: string
  data: Celula[][]
  columns: { width: number }[]
  stickyRowsCount: number
}

const cab = (...nomes: string[]): Celula[] => nomes.map((n) => ({ value: n, fontWeight: 'bold' }))
const ou = <T,>(v: T | undefined | null): T | null => (v === undefined ? null : v)
const data = (iso: string): Celula => ({ value: new Date(iso + 'T12:00:00'), format: 'dd/mm/yyyy' })
const MANDO = { CASA: 'Casa', FORA: 'Fora', NEUTRO: 'Neutro' }

/** Monta as 3 abas da planilha: Resumo (por atleta), Jogos e Participações (atleta em cada jogo). */
export function montarPlanilha(atletas: Atleta[], jogos: Jogo[], parts: Participacao[]): Aba[] {
  const validos = jogosValidos(jogos).sort((a, b) => a.data.localeCompare(b.data))
  const porId = new Map(atletas.map((a) => [a.id, a]))
  const nome = (a?: Atleta) => (a ? a.apelido || a.nome : '?')

  const linhas = estatisticasDoElenco(atletas, jogos, parts).sort(
    (a, b) => (a.atleta.numero ?? 999) - (b.atleta.numero ?? 999) || a.atleta.nome.localeCompare(b.atleta.nome),
  )
  const resumo: Aba = {
    sheet: 'Resumo',
    stickyRowsCount: 1,
    columns: [8, 24, 14, 9, 9, 9, 9, 7, 13, 10, 9, 10, 11, 11, 13].map((width) => ({ width })),
    data: [
      cab('Número', 'Nome', 'Posição', 'Jogos', 'Titular', 'Minutos', 'Gols', 'Assist.', 'Gols por 90', 'Desarmes', 'Defesas', 'Amarelos', 'Vermelhos', 'Nota média', 'Nota pond.'),
      ...linhas.map((l) => [
        ou(l.atleta.numero),
        l.atleta.nome + (l.atleta.apelido ? ` (${l.atleta.apelido})` : ''),
        l.atleta.posicaoPreferida ? POSICOES[l.atleta.posicaoPreferida] : null,
        l.jogos,
        l.titular,
        l.minutos,
        l.gols,
        l.assistencias,
        ou(l.golsPor90),
        l.desarmes,
        l.defesas,
        l.amarelos,
        l.vermelhos,
        ou(l.notaMedia),
        ou(l.notaPonderada),
      ]),
    ],
  }

  const abaJogos: Aba = {
    sheet: 'Jogos',
    stickyRowsCount: 1,
    columns: [12, 24, 18, 9, 10, 12, 10, 30].map((width) => ({ width })),
    data: [
      cab('Data', 'Adversário', 'Competição', 'Mando', 'Gols pró', 'Gols contra', 'Resultado', 'Observações'),
      ...validos.map((j) => [data(j.data), j.adversario, ou(j.competicao), MANDO[j.mando], j.golsPro, j.golsContra, resultado(j), ou(j.observacoes)]),
    ],
  }

  const porJogo = new Map(validos.map((j) => [j.id, j]))
  const participacoes = parts
    .filter((p) => porJogo.has(p.jogoId))
    .sort(
      (a, b) =>
        porJogo.get(a.jogoId)!.data.localeCompare(porJogo.get(b.jogoId)!.data) ||
        Number(b.titular) - Number(a.titular) ||
        (porId.get(a.atletaId)?.numero ?? 999) - (porId.get(b.atletaId)?.numero ?? 999),
    )
  const abaPart: Aba = {
    sheet: 'Participações',
    stickyRowsCount: 1,
    columns: [12, 22, 8, 22, 9, 8, 8, 9, 7, 8, 10, 9, 10, 11, 7].map((width) => ({ width })),
    data: [
      cab('Data', 'Adversário', 'Número', 'Atleta', 'Titular', 'Entrou', 'Saiu', 'Minutos', 'Gols', 'Assist.', 'Desarmes', 'Defesas', 'Amarelos', 'Vermelho', 'Nota'),
      ...participacoes.map((p) => {
        const j = porJogo.get(p.jogoId)!
        const a = porId.get(p.atletaId)
        return [
          data(j.data),
          j.adversario,
          ou(a?.numero),
          nome(a),
          p.titular ? 'Sim' : 'Não',
          p.entrouMin,
          p.saiuMin,
          jogou(p) ? minutosJogados(p) : 0,
          p.gols,
          p.assistencias,
          p.desarmes,
          p.defesas,
          p.amarelos,
          p.vermelho ? 'Sim' : 'Não',
          ou(p.nota),
        ]
      }),
    ],
  }
  return [resumo, abaJogos, abaPart]
}

export function nomeArquivoPlanilha(categoria: Pick<Categoria, 'nome'>, agora = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const limpo = categoria.nome.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '_')
  return `FutStats_${limpo}_${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}.xlsx`
}
