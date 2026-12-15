import type { AoVivo, Id, Jogo, Lance, Participacao, TipoLance } from './types'

const MIN = 60_000

export function novoAoVivo(parts: Participacao[]): AoVivo {
  const posicoes: AoVivo['posicoes'] = {}
  for (const p of parts) if (p.titular && p.x !== undefined && p.y !== undefined) posicoes[p.atletaId] = { x: p.x, y: p.y }
  return { tempos: [], posicoes, lances: [], corrido: true }
}

export type Situacao = 'antes' | 'rodando' | 'intervalo' | 'encerrado'

export function situacao(av: AoVivo): Situacao {
  if (av.encerrado) return 'encerrado'
  const ultimo = av.tempos.at(-1)
  if (!ultimo) return 'antes'
  return ultimo.fim === undefined ? 'rodando' : 'intervalo'
}

/** Minutos de bola rolando desde o início do jogo (soma dos tempos), com fração. */
export function minutosDeBola(av: AoVivo, agora: number): number {
  return av.tempos.reduce((s, t) => s + ((t.fim ?? agora) - t.inicio) / MIN, 0)
}

/** Minuto inteiro usado para gravar entradas, saídas e lances. */
export function minutoRegistro(av: AoVivo, agora: number): number {
  return Math.round(minutosDeBola(av, agora))
}

/**
 * O que o relógio mostra: cada tempo começa na sua parte da duração (0 e 35 num jogo de 70)
 * e o que passar da duração do tempo aparece como acréscimo.
 */
const formatar = (min: number) => {
  const seg = Math.floor(min * 60)
  return `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`
}

export function relogio(av: AoVivo, duracaoMin: number, agora: number) {
  const n = Math.max(1, av.tempos.length)
  const atual = av.tempos.at(-1)
  const porTempo = av.corrido ? duracaoMin : duracaoMin / 2
  const decorrido = atual ? ((atual.fim ?? agora) - atual.inicio) / MIN : 0
  const base = (n - 1) * porTempo
  const normal = Math.min(decorrido, porTempo)
  const acrescimo = Math.max(0, decorrido - porTempo)
  const anunciado = atual?.acrescimo
  return {
    tempo: n,
    texto: formatar(base + normal),
    acrescimo: acrescimo >= 1 / 60 ? `+${formatar(acrescimo)}` : null,
    /** acréscimo anunciado pelo treinador (minutos), se houver */
    anunciado: anunciado && anunciado > 0 ? anunciado : null,
    /** passou do acréscimo anunciado: hora de apitar */
    passouDoAcrescimo: !!anunciado && acrescimo >= anunciado,
    /** tempo decorrido neste tempo, desde o apito */
    decorrido: formatar(decorrido),
    /** bola rolando no jogo todo */
    total: formatar(minutosDeBola(av, agora)),
  }
}

/** Guarda o acréscimo anunciado no tempo atual (0 apaga). */
export function definirAcrescimo(jogo: Jogo, minutos: number): Jogo {
  const av = jogo.aoVivo!
  const ultimo = av.tempos.length - 1
  if (ultimo < 0) return jogo
  return {
    ...jogo,
    aoVivo: { ...av, tempos: av.tempos.map((t, i) => (i === ultimo ? { ...t, acrescimo: minutos > 0 ? minutos : undefined } : t)) },
  }
}

export function iniciarTempo(jogo: Jogo, parts: Participacao[], agora: number): { jogo: Jogo; parts: Participacao[] } {
  const av = jogo.aoVivo ?? novoAoVivo(parts)
  const primeiro = av.tempos.length === 0
  return {
    jogo: { ...jogo, aoVivo: { ...av, tempos: [...av.tempos, { inicio: agora }] } },
    // no apito inicial, quem está no campo começa a contar minutos
    parts: primeiro
      ? parts.map((p) =>
          av.posicoes[p.atletaId] ? { ...p, titular: true, entrouMin: 0, saiuMin: null, periodos: [{ de: 0, ate: null }] } : p,
        )
      : parts,
  }
}

export function encerrarTempo(jogo: Jogo, agora: number): Jogo {
  const av = jogo.aoVivo!
  return { ...jogo, aoVivo: { ...av, tempos: av.tempos.map((t, i) => (i === av.tempos.length - 1 ? { ...t, fim: t.fim ?? agora } : t)) } }
}

