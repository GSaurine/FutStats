import { jogou, minutosJogados, resultado } from './jogo'
import type { Atleta, Id, Jogo, Participacao } from './types'

export interface Totais {
  relacionada: number
  jogos: number
  titular: number
  minutos: number
  gols: number
  assistencias: number
  desarmes: number
  defesas: number
  amarelos: number
  vermelhos: number
  /** média simples das notas dos jogos em que jogou */
  notaMedia?: number
  /** média das notas pesada pelos minutos jogados */
  notaPonderada?: number
  /** só calculado com 90 minutos ou mais jogados */
  golsPor90?: number
}

export interface LinhaAtleta extends Totais {
  atleta: Atleta
}

const umaCasa = (n: number) => Math.round(n * 10) / 10

export function totais(parts: Participacao[]): Totais {
  const jogadas = parts.filter(jogou)
  const soma = (f: (p: Participacao) => number) => jogadas.reduce((s, p) => s + f(p), 0)
  const minutos = soma(minutosJogados)
  const gols = soma((p) => p.gols)
  const comNota = jogadas.filter((p) => p.nota !== undefined)
  const pesoNotas = comNota.reduce((s, p) => s + minutosJogados(p), 0)
  return {
    relacionada: parts.length,
    jogos: jogadas.length,
    titular: parts.filter((p) => p.titular).length,
    minutos,
    gols,
    assistencias: soma((p) => p.assistencias),
    desarmes: soma((p) => p.desarmes),
    defesas: soma((p) => p.defesas),
    amarelos: soma((p) => p.amarelos),
    vermelhos: soma((p) => (p.vermelho ? 1 : 0)),
    notaMedia: comNota.length ? umaCasa(comNota.reduce((s, p) => s + p.nota!, 0) / comNota.length) : undefined,
    notaPonderada:
      comNota.length && pesoNotas > 0
        ? umaCasa(comNota.reduce((s, p) => s + p.nota! * minutosJogados(p), 0) / pesoNotas)
        : undefined,
    golsPor90: minutos >= 90 ? Math.round((gols / minutos) * 90 * 100) / 100 : undefined,
  }
}

/** Só jogos concluídos entram nas estatísticas; rascunhos ficam de fora. */
export function jogosValidos(jogos: Jogo[]): Jogo[] {
  return jogos.filter((j) => !j.rascunho)
}

/** Uma linha por atleta: todas as ativas, mais as inativas que tenham algum jogo. */
export function estatisticasDoElenco(atletas: Atleta[], jogos: Jogo[], parts: Participacao[]): LinhaAtleta[] {
  const validos = new Set(jogosValidos(jogos).map((j) => j.id))
  const porAtleta = new Map<Id, Participacao[]>()
  for (const p of parts) {
    if (!validos.has(p.jogoId)) continue
    porAtleta.set(p.atletaId, [...(porAtleta.get(p.atletaId) ?? []), p])
  }
  return atletas
    .filter((a) => a.ativa || porAtleta.has(a.id))
    .map((atleta) => ({ atleta, ...totais(porAtleta.get(atleta.id) ?? []) }))
}

export interface JogoDaAtleta {
  jogo: Jogo
  p: Participacao
}

/** Jogos concluídos em que a atleta foi relacionada, do mais antigo para o mais recente. */
export function historicoDaAtleta(atletaId: Id, jogos: Jogo[], parts: Participacao[]): JogoDaAtleta[] {
  const porJogo = new Map(jogosValidos(jogos).map((j) => [j.id, j]))
  return parts
    .filter((p) => p.atletaId === atletaId && porJogo.has(p.jogoId))
    .map((p) => ({ jogo: porJogo.get(p.jogoId)!, p }))
    .sort((a, b) => a.jogo.data.localeCompare(b.jogo.data))
}

export function resumoDoTime(jogos: Jogo[]) {
  const validos = jogosValidos(jogos)
  const r = validos.map(resultado)
  return {
    jogos: validos.length,
    vitorias: r.filter((x) => x === 'V').length,
    empates: r.filter((x) => x === 'E').length,
    derrotas: r.filter((x) => x === 'D').length,
    golsPro: validos.reduce((s, j) => s + j.golsPro, 0),
    golsContra: validos.reduce((s, j) => s + j.golsContra, 0),
  }
}

export type Coluna = keyof Omit<Totais, 'relacionada' | 'titular' | 'notaPonderada'> | 'nome'

export function ordenarLinhas(linhas: LinhaAtleta[], coluna: Coluna, crescente: boolean): LinhaAtleta[] {
  const valor = (l: LinhaAtleta): number | string =>
    coluna === 'nome' ? (l.atleta.apelido || l.atleta.nome).toLocaleLowerCase('pt-BR') : (l[coluna] ?? -1)
  return [...linhas].sort((a, b) => {
    const va = valor(a)
    const vb = valor(b)
    const c = typeof va === 'string' ? va.localeCompare(vb as string, 'pt-BR') : va - (vb as number)
    return (crescente ? c : -c) || a.atleta.nome.localeCompare(b.atleta.nome, 'pt-BR')
  })
}
