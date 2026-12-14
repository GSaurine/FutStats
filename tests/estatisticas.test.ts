import { describe, expect, it } from 'vitest'
import { estatisticasDoElenco, historicoDaAtleta, ordenarLinhas, resumoDoTime, totais } from '../src/domain/estatisticas'
import { novaParticipacao } from '../src/domain/jogo'
import { montarPlanilha, nomeArquivoPlanilha } from '../src/export/planilha'
import type { Atleta, Jogo, Participacao } from '../src/domain/types'

const jogo = (id: string, data: string, golsPro: number, golsContra: number, extra: Partial<Jogo> = {}): Jogo => ({
  id, categoriaId: 'c', data, adversario: `Adv ${id}`, mando: 'CASA', duracaoMin: 70, golsPro, golsContra, ...extra,
})
const part = (jogoId: string, atletaId: string, extra: Partial<Participacao> = {}): Participacao => ({
  ...novaParticipacao(jogoId, atletaId), titular: true, entrouMin: 0, saiuMin: 70, ...extra,
})

const atletas: Atleta[] = [
  { id: 'a', categoriaId: 'c', nome: 'Ana Souza', apelido: 'Aninha', numero: 9, posicaoPreferida: 'ATA', ativa: true },
  { id: 'b', categoriaId: 'c', nome: 'Bia Lima', numero: 1, ativa: true },
  { id: 'x', categoriaId: 'c', nome: 'Inativa sem jogos', ativa: false },
  { id: 'y', categoriaId: 'c', nome: 'Inativa com jogo', ativa: false },
]
const jogos = [
  jogo('j1', '2026-10-01', 2, 1),
  jogo('j2', '2026-10-08', 0, 0),
  jogo('rasc', '2026-10-15', 5, 0, { rascunho: true }),
]
const parts = [
  part('j1', 'a', { gols: 2, nota: 9 }),
  part('j1', 'b', { defesas: 4, nota: 7 }),
  part('j1', 'y', { titular: false, entrouMin: 60, saiuMin: 70, nota: 6 }),
  part('j2', 'a', { saiuMin: 35, nota: 6, amarelos: 2, vermelho: true }),
  part('j2', 'b', { titular: false, entrouMin: null, saiuMin: null }),
  part('rasc', 'a', { gols: 5, nota: 10 }),
]

describe('totais', () => {
  it('soma só o que a atleta jogou e calcula as médias', () => {
    const t = totais(parts.filter((p) => p.atletaId === 'a' && p.jogoId !== 'rasc'))
    expect(t).toMatchObject({ relacionada: 2, jogos: 2, titular: 2, minutos: 105, gols: 2, amarelos: 2, vermelhos: 1 })
    expect(t.notaMedia).toBe(7.5)
    // (9×70 + 6×35) / 105 = 8
    expect(t.notaPonderada).toBe(8)
    expect(t.golsPor90).toBeCloseTo(1.71, 2)
  })
  it('sem 90 minutos não calcula gols por 90', () => {
    expect(totais([part('j1', 'a', { saiuMin: 30, gols: 1 })]).golsPor90).toBeUndefined()
  })
  it('quem não entrou conta como relacionada, não como jogo', () => {
    const t = totais(parts.filter((p) => p.atletaId === 'b' && p.jogoId !== 'rasc'))
    expect(t).toMatchObject({ relacionada: 2, jogos: 1, minutos: 70, defesas: 4, notaMedia: 7 })
  })
})

describe('estatisticasDoElenco', () => {
  const linhas = estatisticasDoElenco(atletas, jogos, parts)
  it('ignora rascunhos', () => {
    expect(linhas.find((l) => l.atleta.id === 'a')!.gols).toBe(2)
  })
  it('mostra ativas e inativas com jogo, esconde inativas sem jogo', () => {
    expect(linhas.map((l) => l.atleta.id).sort()).toEqual(['a', 'b', 'y'])
  })
  it('ordena por coluna, com quem não tem valor no fim', () => {
    expect(ordenarLinhas(linhas, 'gols', false)[0].atleta.id).toBe('a')
    expect(ordenarLinhas(linhas, 'notaMedia', false).map((l) => l.atleta.id)).toEqual(['a', 'b', 'y'])
    expect(ordenarLinhas(linhas, 'nome', true).map((l) => l.atleta.id)).toEqual(['a', 'b', 'y'])
  })
})

describe('histórico e resumo do time', () => {
  it('histórico em ordem de data, sem rascunho', () => {
    expect(historicoDaAtleta('a', jogos, parts).map((h) => h.jogo.id)).toEqual(['j1', 'j2'])
  })
  it('resumo V/E/D e gols', () => {
    expect(resumoDoTime(jogos)).toEqual({ jogos: 2, vitorias: 1, empates: 1, derrotas: 0, golsPro: 2, golsContra: 1 })
  })
})

describe('planilha', () => {
  const abas = montarPlanilha(atletas, jogos, parts)
  it('tem as 3 abas com cabeçalho e uma linha por item', () => {
    expect(abas.map((a) => a.sheet)).toEqual(['Resumo', 'Jogos', 'Participações'])
    expect(abas[0].data).toHaveLength(1 + 3)
    expect(abas[1].data).toHaveLength(1 + 2)
    expect(abas[2].data).toHaveLength(1 + 5)
  })
  it('resumo ordenado por número, com os totais', () => {
    const [, primeira, segunda] = abas[0].data
    expect(primeira.slice(0, 2)).toEqual([1, 'Bia Lima'])
    expect(segunda.slice(0, 7)).toEqual([9, 'Ana Souza (Aninha)', 'Ataque', 2, 2, 105, 2])
  })
  it('cada linha tem o mesmo número de colunas do cabeçalho', () => {
    for (const aba of abas) for (const linha of aba.data) expect(linha).toHaveLength(aba.columns.length)
  })
  it('nome do arquivo sem acentos nem espaços', () => {
    expect(nomeArquivoPlanilha({ nome: 'Sub 15 Ação' }, new Date(2026, 11, 14))).toBe('FutStats_Sub_15_Acao_2026-12-14.xlsx')
  })
})
