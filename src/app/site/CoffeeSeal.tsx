import { useId } from 'react'

// Stempel cangkir untuk penutup halaman dan navigasi kecil.
export function CoffeeSeal() {
  const id = useId()
  return <svg className="coffee-seal" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <defs>
      <path id={id + 'top'} d="M22 100a78 78 0 1 1 156 0" />
      <path id={id + 'base'} d="M11 100a89 89 0 0 0 178 0" />
    </defs>
    <circle cx="100" cy="100" r="99" fill="currentColor"/>
    <g fill="var(--stamp-ink)">
      <text><textPath href={'#' + id + 'top'} startOffset="50%" textAnchor="middle">WARKOP ANTHENG</textPath></text>
      <text><textPath href={'#' + id + 'base'} startOffset="50%" textAnchor="middle">SENGON • JOMBANG</textPath></text>
      <path d="M16 90l2.4 7.7 6.9 2.3-6.9 2.4L16 110l-2.4-7.6L7 100l6.6-2.3zM184 90l2.4 7.7 6.9 2.3-6.9 2.4L184 110l-2.4-7.6L175 100l6.6-2.3z" />
    </g>
    <g fill="none" stroke="var(--stamp-ink)" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="100" cy="100" r="95" />
      <circle cx="100" cy="100" r="69" />
      <g className="cup-print">
        <path d="M65 122c-43 9-16 29 33 29 51 0 79-22 35-29M57 131q13 12 43 11t40-12M58 90q0 45 39 46c25 0 38-14 38-46" />
        <path d="M135 97c17-12 25-2 17 11-4 6-14 11-24 10M135 103c12-9 18-1-3 8" />
        <ellipse cx="96.5" cy="90" rx="38.5" ry="9"/>
        <path d="M68 94q26-10 58 0M75 112q5 12 17 14" />
        <path className="cup-steam" d="M81 74c-12-14 10-15 3-25M96 74c-11-14 17-19 6-34M111 74c-6-9 11-13 6-21" />
        <path d="M58 62q0 9-9 10 9 1 9 9 1-8 8-9-7-2-8-10ZM138 60q0 6-6 7 6 1 6 7 1-6 6-7-5-1-6-7Z" />
      </g>
    </g>
  </svg>
}
