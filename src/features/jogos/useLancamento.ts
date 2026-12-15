import { useCallback, useEffect, useRef, useState } from 'react'
import { db } from '../../db/db'
import { salvarLancamento } from '../../db/jogos'
import type { Atleta, Id, Jogo, Participacao } from '../../domain/types'

interface Lancamento {
  jogo: Jogo
  parts: Participacao[]
  atletas: Atleta[] // elenco da categoria (ativas e as inativas que estão no jogo)
}

/**
 * Estado do lançamento de um jogo. Carrega uma vez do banco e grava cada mudança
 * sozinho, meio segundo depois da última alteração (e na hora, se o app for fechado).
 */
export function useLancamento(jogoId: Id) {
  const [dados, setDados] = useState<Lancamento | null | undefined>(undefined)
  const [salvo, setSalvo] = useState(true)
  const pendente = useRef<Lancamento | null>(null)
  const atual = useRef<Lancamento | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    let vivo = true
    void (async () => {
      const jogo = await db.jogos.get(jogoId)
      if (!jogo) return vivo && setDados(null)
      const [parts, elenco] = await Promise.all([
        db.participacoes.where('jogoId').equals(jogoId).toArray(),
        db.atletas.where('categoriaId').equals(jogo.categoriaId).toArray(),
      ])
      const noJogo = new Set(parts.map((p) => p.atletaId))
      const atletas = elenco.filter((a) => a.ativa || noJogo.has(a.id))
      if (!vivo) return
      atual.current = { jogo, parts, atletas }
      setDados(atual.current)
    })()
    return () => {
      vivo = false
    }
  }, [jogoId])

  const gravar = useCallback(async () => {
    clearTimeout(timer.current)
    const d = pendente.current
    if (!d) return
    pendente.current = null
    await salvarLancamento(d.jogo, d.parts)
    if (!pendente.current) setSalvo(true)
  }, [])

  // grava o que faltar ao sair da tela ou quando o app vai para segundo plano
  useEffect(() => {
    const aoEsconder = () => document.visibilityState === 'hidden' && void gravar()
    document.addEventListener('visibilitychange', aoEsconder)
    window.addEventListener('pagehide', aoEsconder)
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder)
      window.removeEventListener('pagehide', aoEsconder)
      void gravar()
    }
  }, [gravar])

  const mudar = useCallback(
    (fn: (d: Lancamento) => Lancamento) => {
      if (!atual.current) return
      const novo = fn(atual.current)
      atual.current = novo
      pendente.current = novo
      setDados(novo)
      setSalvo(false)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => void gravar(), 500)
    },
    [gravar],
  )

  const mudarJogo = useCallback((m: Partial<Jogo>) => mudar((d) => ({ ...d, jogo: { ...d.jogo, ...m } })), [mudar])
  const mudarParts = useCallback(
    (fn: (parts: Participacao[]) => Participacao[]) => mudar((d) => ({ ...d, parts: fn(d.parts) })),
    [mudar],
  )
  const mudarPart = useCallback(
    (atletaId: Id, fn: (p: Participacao) => Participacao) =>
      mudarParts((parts) => parts.map((p) => (p.atletaId === atletaId ? fn(p) : p))),
    [mudarParts],
  )

  /** Esquece o que ainda não foi gravado (antes de apagar o jogo). */
  const descartar = useCallback(() => {
    clearTimeout(timer.current)
    pendente.current = null
    atual.current = null
  }, [])

  /** Muda jogo e participações juntos (o jogo ao vivo mexe nos dois a cada lance). */
  const mudarTudo = useCallback(
    (fn: (d: { jogo: Jogo; parts: Participacao[] }) => { jogo: Jogo; parts: Participacao[] }) =>
      mudar((d) => ({ ...d, ...fn({ jogo: d.jogo, parts: d.parts }) })),
    [mudar],
  )

  return { dados, salvo, mudarJogo, mudarParts, mudarPart, mudarTudo, gravar, descartar }
}
