import { useEffect, useRef, useState } from 'react'
import { IconArrowDownRight, IconArrowUpRight, IconPlayerPlayFilled } from '@tabler/icons-react'
import { Summary } from './ConditionsPanel.tsx'
import still from '../../assets/site/ringan/gelas-besar.webp'
import smallStill from '../../assets/site/ringan/gelas.webp'
import latte from '../../assets/site/ringan/kopi.webp'
import smallLatte from '../../assets/site/ringan/kopi-kecil.webp'
import { useNear } from './use-near.ts'

function CoffeeCup({ preview, autoplay }: { preview: boolean; autoplay: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [state, setState] = useState<'idle' | 'ready' | 'failed'>('idle')
  const [requested, setRequested] = useState(false)
  const ready = state === 'ready'
  const load = (autoplay && preview) || requested

  useEffect(() => {
    if (!load || !canvas.current) return
    const surface = canvas.current
    const lost = () => setState('failed')
    surface.addEventListener('webglcontextlost', lost)
    let gone = false
    let dispose: (() => void) | undefined
    const drink = new Image()
    drink.decoding = 'async'
    drink.src = surface.clientWidth <= 490 ? smallLatte : latte
    Promise.all([
      drink.decode(),
      import('./coffee-studio.ts'),
      document.fonts.load('800 120px Poppins'),
    ]).then(([,studio]) => {
      if (gone) return
      dispose = studio.startStudio(surface, drink, () => {
        setState('ready')
        if (document.activeElement === trigger.current) surface.focus({ preventScroll: true })
      })
    }).catch(() => { if (!gone) setState('failed') })
    return () => { gone = true; surface.removeEventListener('webglcontextlost', lost); dispose?.() }
  }, [load])

  return <div className="roast-object">
    <img src={preview ? (matchMedia('(max-width: 800px)').matches ? smallStill : still) : undefined}
      fetchPriority="high" decoding="async" width="1400" height="1360" alt={ready ? '' : 'Ilustrasi gelas kopi Antheng'} />
    {!autoplay && !ready && state !== 'failed' && (
      <button className="cup-start" ref={trigger} type="button"
        aria-label="Putar 3D gelas kopi" aria-busy={requested} onClick={() => setRequested(true)}>
        <span aria-live="polite"><IconPlayerPlayFilled size={14} aria-hidden="true" />
          {requested ? 'Memuat…' : 'Putar 3D'}
        </span>
      </button>
    )}
    {state === 'failed' && requested && <span className="cup-error" role="status">Gelas 3D tidak tersedia</span>}
    <canvas ref={canvas} tabIndex={ready ? 0 : -1} data-ready={ready} role="group" aria-hidden={!ready}
      title="Seret untuk memutar · Klik dua kali untuk menuang lagi"
      aria-label="Gelas es kopi susu Antheng 3D. Seret atau gunakan tombol panah kiri dan kanan untuk memutar. Tekan Enter untuk mengulang tuangan." />
  </div>
}

export default function Roastery({ conditions, exploring }: { conditions: () => void; exploring: boolean }) {
  const section = useRef<HTMLElement>(null)
  // Tautan langsung ke menu, tur atau peta tidak membutuhkan WebGL gelas.
  const onHome = !location.hash || location.hash === '#beranda'
  const preview = useNear(section, '-120px 0px 0px', { initial: onHome, disabled: exploring })
  // Di layar sentuh, unduh Three.js dan tekstur hanya saat pengunjung mengetuk gelas.
  const [autoplay] = useState(() => matchMedia(
    '(min-width: 851px) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  ).matches)
  return <section ref={section} id="beranda" className="roast" aria-label="Antheng Jombang">
    <CoffeeCup autoplay={autoplay} preview={preview} />
    <div className="roast-copy">
      <h1>Antheng <em>Jombang</em></h1>
      <div className="roast-links">
        <a href="#menu">Lihat menu <IconArrowUpRight /></a>
        <a href="#tur">Tur 3D <IconArrowDownRight /></a>
      </div>
    </div>
    <Summary open={conditions} />
  </section>
}
