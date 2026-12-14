import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { POSICOES, type Atleta } from '../../domain/types'
import { useCategoriaAtiva } from '../../app/useCategoriaAtiva'
import { Avatar } from '../../ui/Avatar'
import { Folha } from '../../ui/Folha'
import { Botao, Titulo, Vazio } from '../../ui/ui'
import { AtletaForm } from './AtletaForm'

const ordemPosicao = { GOL: 0, DEF: 1, MEI: 2, ATA: 3 }

function ordenarElenco(a: Atleta, b: Atleta) {
  const pa = a.posicaoPreferida ? ordemPosicao[a.posicaoPreferida] : 9
  const pb = b.posicaoPreferida ? ordemPosicao[b.posicaoPreferida] : 9
  return pa - pb || (a.numero ?? 999) - (b.numero ?? 999) || a.nome.localeCompare(b.nome)
}

export default function ElencoPage() {
  const categoria = useCategoriaAtiva()
  const [novo, setNovo] = useState(false)
  const [verInativas, setVerInativas] = useState(false)
  const atletas = useLiveQuery(
    () => (categoria ? db.atletas.where('categoriaId').equals(categoria.id).toArray() : []),
    [categoria?.id],
  )
  if (!categoria || !atletas) return null

  const ativas = atletas.filter((a) => a.ativa).sort(ordenarElenco)
  const inativas = atletas.filter((a) => !a.ativa).sort(ordenarElenco)

  return (
    <>
      <Titulo acao={<Botao onClick={() => setNovo(true)}>+ Atleta</Botao>}>
        Elenco <span className="text-base font-normal text-slate-500">({ativas.length})</span>
      </Titulo>

      {ativas.length === 0 ? (
        <Vazio>Nenhuma atleta no elenco do {categoria.nome} ainda. Toque em “+ Atleta” para começar.</Vazio>
      ) : (
        <ListaAtletas atletas={ativas} />
      )}

      {inativas.length > 0 && (
        <div className="mt-6">
          <button type="button" className="text-sm font-semibold text-slate-500" onClick={() => setVerInativas(!verInativas)}>
            {verInativas ? '▾' : '▸'} Inativas ({inativas.length})
          </button>
          {verInativas && (
            <div className="mt-2 opacity-60">
              <ListaAtletas atletas={inativas} />
            </div>
          )}
        </div>
      )}

      {novo && (
        <Folha titulo="Nova atleta" aoFechar={() => setNovo(false)}>
          <AtletaForm categoriaId={categoria.id} aoSalvar={() => setNovo(false)} />
        </Folha>
      )}
    </>
  )
}

function ListaAtletas({ atletas }: { atletas: Atleta[] }) {
  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
      {atletas.map((a) => (
        <li key={a.id}>
          <Link to={`/elenco/${a.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
            <Avatar atleta={a} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{a.apelido || a.nome}</p>
              <p className="truncate text-sm text-slate-500">
                {[a.apelido ? a.nome : null, a.posicaoPreferida ? POSICOES[a.posicaoPreferida] : null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            {a.numero !== undefined && <span className="text-lg font-bold text-slate-400">{a.numero}</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}
