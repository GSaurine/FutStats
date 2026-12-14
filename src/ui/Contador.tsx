export function Contador({
  rotulo,
  valor,
  aoMudar,
  max = 99,
}: {
  rotulo: string
  valor: number
  aoMudar: (v: number) => void
  max?: number
}) {
  const botao = 'flex h-9 w-9 items-center justify-center rounded-full text-lg font-bold disabled:opacity-30'
  return (
    <div className="flex flex-col items-center">
      <span className="text-xs text-slate-500">{rotulo}</span>
      <div className="mt-0.5 flex items-center gap-1">
        <button
          type="button"
          className={`${botao} bg-slate-100 text-slate-600`}
          disabled={valor <= 0}
          onClick={() => aoMudar(valor - 1)}
          aria-label={`Menos ${rotulo}`}
        >
          −
        </button>
        <span className={`w-6 text-center text-lg font-bold ${valor ? 'text-slate-900' : 'text-slate-300'}`}>{valor}</span>
        <button
          type="button"
          className={`${botao} bg-time/10 text-time`}
          disabled={valor >= max}
          onClick={() => aoMudar(valor + 1)}
          aria-label={`Mais ${rotulo}`}
        >
          +
        </button>
      </div>
    </div>
  )
}
