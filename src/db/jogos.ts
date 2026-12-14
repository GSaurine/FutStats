import { disposicaoInicial } from '../domain/campo'
import { aplicarCampo, novaParticipacao } from '../domain/jogo'
import { novoId, type Categoria, type Id, type Jogo, type Participacao } from '../domain/types'
import { participacoesDoUltimoJogo } from './campo'
import { db, type FutStatsDB } from './db'

export function hojeISO(agora = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`
}

/**
 * Cria um jogo em rascunho. As relacionadas e as titulares começam como no último jogo
 * (só as atletas ainda ativas); sem jogo anterior, todo o elenco ativo vem relacionado e no banco.
 */
export async function criarRascunho(categoria: Categoria, banco: FutStatsDB = db): Promise<Jogo> {
  const jogo: Jogo = {
    id: novoId(),
    categoriaId: categoria.id,
    data: hojeISO(),
    adversario: '',
    mando: 'CASA',
    duracaoMin: categoria.duracaoPadraoMin,
    golsPro: 0,
    golsContra: 0,
    rascunho: true,
  }
  const ativas = await banco.atletas.where('categoriaId').equals(categoria.id).filter((a) => a.ativa).primaryKeys()
  const ultimo = await participacoesDoUltimoJogo(categoria.id, banco)
  const doUltimo = ultimo.map((p) => p.atletaId).filter((id) => ativas.includes(id))
  const relacionadas = doUltimo.length > 0 ? doUltimo : ativas
  const parts = aplicarCampo(
    relacionadas.map((id) => novaParticipacao(jogo.id, id)),
    disposicaoInicial(relacionadas, ultimo),
    jogo.duracaoMin,
  )
  await banco.transaction('rw', [banco.jogos, banco.participacoes], async () => {
    await banco.jogos.add(jogo)
    await banco.participacoes.bulkAdd(parts)
  })
  return jogo
}

/** Grava o jogo e deixa as participações dele exatamente iguais à lista informada. */
export async function salvarLancamento(jogo: Jogo, parts: Participacao[], banco: FutStatsDB = db): Promise<void> {
  await banco.transaction('rw', [banco.jogos, banco.participacoes], async () => {
    await banco.jogos.put(jogo)
    const manter = new Set(parts.map((p) => p.id))
    const atuais = await banco.participacoes.where('jogoId').equals(jogo.id).primaryKeys()
    await banco.participacoes.bulkDelete(atuais.filter((id) => !manter.has(id)))
    await banco.participacoes.bulkPut(parts)
  })
}

export async function apagarJogo(id: Id, banco: FutStatsDB = db): Promise<void> {
  await banco.transaction('rw', [banco.jogos, banco.participacoes], async () => {
    await banco.participacoes.where('jogoId').equals(id).delete()
    await banco.jogos.delete(id)
  })
}
