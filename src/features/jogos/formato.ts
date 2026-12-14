import type { Jogo } from '../../domain/types'

export function dataCurta(iso: string): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a.slice(2)}`
}

export const MANDO: Record<Jogo['mando'], string> = { CASA: 'Em casa', FORA: 'Fora', NEUTRO: 'Neutro' }

export const COR_RESULTADO = {
  V: 'bg-green-100 text-green-800',
  E: 'bg-slate-200 text-slate-700',
  D: 'bg-red-100 text-red-800',
}
