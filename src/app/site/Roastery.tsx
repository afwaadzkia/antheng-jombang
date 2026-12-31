import { useEffect, useRef, useState } from 'react'
import { IconArrowDownRight, IconArrowUpRight } from '@tabler/icons-react'
import { Summary } from './ConditionsPanel.tsx'
import still from '../../assets/site/ringan/gelas-besar.webp'
import smallStill from '../../assets/site/ringan/gelas.webp'
import latte from '../../assets/site/ringan/kopi.webp'
import smallLatte from '../../assets/site/ringan/kopi-kecil.webp'
import { useNear } from './use-near.ts'

function CoffeeCup({ preview, near }: { preview: boolean; near: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!near || !canvas.current) return
    const surface = canvas.current
    const lost = () => setReady(false)
    surface.addEventListener('webglcontextlost', lost)
    let gone = false
    let dispose: (() => void) | undefined
    const drink = new Image()
    drink.decoding = 'async'
    drink.src = canvas.current.clientWidth <= 490 ? smallLatte : latte
    Promise.all([
      drink.decode(),
      import('./coffee-studio.ts'),
      document.fonts.load('800 120px Poppins'),
    ]).then(([,studio]) => {
      if (!gone && canvas.current) dispose = studio.startStudio(canvas.current, drink, () => setReady(true))
    }).catch(() => { if (!gone) setReady(false) })
    return () => { gone = true; surface.removeEventListener('webglcontextlost', lost); dispose?.() }
  }, [near])

  return <div className="roast-object">
    <img src={preview ? (matchMedia('(max-width: 800px)').matches ? smallStill : still) : undefined}
      fetchPriority="high" decoding="async" width="1400" height="1360" alt={ready ? '' : 'Ilustrasi gelas kopi Antheng'} />
    <canvas ref={canvas} tabIndex={ready ? 0 : -1} data-ready={ready} role="group"
      title="Seret untuk memutar · Klik dua kali untuk menuang lagi"
      aria-label="Gelas es kopi susu Antheng 3D. Seret atau gunakan tombol panah kiri dan kanan untuk memutar. Tekan Enter untuk mengulang tuangan." />
  </div>
}

export default function Roastery({ conditions, exploring }: { conditions: () => void; exploring: boolean }) {
  const section = useRef<HTMLElement>(null)
  // Tautan langsung ke menu, tur atau peta tidak membutuhkan WebGL gelas.
  const onHome = !location.hash || location.hash === '#beranda'
  const preview = useNear(section, '-120px 0px 0px', { initial: onHome, disabled: exploring })
  const near = useNear(section, '-120px 0px 0px', { delay: 75, disabled: exploring })
  return <section ref={section} id="beranda" className="roast" aria-label="Antheng Jombang">
    <CoffeeCup near={near} preview={preview} />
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
