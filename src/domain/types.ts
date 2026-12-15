export type Id = string

export type Posicao = 'GOL' | 'DEF' | 'MEI' | 'ATA'
export type PeDominante = 'D' | 'E' | 'AMBOS'

export const POSICOES: Record<Posicao, string> = {
  GOL: 'Gol',
  DEF: 'Defesa',
  MEI: 'Meio-campo',
  ATA: 'Ataque',
}

export const PES: Record<PeDominante, string> = {
  D: 'Direito',
  E: 'Esquerdo',
  AMBOS: 'Ambos',
}

export interface Categoria {
  id: Id
  nome: string // "Sub-17"
  temporada: string // "2027"
  duracaoPadraoMin: number
  cor?: string
  criadoEm: number
}

export interface Atleta {
  id: Id
  categoriaId: Id
  nome: string
  apelido?: string
  numero?: number
  posicaoPreferida?: Posicao
  peDominante?: PeDominante
  nascimento?: string // "2009-04-17"
  foto?: Blob // reduzida para ~200 px antes de salvar
  ativa: boolean
}

export interface Jogo {
  id: Id
  categoriaId: Id
  data: string // "2027-03-08"
  adversario: string
  competicao?: string
  mando: 'CASA' | 'FORA' | 'NEUTRO'
  local?: string
  duracaoMin: number
  golsPro: number
  golsContra: number
  observacoes?: string
  rascunho?: boolean // true enquanto o lançamento não foi concluído
  aoVivo?: AoVivo // preenchido quando o jogo foi registrado com o cronômetro
}

/** Um tempo do jogo marcado pelo cronômetro: horários reais (ms) de início e fim. */
export interface TempoDeJogo {
  inicio: number
  fim?: number
  /** acréscimo anunciado pelo árbitro, em minutos */
  acrescimo?: number
}

export type TipoLance = 'SUB' | 'ENTRADA' | 'SAIDA' | 'GOL' | 'GOL_SOFRIDO' | 'AMARELO' | 'VERMELHO'

export interface Lance {
  id: string
  tipo: TipoLance
  minuto: number // minuto de bola rolando (soma dos tempos)
  tempo: number // 1 ou 2
  atletaId?: Id // quem marcou, recebeu cartão ou saiu
  outraId?: Id // quem deu a assistência ou quem entrou
  /** estado anterior das participações afetadas e do placar, para desfazer */
  antes: { parts: Participacao[]; golsPro: number; golsContra: number; posicoes: Record<Id, { x: number; y: number }> }
}

export interface AoVivo {
  tempos: TempoDeJogo[]
  /** onde cada atleta em campo está agora */
  posicoes: Record<Id, { x: number; y: number }>
  lances: Lance[]
  encerrado?: boolean
  /** relógio corrido: um tempo só, sem intervalo */
  corrido?: boolean
}

export interface PeriodoEmCampo {
  de: number
  ate: number | null // null = ainda em campo
}

export interface Participacao {
  id: Id
  jogoId: Id
  atletaId: Id
  titular: boolean
  entrouMin: number | null // null = relacionada que não entrou
  saiuMin: number | null
  x?: number // 0 a 100, posição no campo
  y?: number
  gols: number
  assistencias: number
  desarmes: number
  defesas: number
  amarelos: 0 | 1 | 2
  vermelho: boolean
  nota?: number // 0.0 a 10.0, uma casa decimal
  /** só no jogo ao vivo: cada entrada e saída, para quem sai e volta */
  periodos?: PeriodoEmCampo[]
}

export interface Configuracao {
  id: 'app'
  nomeTime?: string
  escudo?: Blob
  corPrimaria?: string
  categoriaAtivaId?: Id
  ultimoBackupEm?: number
}

export const novoId = (): Id => crypto.randomUUID()
