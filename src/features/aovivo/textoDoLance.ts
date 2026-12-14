import type { Id, Lance } from '../../domain/types'

/** Texto de um lance para a linha do tempo. */
export function textoDoLance(l: Lance, nome: (id: Id | undefined) => string): string {
  switch (l.tipo) {
    case 'SUB':
      return `Sai ${nome(l.atletaId)}, entra ${nome(l.outraId)}`
    case 'ENTRADA':
      return `Entra ${nome(l.outraId)}`
    case 'SAIDA':
      return `Sai ${nome(l.atletaId)}`
    case 'GOL':
      if (!l.atletaId) return 'Gol (contra do adversário)'
      return `Gol de ${nome(l.atletaId)}${l.outraId ? `, assistência de ${nome(l.outraId)}` : ''}`
    case 'GOL_SOFRIDO':
      return 'Gol do adversário'
    case 'AMARELO':
      return l.antes.parts.find((p) => p.atletaId === l.atletaId)?.amarelos === 1
        ? `2º amarelo para ${nome(l.atletaId)}, expulsa`
        : `Amarelo para ${nome(l.atletaId)}`
    case 'VERMELHO':
      return `Vermelho para ${nome(l.atletaId)}`
  }
}
