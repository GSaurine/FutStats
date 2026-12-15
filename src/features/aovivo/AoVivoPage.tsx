import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { apagarJogo } from '../../db/jogos'
import {
  definirAcrescimo, desfazerUltimo, emCampo, encerrarJogo, minutoNoRelogio, minutosAteAgora, encerrarTempo, iniciarTempo, maisPerto, minutoRegistro, moverNoCampo, novoAoVivo,
  registrarLance, relogio, situacao, type Pedido,
} from '../../domain/aoVivo'
import { pontoSugerido, nomeCurto, type NoCampo } from '../../domain/campo'
import { aplicarCampo } from '../../domain/jogo'
import type { Atleta, Id, Participacao } from '../../domain/types'
import { CampoLivre, type Soltura } from '../campo/CampoLivre'
import { useLancamento } from '../jogos/useLancamento'
import { Avatar } from '../../ui/Avatar'
import { Contador } from '../../ui/Contador'
import { Folha } from '../../ui/Folha'
import { Botao, Campo, Entrada, Vazio } from '../../ui/ui'
import { LinhaDoTempo } from './LinhaDoTempo'
import { textoDoLance } from './textoDoLance'
import { useAgora, useTelaAcesa } from './hooks'

type Painel =
  | { tipo: 'atleta'; id: Id }
  | { tipo: 'entrar'; id: Id }
  | { tipo: 'sub'; sai?: Id }
  | { tipo: 'gol'; autor?: Id | null }
  | { tipo: 'confirmar'; acao: 'fimTempo' | 'encerrar' }
  | { tipo: 'acrescimo' }

