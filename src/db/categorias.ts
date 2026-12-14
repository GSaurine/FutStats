import { novoId, type Categoria, type Id } from '../domain/types'
import { db, lerConfiguracao, salvarConfiguracao, type FutStatsDB } from './db'

export async function criarCategoria(
  dados: Pick<Categoria, 'nome' | 'temporada' | 'duracaoPadraoMin'> & { cor?: string },
  banco: FutStatsDB = db,
): Promise<Categoria> {
  const categoria: Categoria = { ...dados, id: novoId(), criadoEm: Date.now() }
  await banco.categorias.add(categoria)
  const config = await lerConfiguracao(banco)
  if (!config.categoriaAtivaId) await salvarConfiguracao({ categoriaAtivaId: categoria.id }, banco)
  return categoria
}

/** Apaga a categoria com todo o elenco, jogos e participações dela. */
export async function apagarCategoria(id: Id, banco: FutStatsDB = db): Promise<void> {
  await banco.transaction(
    'rw',
    [banco.categorias, banco.atletas, banco.jogos, banco.participacoes, banco.configuracao],
    async () => {
      const jogoIds = await banco.jogos.where('categoriaId').equals(id).primaryKeys()
      await banco.participacoes.where('jogoId').anyOf(jogoIds).delete()
      await banco.jogos.where('categoriaId').equals(id).delete()
      await banco.atletas.where('categoriaId').equals(id).delete()
      await banco.categorias.delete(id)
      const config = await lerConfiguracao(banco)
      if (config.categoriaAtivaId === id) {
        const outra = await banco.categorias.orderBy('nome').first()
        await salvarConfiguracao({ categoriaAtivaId: outra?.id }, banco)
      }
    },
  )
}
