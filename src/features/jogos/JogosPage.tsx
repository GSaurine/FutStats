import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { criarRascunho } from '../../db/jogos'
import { resultado } from '../../domain/jogo'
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

  async function novo() {
    setCriando(true)
    try {
      const j = await criarRascunho(categoria!)
      navegar(`/jogos/${j.id}/editar`)
    } finally {
      setCriando(false)
    }
  }

  const rascunhos = jogos.filter((j) => j.rascunho)
  const concluidos = jogos.filter((j) => !j.rascunho)
  const v = concluidos.filter((j) => resultado(j) === 'V').length
  const e = concluidos.filter((j) => resultado(j) === 'E').length
  const d = concluidos.length - v - e

  return (
    <div className="space-y-4">
      <Titulo
        acao={
          <Botao onClick={() => void novo()} disabled={criando}>
            + Novo jogo
          </Botao>
        }
      >
        Jogos
      </Titulo>

      {concluidos.length > 0 && (
        <p className="text-sm text-slate-600">
          {concluidos.length} jogo(s): <strong className="text-green-700">{v}V</strong> ·{' '}
          <strong className="text-slate-600">{e}E</strong> · <strong className="text-red-700">{d}D</strong>
        </p>
      )}

      {rascunhos.length > 0 && (
        <ul className="space-y-2">
          {rascunhos.map((j) => (
            <li key={j.id}>
              <Link
                to={j.aoVivo && !j.aoVivo.encerrado ? `/jogos/${j.id}/aovivo` : `/jogos/${j.id}/editar`}
                className="flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-amber-200"
              >
                <span className="text-xs font-bold uppercase text-amber-700">Rascunho</span>
                <span className="flex-1 truncate font-medium">{j.adversario || 'Sem adversário'}</span>
                <span className="text-sm font-semibold text-amber-800">Continuar ›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {concluidos.length === 0 && rascunhos.length === 0 ? (
        <Vazio>Nenhum jogo lançado no {categoria.nome}. Depois da partida, toque em “+ Novo jogo”.</Vazio>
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
