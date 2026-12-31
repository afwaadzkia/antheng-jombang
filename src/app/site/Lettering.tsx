import { Fragment, type CSSProperties } from 'react'
import { Ink, type Drawing } from './Ink.tsx'

/** Kelompokkan menurut kata supaya pemenggalan baris dan urutan baca tetap alami. */
export function Lettering({ children }: { children: string }) {
  const words = children.includes(' ')
  const parts = children.split(words ? ' ' : '')
  return <span className="lettering" key={children}>
    {parts.map((part, i) => <Fragment key={i}>
      {words && i > 0 && ' '}
      <span style={{ '--order': i } as CSSProperties}><span>{part}</span></span>
    </Fragment>)}
  </span>
}

export function WordTitle({ id, children, mark }: { id: string; children: string; mark: Drawing }) {
  return <h2 id={id} data-appear="type" aria-label={children}>
    <span aria-hidden="true"><Lettering>{children}</Lettering></span><Ink name={mark} />
  </h2>
}

export function SeatTitle() {
  return <h2 id="area-title" data-appear="type">
    <Lettering>Mau duduk</Lettering>{' '}
    <span className="sr-only">di mana?</span>
    <svg className="signature" viewBox="-6 0 314 108" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path pathLength="1" d="M35 49 C34 30 5 55 8 70 Q11 81 34 49 L55 11 Q59 3 53 18 C39 46 24 91 55 57 L66 43 Q44 87 77 61" />
      <path pathLength="1" d="M71 32 L73 29" />
      <path pathLength="1" d="M95 48 L84 72 Q119 23 107 56 L101 71 C115 49 134 25 123 57 Q109 89 144 52" />
      <path pathLength="1" d="M166 50 C166 28 130 60 137 71 Q143 79 170 42 C151 89 179 64 193 43 L179 72 C194 50 221 22 208 54 Q191 89 226 51" />
      <path pathLength="1" d="M248 47 C246 28 211 61 219 70 Q225 77 252 39 C240 64 239 81 267 53" />
      <path pathLength="1" d="M267 27 C269 8 309 5 299 27 C294 38 275 39 273 55 M269 69 L268 71" />
      <path pathLength="1" d="M43 95 Q130 75 279 84 Q210 83 130 98" />
    </svg>
  </h2>
}
