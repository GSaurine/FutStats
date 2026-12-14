import type { Atleta, Id, Participacao, Posicao } from './types'

/** Posição no campo em porcentagem: x da esquerda (0) para a direita (100), y do ataque (0) para o próprio gol (100). */
export interface Ponto {
  x: number
  y: number
}

export interface NoCampo extends Ponto {
  atletaId: Id
}

const limitar = (v: number) => Math.min(100, Math.max(0, Math.round(v * 10) / 10))

export function limitarPonto(p: Ponto): Ponto {
  return { x: limitar(p.x), y: limitar(p.y) }
}

/** Altura padrão de cada setor, com o time atacando para cima. */
const LINHA: Record<Posicao | 'SEM', number> = { GOL: 92, DEF: 74, MEI: 50, ATA: 26, SEM: 50 }

/**
 * Lugar sugerido para uma atleta tocada no banco: na linha da posição preferida dela,
 * espalhada entre as colegas que já estão naquela linha.
 */
export function pontoSugerido(posicao: Posicao | undefined, noCampo: NoCampo[], posicaoDe: (id: Id) => Posicao | undefined): Ponto {
  const setor = posicao ?? 'SEM'
  const y = LINHA[setor]
  if (setor === 'GOL') return { x: 50, y }
  const naLinha = noCampo.filter((n) => (posicaoDe(n.atletaId) ?? 'SEM') === setor).length
  // 50, 30, 70, 15, 85, 40, 60...
  const xs = [50, 30, 70, 15, 85, 40, 60, 22, 78]
  return { x: xs[naLinha % xs.length], y }
}

/**
 * Disposição inicial de um jogo novo: as relacionadas que foram titulares no último jogo
 * voltam para o mesmo lugar; as outras começam no banco.
 */
export function disposicaoInicial(relacionadas: Id[], ultimoJogo: Pick<Participacao, 'atletaId' | 'titular' | 'x' | 'y'>[]): NoCampo[] {
  const lugar = new Map(
    ultimoJogo
      .filter((p) => p.titular && p.x !== undefined && p.y !== undefined)
      .map((p) => [p.atletaId, { x: p.x!, y: p.y! }]),
  )
  return relacionadas.filter((id) => lugar.has(id)).map((id) => ({ atletaId: id, ...lugar.get(id)! }))
}

export function nomeCurto(a: Pick<Atleta, 'nome' | 'apelido'>): string {
  if (a.apelido) return a.apelido
  const partes = a.nome.trim().split(/\s+/)
  return partes.length > 1 ? partes[0] : a.nome
}
