import type { Atleta } from '../domain/types'
import { useObjectUrl } from './useObjectUrl'

export function Avatar({ atleta, tamanho = 48 }: { atleta: Pick<Atleta, 'foto' | 'numero' | 'nome'>; tamanho?: number }) {
  const url = useObjectUrl(atleta.foto)
  const estilo = { width: tamanho, height: tamanho }
  if (url) return <img src={url} alt="" style={estilo} className="shrink-0 rounded-full object-cover" />
  return (
    <span
      style={estilo}
      className="flex shrink-0 items-center justify-center rounded-full bg-time/10 font-bold text-time"
    >
      {atleta.numero ?? atleta.nome.slice(0, 1).toUpperCase()}
    </span>
  )
}
