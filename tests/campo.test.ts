import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { disposicaoInicial, limitarPonto, nomeCurto, pontoSugerido, type NoCampo } from '../src/domain/campo'
import { FutStatsDB } from '../src/db/db'
import { participacoesDoUltimoJogo } from '../src/db/campo'
import { novoId, type Posicao } from '../src/domain/types'

describe('limitarPonto', () => {
  it('mantém dentro do campo e arredonda a uma casa', () => {
    expect(limitarPonto({ x: -5, y: 104.2 })).toEqual({ x: 0, y: 100 })
    expect(limitarPonto({ x: 33.333, y: 66.666 })).toEqual({ x: 33.3, y: 66.7 })
  })
})

describe('pontoSugerido', () => {
  const posicoes: Record<string, Posicao | undefined> = { g: 'GOL', d1: 'DEF', d2: 'DEF', m: 'MEI', s: undefined }
  const posicaoDe = (id: string) => posicoes[id]
  it('quem é do gol vai para baixo, no meio', () => {
    expect(pontoSugerido('GOL', [], posicaoDe)).toEqual({ x: 50, y: 92 })
  })
  it('espalha quem é do mesmo setor', () => {
    const noCampo: NoCampo[] = [{ atletaId: 'd1', x: 50, y: 74 }]
    expect(pontoSugerido('DEF', noCampo, posicaoDe)).toEqual({ x: 30, y: 74 })
    noCampo.push({ atletaId: 'd2', x: 30, y: 74 })
    expect(pontoSugerido('DEF', noCampo, posicaoDe)).toEqual({ x: 70, y: 74 })
  })
  it('outro setor não conta', () => {
    expect(pontoSugerido('MEI', [{ atletaId: 'd1', x: 50, y: 74 }], posicaoDe)).toEqual({ x: 50, y: 50 })
  })
  it('sem posição vai para o meio-campo', () => {
    expect(pontoSugerido(undefined, [], posicaoDe).y).toBe(50)
  })
})

describe('disposicaoInicial', () => {
  const ultimo = [
    { atletaId: 'a', titular: true, x: 10, y: 20 },
    { atletaId: 'b', titular: true, x: 50, y: 90 },
    { atletaId: 'c', titular: false, x: undefined, y: undefined },
  ]
  it('titulares do último jogo voltam ao mesmo lugar, se foram relacionadas de novo', () => {
    expect(disposicaoInicial(['a', 'c', 'd'], ultimo)).toEqual([{ atletaId: 'a', x: 10, y: 20 }])
  })
  it('sem jogo anterior, todas começam no banco', () => {
    expect(disposicaoInicial(['a', 'b'], [])).toEqual([])
  })
})

describe('nomeCurto', () => {
  it('usa o apelido, senão o primeiro nome', () => {
    expect(nomeCurto({ nome: 'Ana Souza', apelido: 'Aninha' })).toBe('Aninha')
    expect(nomeCurto({ nome: 'Ana Souza' })).toBe('Ana')
    expect(nomeCurto({ nome: 'Marta' })).toBe('Marta')
  })
})

describe('participacoesDoUltimoJogo', () => {
  let banco: FutStatsDB
  beforeEach(async () => {
    banco = new FutStatsDB(`teste-${novoId()}`)
    await banco.open()
  })
  afterEach(() => banco.delete())

  const jogo = (categoriaId: string, data: string) => ({
    id: novoId(), categoriaId, data, adversario: 'X', mando: 'CASA' as const, duracaoMin: 90, golsPro: 0, golsContra: 0,
  })
  const part = (jogoId: string, atletaId: string) => ({
    id: novoId(), jogoId, atletaId, titular: true, entrouMin: 0, saiuMin: 90, x: 50, y: 50,
    gols: 0, assistencias: 0, desarmes: 0, defesas: 0, amarelos: 0 as const, vermelho: false,
  })

  it('pega o jogo de data mais recente da categoria, ignorando outras categorias', async () => {
    const antigo = jogo('sub17', '2027-03-01')
    const recente = jogo('sub17', '2027-03-15')
    const outraCategoria = jogo('adulto', '2027-04-01')
    await banco.jogos.bulkAdd([recente, antigo, outraCategoria])
    await banco.participacoes.bulkAdd([part(antigo.id, 'a'), part(recente.id, 'b'), part(outraCategoria.id, 'c')])
    const r = await participacoesDoUltimoJogo('sub17', banco)
    expect(r.map((p) => p.atletaId)).toEqual(['b'])
  })

  it('sem jogos devolve lista vazia', async () => {
    expect(await participacoesDoUltimoJogo('sub17', banco)).toEqual([])
  })
})