export const emCampo = (p: Participacao) => p.periodos?.at(-1)?.ate === null

function sair(p: Participacao, minuto: number): Participacao {
  const periodos = (p.periodos ?? []).map((x, i, arr) => (i === arr.length - 1 && x.ate === null ? { ...x, ate: minuto } : x))
  return { ...p, periodos, saiuMin: minuto }
}

function entrar(p: Participacao, minuto: number): Participacao {
  return {
    ...p,
    periodos: [...(p.periodos ?? []), { de: minuto, ate: null }],
    entrouMin: p.entrouMin ?? minuto,
    saiuMin: null,
  }
}

/** Fecha o jogo: quem está em campo sai no minuto final. */
export function encerrarJogo(jogo: Jogo, parts: Participacao[], agora: number): { jogo: Jogo; parts: Participacao[] } {
  const fechado = encerrarTempo(jogo, agora)
  const fim = minutoRegistro(fechado.aoVivo!, agora)
  return {
    jogo: { ...fechado, aoVivo: { ...fechado.aoVivo!, encerrado: true } },
    parts: parts.map((p) => (emCampo(p) ? sair(p, fim) : p)),
  }
}

export interface Pedido {
  tipo: TipoLance
  atletaId?: Id
  outraId?: Id
  /** ENTRADA: onde a atleta entra no campo */
  ponto?: { x: number; y: number }
}

/**
 * Registra um lance no minuto atual e devolve o jogo e as participações atualizados.
 * - SUB: atletaId sai, outraId entra no lugar dela no campo
 * - ENTRADA: outraId entra sem ninguém sair (no lugar de quem saiu antes), no `ponto`
 * - SAIDA: atletaId sai sem substituta (lesão, por exemplo)
 * - GOL: gol a favor; atletaId marcou (opcional, sem ela é gol contra do adversário), outraId deu a assistência
 * - GOL_SOFRIDO: gol do adversário
 * - AMARELO / VERMELHO: cartão para atletaId; o vermelho (ou o segundo amarelo) tira a atleta do campo
 */
export function registrarLance(
  jogo: Jogo,
  parts: Participacao[],
  pedido: Pedido,
  agora: number,
  id: string = crypto.randomUUID(),
): { jogo: Jogo; parts: Participacao[] } {
  const av = jogo.aoVivo!
  const minuto = minutoRegistro(av, agora)
  const ids = [pedido.atletaId, pedido.outraId].filter((x): x is Id => !!x)
  const lance: Lance = {
    id,
    tipo: pedido.tipo,
    minuto,
    tempo: Math.max(1, av.tempos.length),
    atletaId: pedido.atletaId,
    outraId: pedido.outraId,
    antes: {
      parts: parts.filter((p) => ids.includes(p.atletaId)),
      golsPro: jogo.golsPro,
      golsContra: jogo.golsContra,
      posicoes: av.posicoes,
    },
  }
  let posicoes = av.posicoes
  let golsPro = jogo.golsPro
  let golsContra = jogo.golsContra
  const muda = (id: Id | undefined, fn: (p: Participacao) => Participacao) => {
    if (id) parts = parts.map((p) => (p.atletaId === id ? fn(p) : p))
  }
  const tirarDoCampo = (id: Id) => {
    const { [id]: _, ...resto } = posicoes
    void _
    posicoes = resto
  }

  switch (pedido.tipo) {
    case 'SUB': {
      const lugar = posicoes[pedido.atletaId!]
      muda(pedido.atletaId, (p) => sair(p, minuto))
      muda(pedido.outraId, (p) => entrar(p, minuto))
      tirarDoCampo(pedido.atletaId!)
      if (lugar) posicoes = { ...posicoes, [pedido.outraId!]: lugar }
      break
    }
    case 'ENTRADA':
      muda(pedido.outraId, (p) => entrar(p, minuto))
      posicoes = { ...posicoes, [pedido.outraId!]: pedido.ponto ?? { x: 50, y: 50 } }
      break
    case 'SAIDA':
      muda(pedido.atletaId, (p) => sair(p, minuto))
      tirarDoCampo(pedido.atletaId!)
      break
    case 'GOL':
      golsPro++
      muda(pedido.atletaId, (p) => ({ ...p, gols: p.gols + 1 }))
      muda(pedido.outraId, (p) => ({ ...p, assistencias: p.assistencias + 1 }))
      break
    case 'GOL_SOFRIDO':
      golsContra++
      break
    case 'AMARELO':
      muda(pedido.atletaId, (p) => {
        const amarelos = Math.min(2, p.amarelos + 1) as 0 | 1 | 2
        return amarelos === 2 ? sair({ ...p, amarelos, vermelho: true }, minuto) : { ...p, amarelos }
      })
      if (parts.find((p) => p.atletaId === pedido.atletaId)?.vermelho) tirarDoCampo(pedido.atletaId!)
      break
    case 'VERMELHO':
      muda(pedido.atletaId, (p) => sair({ ...p, vermelho: true }, minuto))
      tirarDoCampo(pedido.atletaId!)
      break
  }
  return {
    jogo: { ...jogo, golsPro, golsContra, aoVivo: { ...av, posicoes, lances: [...av.lances, lance] } },
    parts,
  }
}

