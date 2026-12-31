import { useRef, useState } from 'react'
import {
  IconArrowLeft, IconArrowRight, IconArrowUpRight, IconBook2, IconMessageCircle, IconSearch,
} from '@tabler/icons-react'
import { useNear } from './use-near.ts'
import { menu, menuUrl } from '../../content/site.ts'
import { external } from './Details.tsx'
import { WordTitle } from './Lettering.tsx'
import coffee from '../../assets/site/kopi-1120.webp'
import coffeeLarge from '../../assets/site/kopi-1920.webp'
import logo from '../../assets/site/ringan/logo.png'
import snacksMedium from '../../assets/site/ringan/sajian.webp'
import snacks from '../../assets/site/hidangan-1152.webp'
import snacksSmall from '../../assets/site/hidangan-600.webp'
import dawet from '../../assets/site/dawet.webp'
import meal from '../../assets/site/ayam.webp'
import '../../styles/book.css'

const price = new Intl.NumberFormat('id-ID')
const photos = [
  { image: snacks, title: 'Kopi & camilan', focus: 'center' },
  { image: coffee, title: 'Secangkir kopi', focus: '84%' },
  { image: dawet, title: 'Es dawet', focus: 'center' },
  { image: snacks, title: 'Pisang goreng', focus: 'right' },
  { image: meal, title: 'Nasi ayam sambal matah', focus: 'center' },
]

function Photo({ page }: { page: number }) {
  const host = useRef<HTMLDivElement>(null)
  const visible = useNear(host, 180)
  const photo = photos[page]!
  return (
    <div ref={host} className="book-photo">
      <img src={visible ? photo.image : undefined} decoding="async" alt={'Ilustrasi ' + photo.title.toLowerCase()}
        srcSet={!visible ? undefined : photo.image === snacks ? snacksSmall + ' 600w, ' + snacksMedium + ' 800w, ' + snacks + ' 1152w'
          : photo.image === coffee ? coffee + ' 1120w, ' + coffeeLarge + ' 1920w' : undefined}
        sizes={photo.image === coffee ? '(max-width: 740px) 100vw, 95vw' : '(max-width: 740px) 100vw, 42vw'}
        style={{ objectPosition: photo.focus }} draggable={false} />
    </div>
  )
}

function Paper({ page, open }: { page: number; open?: () => void }) {
  if (page === 0) {
    return (
      <button className="book-cover" aria-label="Buka buku menu" onClick={open}>
        <img src={logo} alt="Antheng Jombang" draggable={false} />
        <strong>Menu</strong>
        <span>Antheng Jombang</span>
        <b>Buka menu <IconArrowRight /></b>
      </button>
    )
  }
  const entry = menu[page - 1]!
  return (
    <div className="paper">
      <h3>{entry.name}</h3>
      <ul className="prices">
        {entry.items.map(([name, value]) =>
          <li key={name}><span>{name}</span><strong>Rp{price.format(value)}</strong></li>)}
      </ul>
    </div>
  )
}

// A leaf has the earlier list on the front and the next photograph on its back.
export default function MenuBook({ ask, browse }: { browse: () => void; ask: (name: string) => void }) {
  const [page, setPage] = useState(1)
  const [from, setFrom] = useState<number | null>(null)
  const section = useRef<HTMLElement>(null)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const moved = useRef(false)
  const earlier = Math.min(page, from ?? page)
  const later = Math.max(page, from ?? page)
  const active = menu[page - 1]

  function turn(to: number) {
    if (to === page || to < 0 || to > menu.length) return
    setFrom(matchMedia('(prefers-reduced-motion: reduce)').matches ? null : page)
    setPage(to)
    if (page === 0 || to === 0) section.current?.focus({ preventScroll: true })
  }

  return (
    <section className="food" id="menu" aria-labelledby="food-title" ref={section} tabIndex={-1}
      onKeyDown={e => {
        if (e.key === 'ArrowRight') turn(page + 1)
        else if (e.key === 'ArrowLeft') turn(page - 1)
        else if (e.key === 'Home') turn(0)
        else if (e.key === 'End') turn(menu.length)
        else return
        e.preventDefault()
      }}>
      <div className="frame book-frame">
        <div className="editorial-head">
          <WordTitle id="food-title" mark="cup">Menu</WordTitle>
          <button className="pill" data-appear="links" aria-label="Cari semua menu" onClick={browse}><IconSearch /> Cari menu</button>
        </div>
        <div className="book-top" data-appear="links">
          <div className="switches" role="group" aria-label="Kategori menu">
            {menu.map(({ name }, i) => <button key={name} aria-pressed={page === i + 1}
              onClick={() => turn(i + 1)}>{name}</button>)}
          </div>
        </div>
        <div className="book" data-appear="book" tabIndex={0} role="group" aria-label="Buku menu, gunakan panah kiri dan kanan untuk beralih halaman"
          onPointerDown={e => {
            moved.current = false
            if (e.isPrimary && e.button === 0) swipe.current = { x: e.clientX, y: e.clientY }
          }}
          onPointerUp={e => {
            const start = swipe.current
            swipe.current = null
            if (!start) return
            const dx = e.clientX - start.x
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - start.y) * 1.3) {
              moved.current = true
              turn(page + (dx < 0 ? 1 : -1))
            }
          }}
          onPointerCancel={() => { swipe.current = null }}
          onClickCapture={e => { if (moved.current && e.detail > 0) e.stopPropagation() }}>
          <Photo page={page} />
          <Paper page={page} open={() => turn(1)} />
          {from !== null && (
            <div className={'stationary ' + (from < page ? 'left' : 'right')} aria-hidden="true" inert>
              {from < page ? <Photo page={from} /> : <Paper page={from} />}
            </div>
          )}
          {from !== null && (
            <div key={from + '-' + page} className={'leaf ' + (from < page ? 'forward' : 'backward')}
              inert aria-hidden="true" onAnimationEnd={e => { if (e.target === e.currentTarget) setFrom(null) }}>
              <div className="front">
                {earlier > 0 && <div className="leaf-banner"><Photo page={earlier} /></div>}
                <Paper page={earlier} />
              </div>
              <div className="back"><Photo page={later} /></div>
            </div>
          )}
        </div>
        <div className="book-actions" data-appear="links">
          <button className="inline-action" onClick={() => turn(active ? 0 : 1)}>
            <IconBook2 /> {active ? 'Tutup menu' : 'Buka menu'}
          </button>
          <div className="turns">
            <button className="round" aria-label="Halaman sebelumnya" disabled={!page} onClick={() => turn(page - 1)}><IconArrowLeft /></button>
            <span aria-live="polite" aria-atomic="true">{active ? page + ' dari ' + menu.length : 'Sampul'}</span>
            <button className="round" aria-label={page === menu.length ? 'Kembali ke sampul' : 'Halaman berikutnya'}
              onClick={() => turn(page === menu.length ? 0 : page + 1)}><IconArrowRight /></button>
          </div>
          <button className="inline-action" onClick={() => ask(active?.name ?? 'lengkap')}>
            <IconMessageCircle /> Tanya menu
          </button>
        </div>
        <p className="note" data-appear>Harga di kasir bisa berubah. <a href={menuUrl} {...external}>Lihat daftar aslinya <IconArrowUpRight /></a></p>
      </div>
    </section>
  )
}
