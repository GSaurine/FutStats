import type { Id, Participacao } from '../domain/types'
import { db, type FutStatsDB } from './db'

/** Participações do jogo mais recente da categoria (vazio se ainda não há jogos). */
export async function participacoesDoUltimoJogo(categoriaId: Id, banco: FutStatsDB = db): Promise<Participacao[]> {
  const ultimo = await banco.jogos
    .where('[categoriaId+data]')
    .between([categoriaId, ''], [categoriaId, '￿'])
    .last()
  if (!ultimo) return []
  return banco.participacoes.where('jogoId').equals(ultimo.id).toArray()
}