/** Campos que os lances mudam; desfazer volta só estes (desarmes, defesas e nota ficam). */
const CAMPOS_DO_LANCE = ['periodos', 'entrouMin', 'saiuMin', 'gols', 'assistencias', 'amarelos', 'vermelho'] as const

/** Desfaz o último lance, devolvendo placar, posições e as atletas envolvidas ao estado anterior. */
export function desfazerUltimo(jogo: Jogo, parts: Participacao[]): { jogo: Jogo; parts: Participacao[] } {
  const av = jogo.aoVivo
  const ultimo = av?.lances.at(-1)
  if (!av || !ultimo) return { jogo, parts }
  const antigas = new Map(ultimo.antes.parts.map((p) => [p.atletaId, p]))
  return {
    jogo: {
      ...jogo,
      golsPro: ultimo.antes.golsPro,
      golsContra: ultimo.antes.golsContra,
      aoVivo: { ...av, posicoes: ultimo.antes.posicoes, lances: av.lances.slice(0, -1) },
    },
    parts: parts.map((p) => {
      const a = antigas.get(p.atletaId)
      if (!a) return p
      const volta: Participacao = { ...p }
      for (const c of CAMPOS_DO_LANCE) (volta as unknown as Record<string, unknown>)[c] = a[c]
      return volta
    }),
  }
}

/** Minutos em campo até `minutoAgora`, somando todas as entradas e saídas. */
export function minutosAteAgora(p: Participacao, minutoAgora: number): number {
  return (p.periodos ?? []).reduce((s, x) => s + Math.max(0, (x.ate ?? minutoAgora) - x.de), 0)
}

/** Mover uma atleta dentro do campo durante o jogo (não é lance, não vai para a linha do tempo). */
export function moverNoCampo(jogo: Jogo, atletaId: Id, x: number, y: number): Jogo {
  const av = jogo.aoVivo!
  return { ...jogo, aoVivo: { ...av, posicoes: { ...av.posicoes, [atletaId]: { x, y } } } }
}

/** Atleta em campo mais perto de um ponto (para soltar quem entra em cima de quem sai). */
export function maisPerto(posicoes: AoVivo['posicoes'], x: number, y: number, raio = 14): Id | undefined {
  let melhor: Id | undefined
  let dist = raio
  for (const [id, p] of Object.entries(posicoes)) {
    // o campo é mais alto que largo: corrige a escala do y para medir em "metros"
    const d = Math.hypot(p.x - x, ((p.y - y) * 105) / 68)
    if (d < dist) {
      dist = d
      melhor = id
    }
  }
  return melhor
}

/** Minuto de um lance como o relógio mostrava: "12'", "35+2'" ou "40'" no 2º tempo. */
export function minutoNoRelogio(av: AoVivo, lance: Pick<Lance, 'minuto' | 'tempo'>, duracaoMin: number): string {
  const porTempo = av.corrido ? duracaoMin : duracaoMin / 2
  const antes = av.tempos.slice(0, lance.tempo - 1).reduce((s, t) => s + ((t.fim ?? t.inicio) - t.inicio) / MIN, 0)
  const dentro = Math.max(0, lance.minuto - Math.round(antes))
  const base = Math.round((lance.tempo - 1) * porTempo)
  if (dentro > porTempo) return `${Math.round(base + porTempo)}+${Math.round(dentro - porTempo)}'`
  return `${base + dentro}'`
}
