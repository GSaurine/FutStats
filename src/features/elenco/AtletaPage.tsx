import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { PES, POSICOES } from '../../domain/types'
import { Avatar } from '../../ui/Avatar'
import { Folha } from '../../ui/Folha'
import { Botao, Cartao, Vazio } from '../../ui/ui'
import { AtletaForm } from './AtletaForm'
import { AtletaEstatisticas } from './AtletaEstatisticas'

function idade(nascimento: string): number {
  const n = new Date(nascimento + 'T00:00:00')
  const hoje = new Date()
  let anos = hoje.getFullYear() - n.getFullYear()
  if (hoje.getMonth() < n.getMonth() || (hoje.getMonth() === n.getMonth() && hoje.getDate() < n.getDate())) anos--
  return anos
}

export default function AtletaPage() {
  const { atletaId = '' } = useParams()
  const navegar = useNavigate()
  const [editando, setEditando] = useState(false)
  const dados = useLiveQuery(async () => {
    const atleta = await db.atletas.get(atletaId)
    const jogos = await db.participacoes.where('atletaId').equals(atletaId).count()
    return { atleta, jogos }
  }, [atletaId])

  if (!dados) return null
  const { atleta, jogos } = dados
  if (!atleta) return <Vazio>Atleta não encontrada.</Vazio>

  async function alternarAtiva() {
    await db.atletas.update(atleta!.id, { ativa: !atleta!.ativa })
  }

  async function apagar() {
    if (!confirm(`Apagar ${atleta!.nome} de vez? Isso não pode ser desfeito.`)) return
    await db.atletas.delete(atleta!.id)
    navegar('/elenco', { replace: true })
  }

  const detalhes = [
    ['Posição', atleta.posicaoPreferida && POSICOES[atleta.posicaoPreferida]],
    ['Pé dominante', atleta.peDominante && PES[atleta.peDominante]],
    ['Idade', atleta.nascimento && `${idade(atleta.nascimento)} anos`],
  ].filter(([, v]) => v)

  return (
    <div className="space-y-4">
      <Link to="/elenco" className="text-sm font-semibold text-time">
        ← Elenco
      </Link>
      <div className="flex items-center gap-4">
        <Avatar atleta={atleta} tamanho={80} />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{atleta.apelido || atleta.nome}</h1>
          {atleta.apelido && <p className="truncate text-slate-500">{atleta.nome}</p>}
          {!atleta.ativa && <span className="text-xs font-semibold uppercase text-amber-700">Inativa</span>}
        </div>
        {atleta.numero !== undefined && (
          <span className="ml-auto text-4xl font-black text-slate-300">{atleta.numero}</span>
        )}
      </div>

      {detalhes.length > 0 && (
        <Cartao>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {detalhes.map(([rotulo, valor]) => (
              <div key={rotulo as string}>
                <dt className="text-xs text-slate-500">{rotulo}</dt>
                <dd className="font-semibold">{valor}</dd>
              </div>
            ))}
          </dl>
        </Cartao>
      )}

      <AtletaEstatisticas atleta={atleta} />

      <div className="grid grid-cols-2 gap-3">
        <Botao variante="secundario" onClick={() => setEditando(true)}>
          Editar
        </Botao>
        <Botao variante="secundario" onClick={() => void alternarAtiva()}>
          {atleta.ativa ? 'Inativar' : 'Reativar'}
        </Botao>
      </div>
      {jogos === 0 ? (
        <Botao variante="perigo" className="w-full" onClick={() => void apagar()}>
          Apagar atleta
        </Botao>
      ) : (
        <p className="text-center text-xs text-slate-500">
          Atleta com jogos registrados não pode ser apagada, só inativada, para não perder o histórico.
        </p>
      )}

      {editando && (
        <Folha titulo="Editar atleta" aoFechar={() => setEditando(false)}>
          <AtletaForm categoriaId={atleta.categoriaId} atleta={atleta} aoSalvar={() => setEditando(false)} />
        </Folha>
      )}
    </div>
  )
}
