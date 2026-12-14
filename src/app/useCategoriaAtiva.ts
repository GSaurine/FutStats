import { useLiveQuery } from 'dexie-react-hooks'
import { db, salvarConfiguracao } from '../db/db'
import type { Categoria, Id } from '../domain/types'

export function useCategorias(): Categoria[] | undefined {
  return useLiveQuery(() => db.categorias.orderBy('nome').toArray(), [])
}

/** undefined = carregando; null = nenhuma categoria criada ainda */
export function useCategoriaAtiva(): Categoria | null | undefined {
  return useLiveQuery(async () => {
    const config = await db.configuracao.get('app')
    const ativa = config?.categoriaAtivaId ? await db.categorias.get(config.categoriaAtivaId) : undefined
    return ativa ?? (await db.categorias.orderBy('nome').first()) ?? null
  }, [])
}

export function trocarCategoria(id: Id) {
  return salvarConfiguracao({ categoriaAtivaId: id })
}
