import Dexie, { type EntityTable } from 'dexie'
import type { Atleta, Categoria, Configuracao, Jogo, Participacao } from '../domain/types'

export class FutStatsDB extends Dexie {
  categorias!: EntityTable<Categoria, 'id'>
  atletas!: EntityTable<Atleta, 'id'>
  jogos!: EntityTable<Jogo, 'id'>
  participacoes!: EntityTable<Participacao, 'id'>
  configuracao!: EntityTable<Configuracao, 'id'>

  constructor(nome = 'futstats') {
    super(nome)
    // Versão 1 do esquema. Mudanças futuras entram como db.version(2)... com migração.
    this.version(1).stores({
      categorias: 'id, nome',
      atletas: 'id, categoriaId, nome',
      jogos: 'id, categoriaId, [categoriaId+data]',
      participacoes: 'id, jogoId, atletaId, &[jogoId+atletaId]',
      configuracao: 'id',
    })
  }
}

export const db = new FutStatsDB()

export async function lerConfiguracao(banco: FutStatsDB = db): Promise<Configuracao> {
  return (await banco.configuracao.get('app')) ?? { id: 'app' }
}

export async function salvarConfiguracao(
  mudancas: Partial<Omit<Configuracao, 'id'>>,
  banco: FutStatsDB = db,
): Promise<void> {
  const atual = await lerConfiguracao(banco)
  await banco.configuracao.put({ ...atual, ...mudancas, id: 'app' })
}

/** Pede ao navegador para não apagar os dados quando faltar espaço. */
export async function pedirArmazenamentoPersistente(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}

export async function armazenamentoPersistente(): Promise<boolean> {
  return (await navigator.storage?.persisted?.()) ?? false
}
