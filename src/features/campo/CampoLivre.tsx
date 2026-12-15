import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { limitarPonto, nomeCurto, pontoSugerido, type NoCampo } from '../../domain/campo'
import type { Atleta, Id } from '../../domain/types'
import { useObjectUrl } from '../../ui/useObjectUrl'
import { Gramado } from './Gramado'

interface Arrasto {
  atletaId: Id
  origem: 'campo' | 'banco'
  inicioX: number
  inicioY: number
  x: number
  y: number
  moveu: boolean
}

export interface Soltura {
  atletaId: Id
  origem: 'campo' | 'banco'
  /** true quando foi só um toque, sem arrastar */
  toque: boolean
  /** onde soltou, em % do campo; null quando soltou fora do campo */
  ponto: { x: number; y: number } | null
}

const LIMIAR_ARRASTO = 6 // px antes de um toque virar arrasto

/**
 * Campo livre: as atletas em `noCampo` aparecem onde estão; as outras relacionadas ficam no banco.
 * Arrastar do banco para o campo coloca em jogo, arrastar para fora do campo devolve ao banco,
 * tocar numa atleta do banco coloca ela na linha da posição preferida.
 */
export function CampoLivre({
  relacionadas,
  noCampo,
  aoMudar,
  cor = '#15803d',
  somenteLeitura = false,
  aoTocarAtleta,
  aoSoltar,
  rotuloBanco = 'Banco',
  marcada,
  legenda,
}: {
  relacionadas: Atleta[]
  noCampo: NoCampo[]
  aoMudar?: (noCampo: NoCampo[]) => void
  cor?: string
  /** só mostra o campo, sem banco e sem arrastar */
  somenteLeitura?: boolean
  aoTocarAtleta?: (id: Id) => void
  /** quando dado, quem usa o campo decide o que cada toque ou arrasto faz (jogo ao vivo) */
  aoSoltar?: (s: Soltura) => void
  rotuloBanco?: string
  /** atleta destacada (por exemplo, a escolhida para sair) */
  marcada?: Id
  /** texto pequeno sobre a ficha de cada atleta (por exemplo, minutos jogados) */
  legenda?: Record<Id, string>
}) {
  const campoRef = useRef<HTMLDivElement>(null)
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const arrastoRef = useRef<Arrasto | null>(null)
  const estado = useRef({ noCampo, relacionadas, aoMudar, aoSoltar })
  useLayoutEffect(() => {
    estado.current = { noCampo, relacionadas, aoMudar, aoSoltar }
  })

  const porId = new Map(relacionadas.map((a) => [a.id, a]))
  const emCampo = new Set(noCampo.map((n) => n.atletaId))
  const banco = relacionadas.filter((a) => !emCampo.has(a.id))

  const soltar = useCallback((e: PointerEvent) => {
    const a = arrastoRef.current
    arrastoRef.current = null
    setArrasto(null)
    if (!a) return
    const { noCampo, relacionadas, aoMudar: mudarOriginal, aoSoltar } = estado.current
    if (aoSoltar) {
      const r = campoRef.current?.getBoundingClientRect()
      const dentro = r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      const ponto =
        r && dentro ? limitarPonto({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }) : null
      aoSoltar({ atletaId: a.atletaId, origem: a.origem, toque: !a.moveu, ponto })
      return
    }
    const aoMudar = mudarOriginal ?? (() => {})
    const sem = noCampo.filter((n) => n.atletaId !== a.atletaId)
    if (!a.moveu) {
      // toque simples numa atleta do banco: entra na linha da posição dela
      if (a.origem === 'banco') {
        const posicaoDe = (id: Id) => relacionadas.find((r) => r.id === id)?.posicaoPreferida
        const p = pontoSugerido(posicaoDe(a.atletaId), noCampo, posicaoDe)
        aoMudar([...noCampo, { atletaId: a.atletaId, ...p }])
      }
      return
    }
    const r = campoRef.current?.getBoundingClientRect()
    const dentro = r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    if (r && dentro) {
      const p = limitarPonto({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
      aoMudar([...sem, { atletaId: a.atletaId, ...p }])
    } else if (a.origem === 'campo') {
      aoMudar(sem) // arrastou para fora do campo: volta ao banco
    }
  }, [])

  const mover = useCallback((e: PointerEvent) => {
    const a = arrastoRef.current
    if (!a) return
    const moveu = a.moveu || Math.hypot(e.clientX - a.inicioX, e.clientY - a.inicioY) > LIMIAR_ARRASTO
    const novo = { ...a, x: e.clientX, y: e.clientY, moveu }
    arrastoRef.current = novo
    setArrasto(novo)
  }, [])

  useEffect(() => {
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    return () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [mover, soltar])

  function iniciar(e: ReactPointerEvent, atletaId: Id, origem: Arrasto['origem']) {
    if (e.button !== 0) return
    e.preventDefault()
    const a = { atletaId, origem, inicioX: e.clientX, inicioY: e.clientY, x: e.clientX, y: e.clientY, moveu: false }
    arrastoRef.current = a
    setArrasto(a)
  }

  const arrastando = arrasto?.moveu ? porId.get(arrasto.atletaId) : undefined

  return (
    <div className="select-none">
      <div
        ref={campoRef}
        className="relative mx-auto overflow-hidden rounded-xl shadow-inner"
        style={{ aspectRatio: '68 / 105', width: `min(100%, calc(${somenteLeitura ? 48 : 55}vh * 68 / 105))` }}
      >
        <Gramado />
        {noCampo.map((n) => {
          const atleta = porId.get(n.atletaId)
          if (!atleta) return null
          const escondida = arrasto?.moveu && arrasto.atletaId === n.atletaId
          return (
            <div
              key={n.atletaId}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${n.x}%`, top: `${n.y}%`, opacity: escondida ? 0.25 : 1 }}
            >
              <Ficha
                atleta={atleta}
                cor={cor}
                marcada={marcada === n.atletaId}
                legenda={legenda?.[n.atletaId]}
                aoTocar={somenteLeitura ? (aoTocarAtleta ? () => aoTocarAtleta(n.atletaId) : undefined) : (e) => iniciar(e, n.atletaId, 'campo')}
                claro
              />
            </div>
          )
        })}
        {noCampo.length === 0 && !somenteLeitura && (
          <p className="absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-xl bg-black/35 p-3 text-center text-sm text-white">
            Arraste as atletas do banco para onde elas jogaram, ou toque numa delas.
          </p>
        )}
      </div>

      {!somenteLeitura && (
      <div className="mt-3">
        <p className="mb-2 text-sm font-semibold text-slate-600">
          {rotuloBanco} <span className="font-normal text-slate-400">({banco.length})</span>
          <span className="ml-2 font-normal text-slate-400">· {noCampo.length} em campo</span>
        </p>
        <div className="flex min-h-16 flex-wrap gap-x-2 gap-y-3 rounded-xl bg-slate-100 p-3">
          {banco.length === 0 ? (
            <p className="self-center text-sm text-slate-400">Todas as relacionadas estão em campo.</p>
          ) : (
            banco.map((a) => (
              <div key={a.id} style={{ opacity: arrasto?.moveu && arrasto.atletaId === a.id ? 0.25 : 1 }}>
                <Ficha atleta={a} cor={cor} marcada={marcada === a.id} legenda={legenda?.[a.id]} aoTocar={(e) => iniciar(e, a.id, 'banco')} />
              </div>
            ))
          )}
        </div>
      </div>
      )}

      {arrastando && arrasto && (
        <div
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-1/2 scale-125"
          style={{ left: arrasto.x, top: arrasto.y }}
        >
          <Ficha atleta={arrastando} cor={cor} claro />
        </div>
      )}
    </div>
  )
}

function Ficha({
  atleta,
  cor,
  aoTocar,
  claro = false,
  marcada = false,
  legenda,
}: {
  atleta: Atleta
  cor: string
  aoTocar?: (e: ReactPointerEvent) => void
  claro?: boolean
  marcada?: boolean
  legenda?: string
}) {
  const foto = useObjectUrl(atleta.foto)
  return (
    <div
      className="relative flex w-14 cursor-grab touch-none flex-col items-center active:cursor-grabbing"
      onPointerDown={aoTocar}
      role="button"
      aria-label={atleta.nome}
    >
      {legenda && (
        <span className="absolute -right-0.5 -top-1.5 z-10 rounded-full bg-slate-900 px-1.5 text-[10px] font-bold leading-4 text-white tabular-nums">
          {legenda}
        </span>
      )}
      <span
        className={`flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 text-sm font-bold text-white shadow-md ${
          marcada ? 'border-amber-300 ring-4 ring-amber-400' : 'border-white'
        }`}
        style={{ backgroundColor: cor }}
      >
        {foto ? <img src={foto} alt="" className="h-full w-full object-cover" draggable={false} /> : (atleta.numero ?? '')}
      </span>
      <span
        className={`mt-0.5 max-w-full truncate rounded px-1 text-[11px] font-semibold leading-tight ${
          claro ? 'bg-black/45 text-white' : 'text-slate-700'
        }`}
      >
        {foto && atleta.numero !== undefined ? `${atleta.numero} ` : ''}
        {nomeCurto(atleta)}
      </span>
    </div>
  )
}
