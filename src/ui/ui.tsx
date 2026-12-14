import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

export function Botao({
  variante = 'primario',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primario' | 'secundario' | 'perigo' }) {
  const estilos = {
    primario: 'bg-time text-white active:bg-time-escuro',
    secundario: 'bg-white text-slate-800 ring-1 ring-slate-300 active:bg-slate-100',
    perigo: 'bg-white text-red-700 ring-1 ring-red-300 active:bg-red-50',
  }
  return (
    <button
      type="button"
      className={`min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${estilos[variante]} ${className}`}
      {...props}
    />
  )
}

export function Cartao({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>
}

export function Titulo({ children, acao }: { children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h1 className="text-xl font-bold">{children}</h1>
      {acao}
    </div>
  )
}

export function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-600">{rotulo}</span>
      {children}
    </label>
  )
}

const estiloEntrada =
  'w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-time focus:ring-2 focus:ring-time/30'

export function Entrada(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={estiloEntrada} {...props} />
}

export function Selecao(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={estiloEntrada} {...props} />
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-slate-500">{children}</p>
}

export function EmBreve({ titulo, fase, texto }: { titulo: string; fase: number; texto: string }) {
  return (
    <>
      <Titulo>{titulo}</Titulo>
      <Vazio>
        {texto}
        <br />
        <span className="mt-2 inline-block text-xs text-slate-400">Chega na fase {fase}.</span>
      </Vazio>
    </>
  )
}
