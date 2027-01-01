import { useEffect, useRef, useState } from 'react'
import { IconArrowLeft, IconArrowRight, IconBox, IconArrowUpRight, IconRefresh, IconRotate3d } from '@tabler/icons-react'
import IcedPour from './IcedPour.tsx'
import { Ink } from './Ink.tsx'
import { Summary } from './ConditionsPanel.tsx'
import { drinks, nextOpening, rememberOpening, type Drink } from './pour-menu.ts'
import { useNear } from './use-near.ts'

function CoffeeCup({ preview, recipe, replay, change }: {
  preview: boolean; recipe: Drink; replay: boolean; change: (step: number) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const touch = useRef<{ clientX: number; clientY: number } | null>(null)
  const [state, setState] = useState<'idle' | 'ready' | 'failed'>('idle')
  const [requested, setRequested] = useState(false)
  const ready = state === 'ready'

  useEffect(() => {
    if (!requested || !canvas.current) return
    const surface = canvas.current
    const backToPour = () => {
      setRequested(false)
      setState('idle')
      if (document.activeElement === surface) requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
    }
    const lost = () => setState('failed')
    surface.addEventListener('webglcontextlost', lost)
    let gone = false
    let dispose: (() => void) | undefined
    const drink = new Image()
    drink.decoding = 'async'
    drink.src = surface.clientWidth <= 490 ? recipe.smallWrap : recipe.wrap
    Promise.all([
      drink.decode(),
      import('./coffee-studio.ts'),
      document.fonts.load('800 120px Poppins'),
    ]).then(([,studio]) => {
      if (gone) return
      dispose = studio.startStudio(surface, drink, recipe, () => {
        setState('ready')
        if (document.activeElement === trigger.current) surface.focus({ preventScroll: true })
      }, backToPour)
    }).catch(() => { if (!gone) setState('failed') })
    return () => { gone = true; surface.removeEventListener('webglcontextlost', lost); dispose?.() }
  }, [requested, recipe])

  return <div className="roast-object">
    {preview && !ready && <IcedPour recipe={recipe} replay={replay} />}
    {!ready && state !== 'failed' && (
      <button className="cup-start" ref={trigger} type="button"
        aria-label={`Putar gelas ${recipe.name} dalam 3D`} title="Putar gelas" aria-busy={requested}
        onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] ?? null : null }}
        onTouchCancel={() => { touch.current = null }}
        onTouchEnd={event => {
          const start = touch.current
          touch.current = null
          if (!start || event.touches.length) return
          const end = event.changedTouches[0]
          if (!end) return
          const dx = end.clientX - start.clientX
          if (Math.abs(dx) > Math.max(44, Math.abs(end.clientY - start.clientY) * 1.5)) change(dx < 0 ? 1 : -1)
        }}
        onClick={() => setRequested(true)}>
        <span aria-live="polite"><IconRotate3d size={20} aria-hidden="true" />
          {requested ? 'Memuat…' : 'Putar gelas'}
        </span>
      </button>
    )}
    {state === 'failed' && requested && <span className="cup-error" role="status">Gelas 3D tidak tersedia</span>}
    <canvas className="cup-model" ref={canvas} tabIndex={ready ? 0 : -1} data-ready={ready} role="group" aria-hidden={!ready}
      title="Seret untuk memutar · Klik dua kali untuk menuang lagi"
      aria-label={`Gelas ${recipe.name} 3D. Seret atau gunakan tombol panah kiri dan kanan untuk memutar. Tekan Enter untuk mengulang tuangan.`} />
  </div>
}

export default function Roastery({ conditions, ask, plan, hasNotes, exploring }: {
  conditions: () => void; ask: () => void; plan: () => void; hasNotes: boolean; exploring: boolean
}) {
  const section = useRef<HTMLElement>(null)
  // Tautan langsung ke menu, tur atau peta tidak membutuhkan WebGL gelas.
  const onHome = !location.hash || location.hash === '#beranda'
  const preview = useNear(section, '-120px 0px 0px', { initial: onHome, disabled: exploring })
  const [opening, setOpening] = useState(() => ({ index: nextOpening(), take: 0, replay: false }))
  const recipe = drinks[opening.index] ?? drinks[0]
  useEffect(() => {
    if (preview) rememberOpening(recipe)
  }, [preview, recipe])

  function change(step: number) {
    setOpening(previous => ({
      index: (previous.index + step + drinks.length) % drinks.length,
      take: previous.take + 1,
      replay: step === 0,
    }))
  }

  return <section ref={section} id="beranda" className="roast" data-drink={recipe.id} aria-label="Antheng Jombang">
    <div className="roast-copy">
      <h1>Antheng <em><span>Jombang<Ink name="sweep" /></span></em></h1>
      <p className="roast-purpose">Lagi ramai? Cek sebelum berangkat.</p>
    </div>
    <div className="roast-stage">
      <div className="cup-space">
        <CoffeeCup key={opening.take} preview={preview} recipe={recipe} replay={opening.replay} change={change} />
      </div>
      <div className="drink-picker" role="group" aria-label="Pilihan minuman"
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          change(event.key === 'ArrowLeft' ? -1 : 1)
        }}>
        <button type="button" aria-label="Minuman sebelumnya" onClick={() => change(-1)}><IconArrowLeft /></button>
        <button className="pour-again" type="button" title="Tuang lagi" onClick={() => change(0)}
          aria-label={`Tuang lagi ${recipe.name}`}>
          <span aria-live="polite" aria-atomic="true"><span key={recipe.id}>{recipe.name}</span></span>
          <IconRefresh aria-hidden="true" />
        </button>
        <button type="button" aria-label="Minuman berikutnya" onClick={() => change(1)}><IconArrowRight /></button>
      </div>
    </div>
    <Summary open={conditions} ask={ask} />
    <div className="roast-links">
      <a href="#tur"><IconBox aria-hidden="true" /> Jelajahi tempat</a>
      <button type="button" aria-haspopup="dialog" onClick={plan}>
        {hasNotes ? 'Lanjut patungan' : 'Hitung patungan'} <IconArrowUpRight aria-hidden="true" />
      </button>
    </div>
  </section>
}
