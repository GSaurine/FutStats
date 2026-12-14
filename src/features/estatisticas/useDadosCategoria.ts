import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { Id } from '../../domain/types'

/** Atletas, jogos e participações de uma categoria, atualizados sozinhos. */
export function useDadosCategoria(categoriaId?: Id) {
  return useLiveQuery(async () => {
    if (!categoriaId) return null
    const [atletas, jogos] = await Promise.all([
      db.atletas.where('categoriaId').equals(categoriaId).toArray(),
      db.jogos.where('categoriaId').equals(categoriaId).toArray(),
    ])
    const parts = await db.participacoes.where('jogoId').anyOf(jogos.map((j) => j.id)).toArray()
    return { atletas, jogos, parts }
  }, [categoriaId])
}
