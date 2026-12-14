import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  ajustarCartoes, aplicarCampo, formatarNota, lerNota, marcarEntrada, minutosJogados, novaParticipacao,
  noCampoDe, resultado, validarLancamento,
} from '../src/domain/jogo'
import { FutStatsDB } from '../src/db/db'
import { criarCategoria } from '../src/db/categorias'
import { apagarJogo, criarRascunho, hojeISO, salvarLancamento } from '../src/db/jogos'
import { novoId, type Jogo } from '../src/domain/types'

const jogoBase: Jogo = { id: 'j', categoriaId: 'c', data: '2027-03-08', adversario: 'Rival', mando: 'CASA', duracaoMin: 70, golsPro: 2, golsContra: 1 }

describe('minutos e entrada', () => {
  it('minutos = saída − entrada; quem não entrou tem 0', () => {
    expect(minutosJogados({ entrouMin: 0, saiuMin: 70 })).toBe(70)
    expect(minutosJogados({ entrouMin: 52, saiuMin: 70 })).toBe(18)
    expect(minutosJogados({ entrouMin: null, saiuMin: null })).toBe(0)
  })
  it('reserva que entrou fica até o fim', () => {
    const p = marcarEntrada(novaParticipacao('j', 'a'), 52, 70)
    expect([p.entrouMin, p.saiuMin]).toEqual([52, 70])
    expect(marcarEntrada(p, null, 70).saiuMin).toBeNull()
  })
})

describe('aplicarCampo', () => {
  it('quem está em campo vira titular do minuto 0 ao fim; quem sai volta ao banco', () => {
    const parts = [novaParticipacao('j', 'a'), { ...novaParticipacao('j', 'b'), titular: true, entrouMin: 0, saiuMin: 60, x: 1, y: 1 }]
    const r = aplicarCampo(parts, [{ atletaId: 'a', x: 50, y: 90 }], 70)
    expect(r[0]).toMatchObject({ titular: true, entrouMin: 0, saiuMin: 70, x: 50, y: 90 })
    expect(r[1]).toMatchObject({ titular: false, entrouMin: null, saiuMin: null, x: undefined })
  })
  it('titular que só mudou de lugar mantém o minuto de saída', () => {
    const parts = [{ ...novaParticipacao('j', 'b'), titular: true, entrouMin: 0, saiuMin: 60, x: 1, y: 1 }]
    expect(aplicarCampo(parts, [{ atletaId: 'b', x: 30, y: 30 }], 70)[0].saiuMin).toBe(60)
    expect(noCampoDe(aplicarCampo(parts, [{ atletaId: 'b', x: 30, y: 30 }], 70))).toEqual([{ atletaId: 'b', x: 30, y: 30 }])
  })
})

describe('nota e cartões', () => {
  it('lê nota com vírgula ou ponto, limita a 0–10 e uma casa', () => {
    expect(lerNota('7,3')).toBe(7.3)
    expect(lerNota('8.25')).toBe(8.3)
    expect(lerNota('11')).toBe(10)
    expect(lerNota('')).toBeUndefined()
    expect(lerNota('abc')).toBeUndefined()
    expect(formatarNota(7)).toBe('7,0')
  })
  it('dois amarelos viram vermelho', () => {
    expect(ajustarCartoes({ ...novaParticipacao('j', 'a'), amarelos: 2 }).vermelho).toBe(true)
    expect(ajustarCartoes({ ...novaParticipacao('j', 'a'), amarelos: 1 }).vermelho).toBe(false)
  })
  it('resultado', () => {
    expect(resultado({ golsPro: 2, golsContra: 1 })).toBe('V')
    expect(resultado({ golsPro: 1, golsContra: 1 })).toBe('E')
    expect(resultado({ golsPro: 0, golsContra: 3 })).toBe('D')
  })
})

