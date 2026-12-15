import { describe, expect, it } from 'vitest'
import {
  definirAcrescimo, desfazerUltimo, emCampo, minutoNoRelogio, minutosAteAgora, encerrarJogo, encerrarTempo, iniciarTempo, maisPerto, minutoRegistro, novoAoVivo,
  registrarLance, relogio, situacao,
} from '../src/domain/aoVivo'
import { minutosJogados, novaParticipacao } from '../src/domain/jogo'
import type { Jogo, Participacao } from '../src/domain/types'

const MIN = 60_000
const T0 = 1_000_000_000_000
const jogoBase: Jogo = { id: 'j', categoriaId: 'c', data: '2027-03-08', adversario: 'Rival', mando: 'CASA', duracaoMin: 70, golsPro: 0, golsContra: 0 }

function inicio() {
  const parts: Participacao[] = [
    { ...novaParticipacao('j', 'a'), titular: true, entrouMin: 0, saiuMin: 70, x: 50, y: 90 },
    { ...novaParticipacao('j', 'b'), titular: true, entrouMin: 0, saiuMin: 70, x: 50, y: 50 },
    novaParticipacao('j', 'c'),
  ]
  const jogo = { ...jogoBase, aoVivo: { ...novoAoVivo(parts), corrido: false } }
  return iniciarTempo(jogo, parts, T0)
}
const de = (parts: Participacao[], id: string) => parts.find((p) => p.atletaId === id)!

describe('cronômetro', () => {
  it('situação passa por antes, rodando, intervalo e encerrado', () => {
    expect(situacao(novoAoVivo([]))).toBe('antes')
    let { jogo, parts } = inicio()
    expect(situacao(jogo.aoVivo!)).toBe('rodando')
    jogo = encerrarTempo(jogo, T0 + 35 * MIN)
    expect(situacao(jogo.aoVivo!)).toBe('intervalo')
    ;({ jogo, parts } = iniciarTempo(jogo, parts, T0 + 50 * MIN))
    ;({ jogo } = encerrarJogo(jogo, parts, T0 + 85 * MIN))
    expect(situacao(jogo.aoVivo!)).toBe('encerrado')
  })
  it('relógio mostra o tempo do jogo e o acréscimo; o intervalo não conta', () => {
    let { jogo, parts } = inicio()
    expect(relogio(jogo.aoVivo!, 70, T0 + 12 * MIN + 5000)).toMatchObject({ tempo: 1, texto: '12:05', acrescimo: null, decorrido: '12:05' })
    expect(relogio(jogo.aoVivo!, 70, T0 + 37 * MIN)).toMatchObject({ tempo: 1, texto: '35:00', acrescimo: '+02:00', anunciado: null })
    jogo = definirAcrescimo(jogo, 3)
    expect(relogio(jogo.aoVivo!, 70, T0 + 37 * MIN)).toMatchObject({ anunciado: 3, passouDoAcrescimo: false })
    expect(relogio(jogo.aoVivo!, 70, T0 + 38 * MIN)).toMatchObject({ passouDoAcrescimo: true })
    jogo = encerrarTempo(jogo, T0 + 37 * MIN)
    ;({ jogo, parts } = iniciarTempo(jogo, parts, T0 + 52 * MIN))
    expect(relogio(jogo.aoVivo!, 70, T0 + 62 * MIN).texto).toBe('45:00')
    // minuto gravado soma a bola rolando: 37 do 1º tempo + 10 do 2º
    expect(minutoRegistro(jogo.aoVivo!, T0 + 62 * MIN)).toBe(47)
  })
  it('no apito inicial quem está no campo começa a contar', () => {
    const { parts } = inicio()
    expect(emCampo(de(parts, 'a'))).toBe(true)
    expect(emCampo(de(parts, 'c'))).toBe(false)
  })
})

