import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FutStatsDB, lerConfiguracao } from '../src/db/db'
import { apagarCategoria, criarCategoria } from '../src/db/categorias'
import { BackupInvalido, gerarBackup, restaurarBackup } from '../src/db/backup'
import { novoId, type Participacao } from '../src/domain/types'
import { precisaDeBackup } from '../src/features/ajustes/lembreteBackup'

let banco: FutStatsDB

beforeEach(async () => {
  banco = new FutStatsDB(`teste-${novoId()}`)
  await banco.open()
})
afterEach(async () => {
  await banco.delete()
})

function participacao(jogoId: string, atletaId: string): Participacao {
  return {
    id: novoId(), jogoId, atletaId, titular: true, entrouMin: 0, saiuMin: 90,
    gols: 1, assistencias: 0, desarmes: 3, defesas: 0, amarelos: 0, vermelho: false, nota: 7.3,
  }
}

async function popular() {
  const sub17 = await criarCategoria({ nome: 'Sub-17', temporada: '2027', duracaoPadraoMin: 80 }, banco)
  const adulto = await criarCategoria({ nome: 'Adulto', temporada: '2027', duracaoPadraoMin: 90 }, banco)
  const ana = { id: novoId(), categoriaId: sub17.id, nome: 'Ana Souza', numero: 9, ativa: true,
    foto: new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/jpeg' }) }
  await banco.atletas.add(ana)
  const jogo = { id: novoId(), categoriaId: sub17.id, data: '2027-03-08', adversario: 'Rival FC',
    mando: 'CASA' as const, duracaoMin: 80, golsPro: 2, golsContra: 1 }
  await banco.jogos.add(jogo)
  await banco.participacoes.add(participacao(jogo.id, ana.id))
  return { sub17, adulto, ana, jogo }
}

describe('categorias', () => {
  it('a primeira categoria criada vira a ativa', async () => {
    const { sub17 } = await popular()
    expect((await lerConfiguracao(banco)).categoriaAtivaId).toBe(sub17.id)
  })

  it('apagar categoria apaga elenco, jogos e participações dela e troca a ativa', async () => {
    const { sub17, adulto } = await popular()
    await apagarCategoria(sub17.id, banco)
    expect(await banco.atletas.count()).toBe(0)
    expect(await banco.jogos.count()).toBe(0)
    expect(await banco.participacoes.count()).toBe(0)
    expect((await lerConfiguracao(banco)).categoriaAtivaId).toBe(adulto.id)
  })
})

describe('participações', () => {
  it('não aceita a mesma atleta duas vezes no mesmo jogo', async () => {
    const { ana, jogo } = await popular()
    await expect(banco.participacoes.add(participacao(jogo.id, ana.id))).rejects.toThrow()
  })
})

describe('backup', () => {
  it('exportar e restaurar reproduz os dados, incluindo a foto', async () => {
    const { ana } = await popular()
    const backup = JSON.parse(JSON.stringify(await gerarBackup(banco)))

    const outro = new FutStatsDB(`teste-${novoId()}`)
    await outro.open()
    await outro.atletas.add({ id: novoId(), categoriaId: 'x', nome: 'Será apagada', ativa: true })
    await restaurarBackup(backup, outro)

    expect(await outro.categorias.count()).toBe(2)
    expect(await outro.jogos.count()).toBe(1)
    expect((await outro.participacoes.toArray())[0].nota).toBe(7.3)
    const restaurada = await outro.atletas.get(ana.id)
    expect(restaurada?.nome).toBe('Ana Souza')
    expect(await outro.atletas.count()).toBe(1)
    expect(new Uint8Array(await restaurada!.foto!.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 250]))
    expect(restaurada!.foto!.type).toBe('image/jpeg')
    await outro.delete()
  })

  it('recusa arquivo que não é backup do FutStats e não mexe nos dados', async () => {
    await popular()
    await expect(restaurarBackup({ qualquer: 'coisa' }, banco)).rejects.toBeInstanceOf(BackupInvalido)
    expect(await banco.categorias.count()).toBe(2)
  })
})

describe('lembrete de backup', () => {
  const dia = 86_400_000
  it('não lembra sem jogos', () => expect(precisaDeBackup(undefined, 0)).toBe(false))
  it('lembra se nunca fez backup', () => expect(precisaDeBackup(undefined, 3)).toBe(true))
  it('lembra depois de 14 dias', () => expect(precisaDeBackup(0, 3, 15 * dia)).toBe(true))
  it('não lembra com backup recente', () => expect(precisaDeBackup(10 * dia, 3, 12 * dia)).toBe(false))
})