describe('validarLancamento', () => {
  const atletas = [{ id: 'a', nome: 'Ana', apelido: 'Aninha' }, { id: 'b', nome: 'Bia' }]
  const titular = (id: string, extra = {}) => ({ ...novaParticipacao('j', id), titular: true, entrouMin: 0, saiuMin: 70, nota: 7, ...extra })
  it('lançamento consistente não gera aviso', () => {
    expect(validarLancamento(jogoBase, [titular('a', { gols: 2, assistencias: 1 }), titular('b')], atletas)).toEqual([])
  })
  it('avisa gols diferentes do placar, nota faltando e minuto fora do jogo', () => {
    const avisos = validarLancamento(jogoBase, [titular('a', { gols: 3, nota: undefined }), titular('b', { saiuMin: 80 })], atletas)
    const textos = avisos.map((a) => a.texto).join(' | ')
    expect(textos).toContain('somam 3 gol(s)')
    expect(textos).toContain('Aninha jogou e está sem nota')
    expect(textos).toContain('Bia tem minuto maior')
  })
  it('avisa número lançado para quem não entrou', () => {
    const avisos = validarLancamento(jogoBase, [titular('a', { gols: 2 }), { ...novaParticipacao('j', 'b'), desarmes: 1 }], atletas)
    expect(avisos.some((a) => a.atletaId === 'b')).toBe(true)
  })
})

describe('banco: jogos', () => {
  let banco: FutStatsDB
  beforeEach(async () => {
    banco = new FutStatsDB(`teste-${novoId()}`)
    await banco.open()
  })
  afterEach(() => banco.delete())

  it('primeiro rascunho relaciona todo o elenco ativo, no banco', async () => {
    const cat = await criarCategoria({ nome: 'Sub-15', temporada: '2026', duracaoPadraoMin: 70 }, banco)
    await banco.atletas.bulkAdd([
      { id: 'a', categoriaId: cat.id, nome: 'Ana', ativa: true },
      { id: 'b', categoriaId: cat.id, nome: 'Bia', ativa: true },
      { id: 'z', categoriaId: cat.id, nome: 'Inativa', ativa: false },
    ])
    const jogo = await criarRascunho(cat, banco)
    expect(jogo).toMatchObject({ rascunho: true, duracaoMin: 70, data: hojeISO() })
    const parts = await banco.participacoes.where('jogoId').equals(jogo.id).toArray()
    expect(parts.map((p) => p.atletaId).sort()).toEqual(['a', 'b'])
    expect(parts.every((p) => !p.titular)).toBe(true)
  })

  it('próximo rascunho repete relacionadas e posições do último jogo concluído', async () => {
    const cat = await criarCategoria({ nome: 'Sub-15', temporada: '2026', duracaoPadraoMin: 70 }, banco)
    await banco.atletas.bulkAdd([
      { id: 'a', categoriaId: cat.id, nome: 'Ana', ativa: true },
      { id: 'b', categoriaId: cat.id, nome: 'Bia', ativa: true },
      { id: 'c', categoriaId: cat.id, nome: 'Cris', ativa: true },
    ])
    const j1 = await criarRascunho(cat, banco)
    const parts = (await banco.participacoes.where('jogoId').equals(j1.id).toArray()).filter((p) => p.atletaId !== 'c')
    const comCampo = aplicarCampo(parts, [{ atletaId: 'a', x: 40, y: 60 }], 70)
    await salvarLancamento({ ...j1, data: '2026-12-01', adversario: 'X', rascunho: false }, comCampo, banco)
    expect(await banco.participacoes.where('jogoId').equals(j1.id).count()).toBe(2)

    const j2 = await criarRascunho(cat, banco)
    const p2 = await banco.participacoes.where('jogoId').equals(j2.id).toArray()
    expect(p2.map((p) => p.atletaId).sort()).toEqual(['a', 'b'])
    expect(p2.find((p) => p.atletaId === 'a')).toMatchObject({ titular: true, x: 40, y: 60, entrouMin: 0, saiuMin: 70 })
  })

  it('apagar jogo apaga as participações', async () => {
    const cat = await criarCategoria({ nome: 'Sub-15', temporada: '2026', duracaoPadraoMin: 70 }, banco)
    await banco.atletas.add({ id: 'a', categoriaId: cat.id, nome: 'Ana', ativa: true })
    const j = await criarRascunho(cat, banco)
    await apagarJogo(j.id, banco)
    expect(await banco.jogos.count()).toBe(0)
    expect(await banco.participacoes.count()).toBe(0)
  })
})