describe('lances', () => {
  it('substituição grava os minutos de quem sai e de quem entra e troca o lugar no campo', () => {
    let { jogo, parts } = inicio()
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'SUB', atletaId: 'b', outraId: 'c' }, T0 + 20 * MIN, 'l1'))
    expect(jogo.aoVivo!.posicoes).toEqual({ a: { x: 50, y: 90 }, c: { x: 50, y: 50 } })
    ;({ jogo, parts } = encerrarJogo(jogo, parts, T0 + 70 * MIN))
    expect(minutosJogados(de(parts, 'a'))).toBe(70)
    expect(minutosJogados(de(parts, 'b'))).toBe(20)
    expect(minutosJogados(de(parts, 'c'))).toBe(50)
    expect(de(parts, 'c')).toMatchObject({ entrouMin: 20, saiuMin: 70 })
  })
  it('quem sai e volta soma os dois períodos', () => {
    let { jogo, parts } = inicio()
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'SUB', atletaId: 'b', outraId: 'c' }, T0 + 20 * MIN, 'l1'))
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'SUB', atletaId: 'c', outraId: 'b' }, T0 + 30 * MIN, 'l2'))
    ;({ jogo, parts } = encerrarJogo(jogo, parts, T0 + 70 * MIN))
    expect(de(parts, 'b').periodos).toEqual([{ de: 0, ate: 20 }, { de: 30, ate: 70 }])
    expect(minutosJogados(de(parts, 'b'))).toBe(60)
    expect(minutosJogados(de(parts, 'c'))).toBe(10)
  })
  it('gol soma no placar, para quem marcou e para a assistência', () => {
    let { jogo, parts } = inicio()
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'GOL', atletaId: 'b', outraId: 'a' }, T0 + 5 * MIN, 'l1'))
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'GOL_SOFRIDO' }, T0 + 6 * MIN, 'l2'))
    expect([jogo.golsPro, jogo.golsContra]).toEqual([1, 1])
    expect([de(parts, 'b').gols, de(parts, 'a').assistencias]).toEqual([1, 1])
    expect(jogo.aoVivo!.lances.map((l) => l.minuto)).toEqual([5, 6])
  })
  it('segundo amarelo vira vermelho e tira do campo', () => {
    let { jogo, parts } = inicio()
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'AMARELO', atletaId: 'b' }, T0 + 10 * MIN, 'l1'))
    expect(emCampo(de(parts, 'b'))).toBe(true)
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'AMARELO', atletaId: 'b' }, T0 + 25 * MIN, 'l2'))
    expect(de(parts, 'b')).toMatchObject({ amarelos: 2, vermelho: true, saiuMin: 25 })
    expect(emCampo(de(parts, 'b'))).toBe(false)
    expect(jogo.aoVivo!.posicoes.b).toBeUndefined()
  })
  it('desfazer volta placar, posições e atletas ao estado anterior', () => {
    let { jogo, parts } = inicio()
    const antes = { jogo, parts }
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'SUB', atletaId: 'b', outraId: 'c' }, T0 + 20 * MIN, 'l1'))
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'GOL', atletaId: 'c' }, T0 + 22 * MIN, 'l2'))
    ;({ jogo, parts } = desfazerUltimo(jogo, parts))
    expect(jogo.golsPro).toBe(0)
    expect(de(parts, 'c').gols).toBe(0)
    ;({ jogo, parts } = desfazerUltimo(jogo, parts))
    expect(jogo.aoVivo!.posicoes).toEqual(antes.jogo.aoVivo!.posicoes)
    expect(parts).toEqual(antes.parts)
    expect(jogo.aoVivo!.lances).toEqual([])
  })
  it('maisPerto acha quem está perto do ponto solto', () => {
    const pos = { a: { x: 50, y: 90 }, b: { x: 50, y: 50 } }
    expect(maisPerto(pos, 52, 52)).toBe('b')
    expect(maisPerto(pos, 10, 10)).toBeUndefined()
  })
})

describe('mais casos', () => {
  it('entrada sem substituição e desfazer mantém desarmes lançados depois', () => {
    let { jogo, parts } = inicio()
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'SAIDA', atletaId: 'b' }, T0 + 10 * MIN, 'l1'))
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'ENTRADA', outraId: 'c', ponto: { x: 30, y: 40 } }, T0 + 15 * MIN, 'l2'))
    expect(jogo.aoVivo!.posicoes.c).toEqual({ x: 30, y: 40 })
    parts = parts.map((p) => (p.atletaId === 'c' ? { ...p, desarmes: 2 } : p))
    ;({ jogo, parts } = desfazerUltimo(jogo, parts))
    expect(de(parts, 'c')).toMatchObject({ desarmes: 2, entrouMin: null, periodos: undefined })
    expect(jogo.aoVivo!.posicoes.c).toBeUndefined()
  })
})

describe('minutoNoRelogio', () => {
  it('mostra o minuto como no relógio, com acréscimo', () => {
    let { jogo, parts } = inicio()
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'GOL_SOFRIDO' }, T0 + 37 * MIN, 'l1'))
    jogo = encerrarTempo(jogo, T0 + 37 * MIN)
    ;({ jogo, parts } = iniciarTempo(jogo, parts, T0 + 50 * MIN))
    ;({ jogo, parts } = registrarLance(jogo, parts, { tipo: 'GOL_SOFRIDO' }, T0 + 55 * MIN, 'l2'))
    const [a, b] = jogo.aoVivo!.lances
    expect(minutoNoRelogio(jogo.aoVivo!, a, 70)).toBe("35+2'")
    expect(minutoNoRelogio(jogo.aoVivo!, b, 70)).toBe("40'")
  })
})

describe('relógio corrido', () => {
  it('um tempo só com a duração toda; quem sai e volta várias vezes soma tudo', () => {
    const parts: Participacao[] = [
      { ...novaParticipacao('j', 'a'), titular: true, entrouMin: 0, saiuMin: 70, x: 50, y: 50 },
      novaParticipacao('j', 'c'),
    ]
    let { jogo, parts: ps } = iniciarTempo({ ...jogoBase, aoVivo: novoAoVivo(parts) }, parts, T0)
    expect(relogio(jogo.aoVivo!, 70, T0 + 50 * MIN)).toMatchObject({ texto: '50:00', acrescimo: null })
    for (const [min, sai, entra] of [[10, 'a', 'c'], [20, 'c', 'a'], [40, 'a', 'c'], [55, 'c', 'a']] as const) {
      ;({ jogo, parts: ps } = registrarLance(jogo, ps, { tipo: 'SUB', atletaId: sai, outraId: entra }, T0 + min * MIN, `l${min}`))
    }
    expect(minutosAteAgora(de(ps, 'a'), 60)).toBe(10 + 20 + 5)
    ;({ jogo, parts: ps } = encerrarJogo(jogo, ps, T0 + 70 * MIN))
    expect(minutosJogados(de(ps, 'a'))).toBe(10 + 20 + 15)
    expect(minutosJogados(de(ps, 'c'))).toBe(10 + 15)
    expect(de(ps, 'a').periodos).toHaveLength(3)
  })
})
