import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { apagarJogo } from '../../db/jogos'
import { aplicarCampo, noCampoDe, validarLancamento, type Aviso } from '../../domain/jogo'
import { CampoLivre } from '../campo/CampoLivre'
import { Folha } from '../../ui/Folha'
import { Botao, Vazio } from '../../ui/ui'
import { PassoAtletas } from './PassoAtletas'
import { PassoJogo } from './PassoJogo'
import { useLancamento } from './useLancamento'

const PASSOS = ['Jogo', 'Campo', 'Atletas'] as const

export default function LancarJogoPage() {
  const { jogoId = '' } = useParams()
  const [busca, setBusca] = useSearchParams()
  const navegar = useNavigate()
  const passo = Math.min(2, Math.max(0, Number(busca.get('passo') ?? 0)))
  const { dados, salvo, mudarJogo, mudarParts, mudarPart, gravar, descartar } = useLancamento(jogoId)
  const cor = useLiveQuery(async () => (await db.configuracao.get('app'))?.corPrimaria, [])
  const [avisos, setAvisos] = useState<Aviso[] | null>(null)
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set())

  if (dados === undefined) return null
  if (dados === null) return <Vazio>Jogo não encontrado.</Vazio>
  const { jogo, parts, atletas } = dados

  const irPara = (n: number) => {
    setBusca({ passo: String(n) }, { replace: true })
    document.querySelector('main')?.scrollTo(0, 0)
  }

  async function apagar() {
    if (!confirm(`Apagar este jogo${jogo.adversario ? ` contra ${jogo.adversario}` : ''}? Isso não pode ser desfeito.`)) return
    descartar()
    await apagarJogo(jogo.id)
    navegar('/jogos', { replace: true })
  }

  async function concluir(forcar = false) {
    const lista = validarLancamento(jogo, parts, atletas)
    if (lista.length > 0 && !forcar) {
      setAvisos(lista)
      return
    }
    mudarJogo({ rascunho: false })
    await gravar()
    navegar(`/jogos/${jogo.id}`, { replace: true })
  }

  const relacionadas = atletas.filter((a) => parts.some((p) => p.atletaId === a.id))
  const aoVivoAberto = !!jogo.aoVivo && !jogo.aoVivo.encerrado && jogo.aoVivo.tempos.length > 0

  async function irAoVivo() {
    await gravar()
    navegar(`/jogos/${jogo.id}/aovivo`)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to={jogo.rascunho ? '/jogos' : `/jogos/${jogo.id}`} className="text-sm font-semibold text-time">
          ← {jogo.rascunho ? 'Jogos' : 'Resumo'}
        </Link>
        <span className="text-xs text-slate-400">{salvo ? 'Salvo' : 'Salvando…'}</span>
      </div>
      <h1 className="text-xl font-bold">
        {jogo.rascunho ? 'Lançar jogo' : 'Editar jogo'}
        {jogo.adversario && <span className="font-normal text-slate-500"> · {jogo.adversario}</span>}
      </h1>

      {aoVivoAberto && (
        <Link
          to={`/jogos/${jogo.id}/aovivo`}
          className="flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
        >
          <span>Jogo ao vivo em andamento</span>
          <span>Voltar ao jogo →</span>
        </Link>
      )}

      <ol className="grid grid-cols-3 gap-2">
        {PASSOS.map((nome, i) => (
          <li key={nome}>
            <button
              type="button"
              onClick={() => irPara(i)}
              className={`w-full rounded-xl py-2 text-sm font-semibold ${
                i === passo ? 'bg-time text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
              }`}
            >
              {i + 1}. {nome}
            </button>
          </li>
        ))}
      </ol>

      {passo === 0 && (
        <PassoJogo jogo={jogo} parts={parts} atletas={atletas} mudarJogo={mudarJogo} mudarParts={mudarParts} />
      )}
      {passo === 1 &&
        (relacionadas.length === 0 ? (
          <Vazio>Marque as relacionadas no passo 1 para montar o campo.</Vazio>
        ) : (
          <>
            <p className="text-sm text-slate-600">Arraste as titulares para onde jogaram. Quem ficar no banco começou como reserva.</p>
            <CampoLivre
              relacionadas={relacionadas}
              noCampo={noCampoDe(parts)}
              aoMudar={(nc) => mudarParts((ps) => aplicarCampo(ps, nc, jogo.duracaoMin))}
              cor={cor}
            />
            {jogo.rascunho && !jogo.aoVivo?.encerrado && (
              <div className="rounded-2xl bg-slate-900 p-4 text-white">
                <p className="font-semibold">Vai acompanhar o jogo agora?</p>
                <p className="mt-1 text-sm text-slate-300">
                  Use o cronômetro: as substituições gravam sozinhas os minutos de cada atleta, e gols e cartões vão para a linha do tempo.
                </p>
                <Botao className="mt-3 w-full" onClick={() => void irAoVivo()}>
                  ▶ {aoVivoAberto ? 'Voltar ao jogo ao vivo' : 'Jogo ao vivo'}
                </Botao>
              </div>
            )}
          </>
        ))}
      {passo === 2 && (
        <PassoAtletas jogo={jogo} parts={parts} atletas={atletas} mudarPart={mudarPart} destaque={marcadas} />
      )}

      <div className="grid grid-cols-2 gap-3 pt-2">
        {passo > 0 ? (
          <Botao variante="secundario" onClick={() => irPara(passo - 1)}>
            ← Voltar
          </Botao>
        ) : (
          <span />
        )}
        {passo < 2 ? (
          <Botao onClick={() => irPara(passo + 1)}>Próximo →</Botao>
        ) : (
          <Botao onClick={() => void concluir()}>{jogo.rascunho ? 'Concluir' : 'Salvar'}</Botao>
        )}
      </div>

      <button type="button" className="w-full pt-2 text-sm font-semibold text-red-700" onClick={() => void apagar()}>
        Apagar este jogo
      </button>

      {avisos && (
        <Folha titulo="Confira antes de concluir" aoFechar={() => setAvisos(null)}>
          <ul className="mb-4 space-y-2">
            {avisos.map((a, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span aria-hidden>⚠️</span>
                {a.texto}
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-3">
            <Botao
              variante="secundario"
              onClick={() => {
                const ids = avisos.map((a) => a.atletaId).filter((x): x is string => !!x)
                setMarcadas(new Set(ids))
                irPara(ids.length > 0 ? 2 : 0)
                setAvisos(null)
              }}
            >
              Corrigir
            </Botao>
            <Botao
              onClick={() => {
                setAvisos(null)
                void concluir(true)
              }}
            >
              Concluir assim
            </Botao>
          </div>
        </Folha>
      )}
    </div>
  )
}
