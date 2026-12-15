import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { apagarJogo, criarRascunho } from '../../db/jogos'
import { resultado } from '../../domain/jogo'
import { relogio, situacao } from '../../domain/aoVivo'
import { useAgora } from '../aovivo/hooks'
import type { Jogo } from '../../domain/types'
import { useCategoriaAtiva } from '../../app/useCategoriaAtiva'
import { Botao, Titulo, Vazio } from '../../ui/ui'
import { COR_RESULTADO, dataCurta, MANDO } from './formato'

export default function JogosPage() {
  const categoria = useCategoriaAtiva()
  const navegar = useNavigate()
  const [criando, setCriando] = useState(false)
  const jogos = useLiveQuery(
    () =>
      categoria
        ? db.jogos.where('[categoriaId+data]').between([categoria.id, ''], [categoria.id, '￿']).reverse().toArray()
        : [],
    [categoria?.id],
  )
  if (!categoria || !jogos) return null

  async function novo(aoVivo: boolean) {
    setCriando(true)
    try {
      const j = await criarRascunho(categoria!)
      navegar(aoVivo ? `/jogos/${j.id}/aovivo` : `/jogos/${j.id}/editar`)
    } finally {
      setCriando(false)
    }
  }

  const emAndamento = jogos.find((j) => j.rascunho && j.aoVivo && !j.aoVivo.encerrado && j.aoVivo.tempos.length > 0)
  const rascunhos = jogos.filter((j) => j.rascunho && j !== emAndamento)
  const concluidos = jogos.filter((j) => !j.rascunho)
  const v = concluidos.filter((j) => resultado(j) === 'V').length
  const e = concluidos.filter((j) => resultado(j) === 'E').length
  const d = concluidos.length - v - e

  return (
    <div className="space-y-4">
      <Titulo>Jogo ao vivo</Titulo>

      {emAndamento ? (
        <CartaoAoVivo jogo={emAndamento} />
      ) : (
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-lg font-bold">Vai começar um jogo?</p>
          <p className="mt-1 text-sm text-slate-300">
            Cronômetro com acréscimo, placar e o campo: toque numa atleta para registrar gol, assistência, desarme, defesa ou cartão.
            As substituições gravam sozinhas os minutos de cada uma.
          </p>
          <Botao className="mt-4 w-full text-base" onClick={() => void novo(true)} disabled={criando}>
            ▶ Começar jogo ao vivo
          </Botao>
        </div>
      )}
      <button
        type="button"
        className="w-full text-sm font-semibold text-time underline"
        onClick={() => void novo(false)}
        disabled={criando}
      >
        Lançar um jogo que já aconteceu
      </button>

      <h2 className="pt-2 font-bold">Jogos anteriores</h2>
      {concluidos.length > 0 && (
        <p className="text-sm text-slate-600">
          {concluidos.length} jogo(s): <strong className="text-green-700">{v}V</strong> ·{' '}
          <strong className="text-slate-600">{e}E</strong> · <strong className="text-red-700">{d}D</strong>
        </p>
      )}

      {rascunhos.length > 0 && (
        <ul className="space-y-2">
          {rascunhos.map((j) => (
            <li key={j.id} className="flex items-stretch gap-2">
              <Link
                to={j.aoVivo && !j.aoVivo.encerrado ? `/jogos/${j.id}/aovivo` : `/jogos/${j.id}/editar`}
                className="flex flex-1 items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-amber-200"
              >
                <span className="text-xs font-bold uppercase text-amber-700">Rascunho</span>
                <span className="flex-1 truncate font-medium">{j.adversario || 'Sem adversário'}</span>
                <span className="text-sm font-semibold text-amber-800">Continuar ›</span>
              </Link>
              <button
                type="button"
                aria-label={`Apagar rascunho ${j.adversario}`}
                className="rounded-2xl px-3 text-sm font-semibold text-red-700 ring-1 ring-red-200"
                onClick={() => {
                  if (confirm(`Apagar o rascunho${j.adversario ? ` contra ${j.adversario}` : ''}?`)) void apagarJogo(j.id)
                }}
              >
                Apagar
              </button>
            </li>
          ))}
        </ul>
      )}

      {concluidos.length === 0 && rascunhos.length === 0 ? (
        <Vazio>Nenhum jogo lançado no {categoria.nome} ainda.</Vazio>
      ) : concluidos.length === 0 ? null : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
          {concluidos.map((j) => {
            const r = resultado(j)
            return (
              <li key={j.id}>
                <Link to={`/jogos/${j.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${COR_RESULTADO[r]}`}>
                    {r}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{j.adversario}</p>
                    <p className="truncate text-xs text-slate-500">
                      {dataCurta(j.data)} · {MANDO[j.mando]}
                      {j.competicao && ` · ${j.competicao}`}
                    </p>
                  </div>
                  <span className="text-lg font-bold tabular-nums">
                    {j.golsPro} × {j.golsContra}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function CartaoAoVivo({ jogo }: { jogo: Jogo }) {
  const av = jogo.aoVivo!
  const sit = situacao(av)
  const agora = useAgora(sit === 'rodando')
  const r = relogio(av, jogo.duracaoMin, agora)
  return (
    <Link to={`/jogos/${jogo.id}/aovivo`} className="block rounded-2xl bg-slate-900 p-5 text-white">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide">
        <span className="flex items-center gap-2 text-red-300">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
          {sit === 'intervalo' ? 'Intervalo' : av.corrido ? 'Ao vivo' : `Ao vivo · ${r.tempo}º tempo`}
        </span>
        <span className="text-slate-400">{jogo.adversario || 'Adversário'}</span>
      </div>
      <div className="mt-2 flex items-baseline justify-between">
        <span className="text-4xl font-bold tabular-nums">
          {r.texto}
          {r.acrescimo && <span className="ml-1 text-lg text-amber-400">{r.acrescimo}</span>}
        </span>
        <span className="text-3xl font-bold tabular-nums">
          {jogo.golsPro} × {jogo.golsContra}
        </span>
      </div>
      <p className="mt-3 text-right text-sm font-semibold text-amber-300">Voltar ao jogo →</p>
    </Link>
  )
}
