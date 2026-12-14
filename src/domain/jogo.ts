import type { NoCampo } from './campo'
import type { Atleta, Id, Jogo, Participacao } from './types'

export function novaParticipacao(jogoId: Id, atletaId: Id): Participacao {
  return {
    id: `${jogoId}:${atletaId}`,
    jogoId,
    atletaId,
    titular: false,
    entrouMin: null,
    saiuMin: null,
    gols: 0,
    assistencias: 0,
    desarmes: 0,
    defesas: 0,
    amarelos: 0,
    vermelho: false,
  }
}

export const jogou = (p: Pick<Participacao, 'entrouMin'>) => p.entrouMin !== null

export function minutosJogados(p: Pick<Participacao, 'entrouMin' | 'saiuMin' | 'periodos'>): number {
  if (p.periodos?.length) return p.periodos.reduce((s, x) => s + Math.max(0, (x.ate ?? x.de) - x.de), 0)
  if (p.entrouMin === null || p.saiuMin === null) return 0
  return Math.max(0, p.saiuMin - p.entrouMin)
}

/**
 * Leva para as participações o que está no campo: quem está em campo é titular desde o minuto 0;
 * quem saiu do campo volta a ser reserva que não entrou.
 */
export function aplicarCampo(parts: Participacao[], noCampo: NoCampo[], duracaoMin: number): Participacao[] {
  const lugar = new Map(noCampo.map((n) => [n.atletaId, n]))
  return parts.map((p) => {
    const n = lugar.get(p.atletaId)
    if (n && p.titular) return { ...p, x: n.x, y: n.y } // só mudou de lugar: mantém minutos e períodos
    if (n) {
      return {
        ...p,
        periodos: undefined,
        titular: true,
        entrouMin: 0,
        saiuMin: duracaoMin,
        x: n.x,
        y: n.y,
      }
    }
    if (p.titular) return { ...p, titular: false, entrouMin: null, saiuMin: null, x: undefined, y: undefined, periodos: undefined }
    return p
  })
}

export function noCampoDe(parts: Participacao[]): NoCampo[] {
  return parts
    .filter((p) => p.titular && p.x !== undefined && p.y !== undefined)
    .map((p) => ({ atletaId: p.atletaId, x: p.x!, y: p.y! }))
}

/** Reserva que entrou: começa no minuto informado e fica até o fim, a menos que já tenha saída. */
export function marcarEntrada(p: Participacao, entrouMin: number | null, duracaoMin: number): Participacao {
  if (entrouMin === null) return { ...p, entrouMin: null, saiuMin: null, periodos: undefined }
  return { ...p, entrouMin, saiuMin: p.saiuMin ?? duracaoMin, periodos: undefined }
}

/** Dois amarelos viram vermelho. */
export function ajustarCartoes(p: Participacao): Participacao {
  return p.amarelos >= 2 && !p.vermelho ? { ...p, vermelho: true } : p
}

/** Lê uma nota digitada ("7,3", "7.3", "8") e devolve de 0 a 10 com uma casa, ou undefined. */
export function lerNota(texto: string): number | undefined {
  const t = texto.trim().replace(',', '.')
  if (t === '') return undefined
  const n = Number(t)
  if (!Number.isFinite(n)) return undefined
  return Math.round(Math.min(10, Math.max(0, n)) * 10) / 10
}

export function formatarNota(n: number | undefined): string {
  return n === undefined ? '–' : n.toFixed(1).replace('.', ',')
}

export function resultado(j: Pick<Jogo, 'golsPro' | 'golsContra'>): 'V' | 'E' | 'D' {
  return j.golsPro > j.golsContra ? 'V' : j.golsPro < j.golsContra ? 'D' : 'E'
}

export interface Aviso {
  texto: string
  atletaId?: Id
}

export function validarLancamento(jogo: Jogo, parts: Participacao[], atletas: Pick<Atleta, 'id' | 'nome' | 'apelido'>[]): Aviso[] {
  const nome = (id: Id) => {
    const a = atletas.find((x) => x.id === id)
    return a ? a.apelido || a.nome : 'Atleta'
  }
  const avisos: Aviso[] = []
  if (!jogo.adversario.trim()) avisos.push({ texto: 'O adversário não foi preenchido.' })
  if (parts.length === 0) avisos.push({ texto: 'Nenhuma atleta foi relacionada.' })
  else if (!parts.some((p) => p.titular)) avisos.push({ texto: 'Nenhuma atleta foi colocada em campo.' })

  const gols = parts.reduce((s, p) => s + p.gols, 0)
  if (gols > jogo.golsPro) {
    avisos.push({ texto: `As atletas somam ${gols} gol(s), mas o placar tem ${jogo.golsPro} a favor.` })
  } else if (gols < jogo.golsPro) {
    avisos.push({ texto: `Faltam ${jogo.golsPro - gols} gol(s) para bater com o placar (pode ter sido gol contra do adversário).` })
  }
  const assist = parts.reduce((s, p) => s + p.assistencias, 0)
  if (assist > jogo.golsPro) avisos.push({ texto: `Há ${assist} assistências para ${jogo.golsPro} gol(s) a favor.` })

  for (const p of parts) {
    if (!jogou(p)) {
      if (p.gols || p.assistencias || p.desarmes || p.defesas || p.amarelos || p.vermelho) {
        avisos.push({ atletaId: p.atletaId, texto: `${nome(p.atletaId)} tem números lançados, mas está marcada como não tendo entrado.` })
      }
      continue
    }
    if (p.saiuMin !== null && p.entrouMin !== null && p.saiuMin < p.entrouMin) {
      avisos.push({ atletaId: p.atletaId, texto: `${nome(p.atletaId)} saiu antes de entrar.` })
    }
    // no jogo ao vivo os minutos incluem os acréscimos, então podem passar da duração
    if (!jogo.aoVivo && ((p.saiuMin ?? 0) > jogo.duracaoMin || (p.entrouMin ?? 0) > jogo.duracaoMin)) {
      avisos.push({ atletaId: p.atletaId, texto: `${nome(p.atletaId)} tem minuto maior que a duração do jogo (${jogo.duracaoMin}).` })
    }
    if (p.nota === undefined) avisos.push({ atletaId: p.atletaId, texto: `${nome(p.atletaId)} jogou e está sem nota.` })
  }
  return avisos
}