export default function AoVivoPage() {
  const { jogoId = '' } = useParams()
  const navegar = useNavigate()
  const { dados, salvo, mudarJogo, mudarTudo, mudarPart, gravar, descartar } = useLancamento(jogoId)
  const config = useLiveQuery(() => db.configuracao.get('app'), [])
  const [painel, setPainel] = useState<Painel | null>(null)
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null)

  const av = dados?.jogo.aoVivo
  const sit = av ? situacao(av) : 'antes'
  const agora = useAgora(sit === 'rodando')
  useTelaAcesa(sit === 'rodando' || sit === 'intervalo')

  // cria o estado ao vivo a partir do campo montado no passo 2
  useEffect(() => {
    if (dados && !dados.jogo.aoVivo) mudarTudo(({ jogo, parts }) => ({ jogo: { ...jogo, aoVivo: novoAoVivo(parts) }, parts }))
  }, [dados, mudarTudo])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 5000)
    return () => clearTimeout(t)
  }, [aviso])

  if (dados === undefined) return null
  if (dados === null) return <Vazio>Jogo não encontrado.</Vazio>
  const { jogo, parts, atletas } = dados
  if (!av) return null

  const porId = new Map(atletas.map((a) => [a.id, a]))
  const partDe = (id: Id) => parts.find((p) => p.atletaId === id)
  const nome = (id: Id | undefined) => {
    const a = id ? porId.get(id) : undefined
    return a ? nomeCurto(a) : '?'
  }
  const relacionadas = atletas.filter((a) => parts.some((p) => p.atletaId === a.id))
  const noCampo: NoCampo[] = Object.entries(av.posicoes).map(([atletaId, p]) => ({ atletaId, ...p }))
  const emCampoIds = noCampo.map((n) => n.atletaId)
  // expulsas não podem voltar: ficam fora do banco
  const banco = relacionadas.filter((a) => !av.posicoes[a.id] && !partDe(a.id)?.vermelho)
  const doCampo = emCampoIds.map((id) => porId.get(id)).filter((a): a is Atleta => !!a)
  const minutoAgora = minutoRegistro(av, agora)
  const r = relogio(av, jogo.duracaoMin, agora)
  const jogando = sit === 'rodando' || sit === 'intervalo'

  function lance(pedido: Pedido) {
    let texto = ''
    mudarTudo(({ jogo, parts }) => {
      const novo = registrarLance(jogo, parts, pedido, Date.now())
      const l = novo.jogo.aoVivo!.lances.at(-1)!
      texto = `${minutoNoRelogio(novo.jogo.aoVivo!, l, jogo.duracaoMin)} · ${textoDoLance(l, nome)}`
      return novo
    })
    setAviso({ texto, n: Date.now() })
    setPainel(null)
  }

  function desfazer() {
    mudarTudo(({ jogo, parts }) => desfazerUltimo(jogo, parts))
    setAviso(null)
  }

  /** Antes do apito: o campo funciona como no passo 2 (monta o time inicial). */
  function mudarEscalacao(nc: NoCampo[]) {
    mudarTudo(({ jogo, parts }) => ({
      jogo: { ...jogo, aoVivo: { ...jogo.aoVivo!, posicoes: Object.fromEntries(nc.map((n) => [n.atletaId, { x: n.x, y: n.y }])) } },
      parts: aplicarCampo(parts, nc, jogo.duracaoMin),
    }))
  }

  function aoSoltar(s: Soltura) {
    if (s.toque) {
      setPainel(s.origem === 'campo' ? { tipo: 'atleta', id: s.atletaId } : { tipo: 'entrar', id: s.atletaId })
      return
    }
    if (s.origem === 'banco') {
      if (!s.ponto) return
      const alvo = maisPerto(av!.posicoes, s.ponto.x, s.ponto.y)
      lance(alvo ? { tipo: 'SUB', atletaId: alvo, outraId: s.atletaId } : { tipo: 'ENTRADA', outraId: s.atletaId, ponto: s.ponto })
    } else if (s.ponto) {
      const { x, y } = s.ponto
      mudarTudo(({ jogo, parts }) => ({ jogo: moverNoCampo(jogo, s.atletaId, x, y), parts }))
    } else {
      lance({ tipo: 'SAIDA', atletaId: s.atletaId })
    }
  }

  function apito() {
    if (sit === 'antes' || sit === 'intervalo') {
      mudarTudo(({ jogo, parts }) => iniciarTempo(jogo, parts, Date.now()))
    } else if (sit === 'rodando') {
      setPainel({ tipo: 'confirmar', acao: av!.corrido || av!.tempos.length >= 2 ? 'encerrar' : 'fimTempo' })
    }
  }

  async function apagar() {
    if (!confirm(`Apagar este jogo${jogo.adversario ? ` contra ${jogo.adversario}` : ''}? Isso não pode ser desfeito.`)) return
    descartar()
    await apagarJogo(jogo.id)
    navegar('/jogos', { replace: true })
  }

  async function confirmar(acao: 'fimTempo' | 'encerrar') {
    setPainel(null)
    if (acao === 'fimTempo') {
      mudarTudo(({ jogo, parts }) => ({ jogo: encerrarTempo(jogo, Date.now()), parts }))
      return
    }
    mudarTudo(({ jogo, parts }) => encerrarJogo(jogo, parts, Date.now()))
    await gravar()
    navegar(`/jogos/${jogo.id}/editar?passo=2`, { replace: true })
  }

  const entrarSemTirar = (id: Id) => {
    const posicaoDe = (x: Id) => porId.get(x)?.posicaoPreferida
    lance({ tipo: 'ENTRADA', outraId: id, ponto: pontoSugerido(posicaoDe(id), noCampo, posicaoDe) })
  }

  const textoApito =
    sit === 'antes'
      ? av.corrido
        ? '▶ Iniciar jogo'
        : '▶ Iniciar 1º tempo'
      : sit === 'intervalo'
        ? `▶ Iniciar ${av.tempos.length + 1}º tempo`
        : av.corrido || av.tempos.length >= 2
          ? 'Encerrar jogo'
          : 'Fim do 1º tempo'

  // minutos de cada atleta até agora, somando todas as vezes que entrou
  const legenda: Record<Id, string> = {}
  if (sit !== 'antes') for (const p of parts) if (p.periodos?.length) legenda[p.atletaId] = `${minutosAteAgora(p, minutoAgora)}'`

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/jogos" className="text-sm font-semibold text-time">
          ← Jogos
        </Link>
        <Link to={`/jogos/${jogo.id}/editar?passo=0`} className="text-sm font-semibold text-slate-500">
          Dados do jogo
        </Link>
        <span className="text-xs text-slate-400">{salvo ? 'Salvo' : 'Salvando…'}</span>
      </div>

      {/* placar e cronômetro */}
      <div className="rounded-2xl bg-slate-900 p-4 text-white">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-400">
          <span>
            {sit === 'antes'
              ? 'Antes do jogo'
              : sit === 'intervalo'
                ? 'Intervalo'
                : sit === 'encerrado'
                  ? 'Encerrado'
                  : av.corrido
                    ? 'Relógio corrido'
                    : `${r.tempo}º tempo`}
          </span>
          <span>{jogo.duracaoMin} min</span>
        </div>
        <div className="mt-1 flex items-baseline justify-center gap-2" aria-label="Cronômetro">
          <span className="text-5xl font-bold tabular-nums">{r.texto}</span>
          {r.acrescimo && (
            <span className={`text-xl font-bold tabular-nums ${r.passouDoAcrescimo ? 'text-red-400' : 'text-amber-400'}`}>
              {r.acrescimo}
            </span>
          )}
        </div>
        {sit !== 'antes' && !av.corrido && (
          <div className="mt-1 flex items-center justify-center gap-3 text-xs text-slate-300">
            <span>
              Decorrido no tempo <strong className="tabular-nums text-white">{r.decorrido}</strong>
            </span>
            <span>·</span>
            <span>
              No jogo <strong className="tabular-nums text-white">{r.total}</strong>
            </span>
          </div>
        )}
        {(sit === 'rodando' || r.anunciado) && (
          <div className="mt-2 flex justify-center">
            <button
              type="button"
              disabled={sit !== 'rodando'}
              onClick={() => setPainel({ tipo: 'acrescimo' })}
              className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
                r.passouDoAcrescimo
                  ? 'bg-red-500/20 text-red-200 ring-red-400'
                  : r.anunciado
                    ? 'bg-amber-400/15 text-amber-200 ring-amber-400'
                    : 'text-slate-300 ring-slate-600'
              }`}
            >
              {r.anunciado
                ? `Acréscimo +${r.anunciado} min${r.passouDoAcrescimo ? ' · acabou' : ''}`
                : '+ Acréscimo'}
            </button>
          </div>
        )}
        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
          <span className="truncate text-sm font-semibold">{config?.nomeTime || 'Nós'}</span>
          <span className="text-3xl font-bold tabular-nums" aria-label="Placar">
            {jogo.golsPro} × {jogo.golsContra}
          </span>
          <span className="truncate text-sm font-semibold">{jogo.adversario || 'Adversário'}</span>
        </div>
      </div>

      {sit === 'encerrado' ? (
        <Botao className="w-full" onClick={() => navegar(`/jogos/${jogo.id}/editar?passo=2`)}>
          Notas e conferência →
        </Botao>
      ) : (
        <Botao
          className="w-full text-base"
          variante={sit === 'rodando' ? 'secundario' : 'primario'}
          disabled={sit === 'antes' && noCampo.length === 0}
          onClick={apito}
        >
          {textoApito}
        </Botao>
      )}
      {sit === 'intervalo' && (
        <button type="button" className="w-full text-sm font-semibold text-slate-500 underline" onClick={() => setPainel({ tipo: 'confirmar', acao: 'encerrar' })}>
          Encerrar o jogo aqui
        </button>
      )}

      {jogando && (
        <div className="grid grid-cols-3 gap-2">
          <Botao onClick={() => setPainel({ tipo: 'gol' })}>Gol nosso</Botao>
          <Botao variante="secundario" onClick={() => lance({ tipo: 'GOL_SOFRIDO' })}>
            Gol deles
          </Botao>
          <Botao variante="secundario" onClick={() => setPainel({ tipo: 'sub' })}>
            Substituição
          </Botao>
        </div>
      )}

      <p className="text-sm text-slate-600">
        {sit === 'antes'
          ? 'Monte quem começa em campo e toque em Iniciar quando o jogo começar.'
          : jogando
            ? 'Arraste uma atleta para fora do campo para tirar e do banco para o campo para colocar (em cima de alguém faz a troca). Os minutos somam cada vez que ela volta. Toque numa atleta para gol, assistência, desarme, defesa ou cartão.'
            : 'Jogo encerrado. Confira os minutos e dê as notas no lançamento.'}
      </p>

      {sit === 'antes' && (
        <div className="grid grid-cols-[1fr_6rem] gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <div className="col-span-2">
            <span className="mb-1 block text-sm font-medium text-slate-700">Relógio</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                [true, 'Corrido'],
                [false, 'Dois tempos'],
              ].map(([valor, rotulo]) => (
                <Botao
                  key={String(valor)}
                  variante={!!av.corrido === valor ? 'primario' : 'secundario'}
                  onClick={() => mudarJogo({ aoVivo: { ...av, corrido: valor as boolean } })}
                >
                  {rotulo as string}
                </Botao>
              ))}
            </div>
          </div>
          <Campo rotulo="Adversário">
            <Entrada value={jogo.adversario} onChange={(e) => mudarJogo({ adversario: e.target.value })} placeholder="Nome do time" />
          </Campo>
          <Campo rotulo="Duração (min)">
            <Entrada
              type="number"
              inputMode="numeric"
              value={jogo.duracaoMin}
              onChange={(e) => mudarJogo({ duracaoMin: Math.max(1, Math.min(120, Number(e.target.value) || 1)) })}
            />
          </Campo>
        </div>
      )}

      {sit === 'antes' ? (
        <CampoLivre relacionadas={relacionadas} noCampo={noCampo} aoMudar={mudarEscalacao} cor={config?.corPrimaria} />
      ) : (
        <CampoLivre
          relacionadas={relacionadas.filter((a) => av.posicoes[a.id] || banco.includes(a))}
          noCampo={noCampo}
          cor={config?.corPrimaria}
          somenteLeitura={sit === 'encerrado'}
          aoSoltar={aoSoltar}
          legenda={legenda}
          rotuloBanco="Banco"
          marcada={painel?.tipo === 'sub' ? painel.sai : undefined}
        />
      )}

      {sit !== 'antes' && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-bold">Linha do tempo</h2>
            {av.lances.length > 0 && sit !== 'encerrado' && (
              <button type="button" className="text-sm font-semibold text-time" onClick={desfazer}>
                ↶ Desfazer último
              </button>
            )}
          </div>
          <LinhaDoTempo aoVivo={av} duracaoMin={jogo.duracaoMin} nome={nome} />
        </section>
      )}

      <button type="button" className="w-full pt-4 text-sm font-semibold text-red-700" onClick={() => void apagar()}>
        Apagar este jogo
      </button>

      {aviso && (
        <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-10 mx-auto flex max-w-xl items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
          <span className="min-w-0 flex-1">{aviso.texto}</span>
          <button type="button" className="font-semibold text-amber-300" onClick={desfazer}>
            Desfazer
          </button>
        </div>
      )}

      {painel?.tipo === 'atleta' && (
        <PainelAtleta
          atleta={porId.get(painel.id)!}
          p={partDe(painel.id)!}
          minutoAgora={minutoAgora}
          fechar={() => setPainel(null)}
          lance={lance}
          gol={() => setPainel({ tipo: 'gol', autor: painel.id })}
          substituir={() => setPainel({ tipo: 'sub', sai: painel.id })}
          mudar={(fn) => mudarPart(painel.id, fn)}
        />
      )}

      {painel?.tipo === 'entrar' && (
        <Folha titulo={`${nome(painel.id)} entra no lugar de`} aoFechar={() => setPainel(null)}>
          <ListaDeAtletas atletas={doCampo} escolher={(id) => lance({ tipo: 'SUB', atletaId: id, outraId: painel.id })} />
          <Botao variante="secundario" className="mt-3 w-full" onClick={() => entrarSemTirar(painel.id)}>
            Entrar sem tirar ninguém
          </Botao>
        </Folha>
      )}

      {painel?.tipo === 'sub' &&
        (painel.sai === undefined ? (
          <Folha titulo="Quem sai?" aoFechar={() => setPainel(null)}>
            <ListaDeAtletas atletas={doCampo} escolher={(id) => setPainel({ tipo: 'sub', sai: id })} />
          </Folha>
        ) : (
          <Folha titulo={`Quem entra no lugar de ${nome(painel.sai)}?`} aoFechar={() => setPainel(null)}>
            {banco.length === 0 ? (
              <p className="text-sm text-slate-500">Não há ninguém no banco.</p>
            ) : (
              <ListaDeAtletas atletas={banco} escolher={(id) => lance({ tipo: 'SUB', atletaId: painel.sai, outraId: id })} />
            )}
            <Botao variante="secundario" className="mt-3 w-full" onClick={() => lance({ tipo: 'SAIDA', atletaId: painel.sai })}>
              Só sair, sem substituta
            </Botao>
          </Folha>
        ))}

      {painel?.tipo === 'gol' &&
        (painel.autor === undefined ? (
          <Folha titulo="Gol! Quem marcou?" aoFechar={() => setPainel(null)}>
            <ListaDeAtletas atletas={doCampo} escolher={(id) => setPainel({ tipo: 'gol', autor: id })} />
            <Botao variante="secundario" className="mt-3 w-full" onClick={() => lance({ tipo: 'GOL' })}>
              Gol contra do adversário
            </Botao>
          </Folha>
        ) : (
          <Folha titulo={`Gol de ${nome(painel.autor ?? undefined)}. Assistência?`} aoFechar={() => setPainel(null)}>
            <ListaDeAtletas
              atletas={doCampo.filter((a) => a.id !== painel.autor)}
              escolher={(id) => lance({ tipo: 'GOL', atletaId: painel.autor ?? undefined, outraId: id })}
            />
            <Botao className="mt-3 w-full" onClick={() => lance({ tipo: 'GOL', atletaId: painel.autor ?? undefined })}>
              Sem assistência
            </Botao>
          </Folha>
        ))}

      {painel?.tipo === 'acrescimo' && (
        <Folha titulo="Acréscimo anunciado" aoFechar={() => setPainel(null)}>
          <p className="mb-3 text-sm text-slate-600">
            Quantos minutos o árbitro deu no {r.tempo}º tempo? O relógio avisa quando acabar. Os minutos jogados contam o tempo real.
          </p>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((m) => (
              <Botao
                key={m}
                variante={r.anunciado === m ? 'primario' : 'secundario'}
                onClick={() => {
                  mudarTudo(({ jogo, parts }) => ({ jogo: definirAcrescimo(jogo, m), parts }))
                  setPainel(null)
                }}
              >
                +{m}
              </Botao>
            ))}
          </div>
          {r.anunciado && (
            <Botao
              variante="secundario"
              className="mt-3 w-full"
              onClick={() => {
                mudarTudo(({ jogo, parts }) => ({ jogo: definirAcrescimo(jogo, 0), parts }))
                setPainel(null)
              }}
            >
              Tirar acréscimo
            </Botao>
          )}
        </Folha>
      )}

      {painel?.tipo === 'confirmar' && (
        <Folha titulo={painel.acao === 'encerrar' ? 'Encerrar o jogo?' : 'Fim do 1º tempo?'} aoFechar={() => setPainel(null)}>
          <p className="mb-4 text-sm text-slate-600">
            {painel.acao === 'encerrar'
              ? 'O cronômetro para e os minutos de quem está em campo são fechados. Depois você confere tudo e dá as notas.'
              : 'O cronômetro para até você iniciar o 2º tempo. Substituições no intervalo contam no minuto em que o tempo acabou.'}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Botao variante="secundario" onClick={() => setPainel(null)}>
              Voltar
            </Botao>
            <Botao onClick={() => void confirmar(painel.acao)}>{painel.acao === 'encerrar' ? 'Encerrar' : 'Fim do tempo'}</Botao>
          </div>
        </Folha>
      )}
    </div>
  )
}

function ListaDeAtletas({ atletas, escolher }: { atletas: Atleta[]; escolher: (id: Id) => void }) {
  if (atletas.length === 0) return <p className="text-sm text-slate-500">Ninguém em campo.</p>
  return (
    <ul className="grid grid-cols-2 gap-2">
      {atletas.map((a) => (
        <li key={a.id}>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-xl p-2 text-left ring-1 ring-slate-200 active:bg-slate-100"
            onClick={() => escolher(a.id)}
          >
            <Avatar atleta={a} tamanho={32} />
            <span className="min-w-0 truncate text-sm font-semibold">
              {a.numero !== undefined && <span className="text-slate-400">{a.numero} </span>}
              {nomeCurto(a)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function PainelAtleta({
  atleta,
  p,
  minutoAgora,
  fechar,
  lance,
  gol,
  substituir,
  mudar,
}: {
  atleta: Atleta
  p: Participacao
  minutoAgora: number
  fechar: () => void
  lance: (pedido: Pedido) => void
  gol: () => void
  substituir: () => void
  mudar: (fn: (p: Participacao) => Participacao) => void
}) {
  const id = atleta.id
  return (
    <Folha titulo={atleta.apelido || atleta.nome} aoFechar={fechar}>
      <p className="-mt-2 mb-4 text-sm text-slate-500">
        {emCampo(p) ? 'Em campo' : 'Fora de campo'} · {minutosAteAgora(p, minutoAgora)} min jogados
        {p.gols > 0 && ` · ${p.gols} gol(s)`}
        {p.amarelos > 0 && ` · ${p.amarelos} amarelo`}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Botao onClick={gol}>Gol</Botao>
        <Botao variante="secundario" onClick={substituir}>
          Substituir
        </Botao>
        <Botao variante="secundario" onClick={() => lance({ tipo: 'AMARELO', atletaId: id })}>
          <span className="mr-1.5 inline-block h-4 w-3 rounded-sm bg-yellow-400 align-middle" />
          Amarelo
        </Botao>
        <Botao variante="secundario" onClick={() => lance({ tipo: 'VERMELHO', atletaId: id })}>
          <span className="mr-1.5 inline-block h-4 w-3 rounded-sm bg-red-600 align-middle" />
          Vermelho
        </Botao>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-y-3 border-t border-slate-100 pt-4">
        <Contador rotulo="Assistências" valor={p.assistencias} aoMudar={(v) => mudar((x) => ({ ...x, assistencias: v }))} />
        <Contador rotulo="Desarmes" valor={p.desarmes} aoMudar={(v) => mudar((x) => ({ ...x, desarmes: v }))} />
        <Contador rotulo="Defesas" valor={p.defesas} aoMudar={(v) => mudar((x) => ({ ...x, defesas: v }))} />
      </div>
      <button type="button" className="mt-4 w-full text-sm font-semibold text-slate-500 underline" onClick={() => lance({ tipo: 'SAIDA', atletaId: id })}>
        Tirar do campo sem substituta
      </button>
    </Folha>
  )
}
