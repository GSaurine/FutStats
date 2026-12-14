/** Desenho do campo na vertical, nas proporções de um campo oficial (68 x 105 m). */
export function Gramado() {
  const linha = { fill: 'none', stroke: 'rgba(255,255,255,0.85)', strokeWidth: 0.4 }
  const faixas = Array.from({ length: 10 }, (_, i) => i)
  return (
    <svg viewBox="0 0 68 105" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect width="68" height="105" fill="#2f8f46" />
      {faixas.map((i) => (i % 2 === 0 ? <rect key={i} y={i * 10.5} width="68" height="10.5" fill="#349a4c" /> : null))}
      <rect x="1.5" y="1.5" width="65" height="102" {...linha} />
      <line x1="1.5" y1="52.5" x2="66.5" y2="52.5" {...linha} />
      <circle cx="34" cy="52.5" r="9.15" {...linha} />
      <circle cx="34" cy="52.5" r="0.6" fill="white" />
      {/* área do adversário (em cima) */}
      <rect x="13.84" y="1.5" width="40.32" height="16.5" {...linha} />
      <rect x="24.84" y="1.5" width="18.32" height="5.5" {...linha} />
      <circle cx="34" cy="12.5" r="0.5" fill="white" />
      <path d="M26.7 18 A9.15 9.15 0 0 0 41.3 18" {...linha} />
      {/* nossa área (embaixo) */}
      <rect x="13.84" y="87" width="40.32" height="16.5" {...linha} />
      <rect x="24.84" y="98" width="18.32" height="5.5" {...linha} />
      <circle cx="34" cy="92.5" r="0.5" fill="white" />
      <path d="M26.7 87 A9.15 9.15 0 0 1 41.3 87" {...linha} />
    </svg>
  )
}
