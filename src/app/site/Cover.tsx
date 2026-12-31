import { useRef, useState } from 'react'
import { IconArrowDownRight, IconArrowLeft, IconArrowRight } from '@tabler/icons-react'
import { useNear } from './use-near.ts'
import { Lettering } from './Lettering.tsx'
import coffee from '../../assets/site/kopi-1920.webp'
import coffeeSmall from '../../assets/site/kopi-1120.webp'
import snackCompact from '../../assets/site/ringan/sajian.webp'
import snack from '../../assets/site/hidangan-1152.webp'
import dawet from '../../assets/site/dawet.webp'
import meal from '../../assets/site/ayam.webp'

const slides = [
  { src: snack, title: 'Es kopi susu dan pisang goreng', alt: 'Segelas es kopi susu dan sepiring pisang goreng', focus: '50% 44%' },
  { src: coffee, title: 'Kopi susu', alt: 'Secangkir kopi dengan motif daun di atas meja kayu', focus: '86% 50%' },
  { src: dawet, title: 'Es dawet Antheng', alt: 'Es dawet dalam gelas dengan daun pandan', focus: '50% 50%' },
  { src: meal, title: 'Nasi ayam sambal matah', alt: 'Nasi dengan ayam goreng, sambal matah, dan irisan timun', focus: '50% 60%' },
]

export default function Cover() {
  const figure = useRef<HTMLElement>(null)
  const visible = useNear(figure, '-120px 0px 140px', { delay: 55 })
  const [index, setIndex] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const move = (n: number) => setIndex(i => (i + n + slides.length) % slides.length)
  const slide = slides[index]!
  return (
    <section className="frame cover" aria-labelledby="cover-title">
      <div className="cover-copy">
        <h2 id="cover-title" data-appear="type" aria-live="polite" aria-atomic="true"><Lettering>{slide.title}</Lettering></h2>
        <div className="cover-actions" data-appear="links">
          <a className="menu-jump" href="#menu">Lihat menu <IconArrowDownRight /></a>
        </div>
      </div>
      <figure ref={figure} className="still" aria-label="Ilustrasi sajian Antheng">
        <div className="still-image" data-appear="image"
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            start.current = { x: e.clientX, y: e.clientY }
          }}
          onPointerCancel={() => { start.current = null }}
          onPointerUp={e => {
            const point = start.current
            start.current = null
            if (!point) return
            const dx = e.clientX - point.x
            if (Math.abs(dx) > Math.max(40, Math.abs(e.clientY - point.y))) move(dx < 0 ? 1 : -1)
          }}>
          <img key={slide.src} src={visible ? slide.src : undefined} decoding="async" draggable={false} alt={slide.alt} loading="lazy"
            srcSet={!visible ? undefined : slide.src === coffee ? coffeeSmall + ' 1120w, ' + coffee + ' 1920w'
              : slide.src === snack ? snackCompact + ' 800w, ' + snack + ' 1152w' : undefined}
            sizes="(max-width: 600px) 94vw, 107vw" style={{ objectPosition: slide.focus }} />
        </div>
        <figcaption data-appear="links">
          <span className="still-name">{index + 1} dari {slides.length}</span>
          <div className="arrows">
            <button className="round" aria-label="Sajian sebelumnya" onClick={() => move(-1)}><IconArrowLeft /></button>
            <button className="round" aria-label="Sajian berikutnya" onClick={() => move(1)}><IconArrowRight /></button>
          </div>
        </figcaption>
      </figure>
    </section>
  )
}
