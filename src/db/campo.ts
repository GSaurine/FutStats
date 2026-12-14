import type { Id, Participacao } from '../domain/types'
import { db, type FutStatsDB } from './db'

/** Participações do jogo concluído mais recente da categoria (vazio se ainda não há jogos). */
export async function participacoesDoUltimoJogo(
  categoriaId: Id,
  banco: FutStatsDB = db,
  excluirJogoId?: Id,
): Promise<Participacao[]> {
  const ultimo = await banco.jogos
    .where('[categoriaId+data]')
    .between([categoriaId, ''], [categoriaId, '￿'])
    .reverse()
    .filter((j) => !j.rascunho && j.id !== excluirJogoId)
    .first()
  if (!ultimo) return []
  return banco.participacoes.where('jogoId').equals(ultimo.id).toArray()
}
