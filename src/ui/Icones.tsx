import type { SVGProps } from 'react'

/** Ícones sólidos de uma cor só (usam a cor do texto). */
const base = (props: SVGProps<SVGSVGElement>) => ({
  viewBox: '0 0 24 24',
  width: 24,
  height: 24,
  fill: 'currentColor',
  'aria-hidden': true,
  ...props,
})

export const IconeInicio = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M11.3 2.7a1 1 0 0 1 1.4 0l9 8.5A1 1 0 0 1 21 13h-1.5v7.5a1 1 0 0 1-1 1H15a1 1 0 0 1-1-1V16h-4v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V13H3a1 1 0 0 1-.7-1.8z" />
  </svg>
)

export const IconeJogos = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path
      fillRule="evenodd"
      d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 5.2-3.6 2.6 1.4 4.2h4.4l1.4-4.2z"
    />
  </svg>
)

export const IconeElenco = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="9" cy="7.5" r="3.5" />
    <circle cx="17" cy="8.5" r="2.8" />
    <path d="M2 19.5C2 15.9 5.1 13 9 13s7 2.9 7 6.5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" />
    <path d="M17.5 20.5h3.5a1 1 0 0 0 1-1c0-2.9-2.2-5.2-5-5.4a7.9 7.9 0 0 1 1.5 4.9z" />
  </svg>
)

export const IconeNumeros = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="3" y="12" width="4.5" height="9" rx="1" />
    <rect x="9.75" y="3" width="4.5" height="18" rx="1" />
    <rect x="16.5" y="8" width="4.5" height="13" rx="1" />
  </svg>
)

export const IconeAjustes = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3 5.5h8.2a3 3 0 0 1 5.6 0H21a1 1 0 1 1 0 2h-4.2a3 3 0 0 1-5.6 0H3a1 1 0 0 1 0-2z" />
    <path d="M3 16.5h3.2a3 3 0 0 1 5.6 0H21a1 1 0 1 1 0 2h-9.2a3 3 0 0 1-5.6 0H3a1 1 0 1 1 0-2z" />
  </svg>
)
