import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import {
  IconArrowDown, IconArrowLeft, IconArrowRight, IconBook2, IconChevronsDown, IconDoorEnter,
  IconHome, IconMessageCircle, IconMoon, IconPlayerPause, IconPlayerPlay, IconSun, IconView360, IconWalk,
} from '@tabler/icons-react'
import type { Viewer } from '../../features/scene/viewer.ts'
import { prepareModel } from '../../features/scene/model-data.ts'
import { Status, Summary, useBoard } from './ConditionsPanel.tsx'
import { ramp, stillAt, stopIds } from '../../features/tour/path.ts'
import { walkPose, type Destination } from '../../features/tour/destinations.ts'
import poster from '../../assets/site/ringan/denah.webp'
import entrance from '../../assets/site/hd/Pintu_Sela2304.webp'
import entrancePreview from '../../assets/site/ringan/pintu.webp'
import path from '../../assets/site/hd/Masuk_Sela2304.webp'
import counter from '../../assets/site/hd/Kasir_Sela2304.webp'
import { crowdFrom, visitorNote } from '../../features/scene/crowd.ts'
import evening from '../../assets/site/hd/Malam2304.webp'
import { areas } from './areas.ts'
import { useNear } from './use-near.ts'
import { Ink } from './Ink.tsx'
import LookAround from './LookAround.tsx'
import '../../styles/journey.css'

const Preview = ({ failed = false }: { failed?: boolean }) => (
  <div className="model">
    <img className="poster" src={poster} alt="Denah Antheng Jombang" fetchPriority="high" />
    <div className="model-status" role="status">
      {failed ? <button onClick={() => window.location.reload()}>Denah belum bisa dibuka. Coba lagi</button> : 'Menyiapkan denah…'}
    </div>
  </div>
)
const Model = lazy(() => {
  // Mulai unduhan bersama modul 3D tanpa menunggu inisialisasi WebGL.
  prepareModel()
  return import('./Model.tsx').catch(() => ({ default: () => <Preview failed /> }))
})

const seat = (i: number, focus: number) => {
  const area = areas[i]!
  return { title: area.name, image: area.large, focus, line: '', seat: true }
}
const stops = [
  { title: 'Pintu masuk', image: entrance, focus: .55, line: 'Pintunya di sebelah parkiran motor.', seat: false },
  { title: 'Jalur masuk', image: path, focus: .46, line: 'Di kiri ada kasir, di kanan ada teras.', seat: false },
  seat(0, .68),
  { title: 'Kasir', image: counter, focus: .5, line: 'Tangga di ujung kasir mengarah ke halaman.', seat: false },
  seat(1, .5),
  seat(2, .51),
  seat(3, .53),
  seat(4, .49),
]
const stills = stops.map(stop => stop.image)
const previews = stops.map((stop, index) =>
  index === 0 ? entrancePreview : areas.find(area => area.large === stop.image)?.image ?? stop.image,
)
const last = stops.length
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Pertahankan posisi tautan langsung sebelum kode dan foto album dimuat.
function Album({ scene }: { scene: React.RefObject<HTMLDivElement | null> }) {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const near = useNear(track, '-100px 0px 800px', { delay: 40 })
  const [Sleeve, setSleeve] = useState<typeof import('./RecordSleeve.tsx').default | null>(null)
  const [failed, setFailed] = useState(false)
  useLayoutEffect(() => {
    if (!near || !track.current?.offsetHeight) return
    let cancelled = false
    import('./RecordSleeve.tsx').then(module => {
      if (!cancelled) setSleeve(() => module.default)
    }).catch(() => {
      if (!cancelled) setFailed(true)
    })
    return () => { cancelled = true }
  }, [near])
  if (failed || typeof IntersectionObserver === 'undefined') return null
  return <div ref={track} className="record-track" id="album" role="group" aria-label="Ngopi bareng? Pilih area">
    <div ref={stage} className="record-stage">
      {Sleeve && <Sleeve scene={scene} stage={stage} track={track} />}
    </div>
  </div>
}

interface Props {
  exploring: boolean
  expanded: boolean
  initial?: string
  expand: (group?: string) => void
  close: () => void
  conditions: () => void
  ask: (area: string) => void
}

export default function Journey({ exploring, expanded, initial, expand, close, ask, conditions }: Props) {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  // Semua layar memakai model saat masuk tur. Abaikan bagian di balik navigasi
  // atas ketika pengunjung langsung menuju #area atau melewati tur dengan cepat.
  const near = useNear(track, '-120px 0px -5px', {
    initial: !exploring && location.hash === '#tur', disabled: exploring, delay: 80,
  })
  const active = !exploring && (near || expanded)
  const intro = useRef<HTMLDivElement>(null)
  const photos = useRef<(HTMLImageElement | null)[]>([])
  const [viewer, setViewer] = useState<Viewer | null>(null)
  const [stop, setStop] = useState(0)
  const [night, setNight] = useState(false)
  const [showNight, setShowNight] = useState(false)
  const motion = useRef(0)
  const [trip, setTrip] = useState<Destination | null>(null)
  const [panorama, setPanorama] = useState(0)
  const [paused, setPaused] = useState(false)
  const departed = useRef(false)
  const current = stops[stop - 1]
  const { reports } = useBoard()
  const note = visitorNote(crowdFrom(reports), stopIds[stop - 1] ?? '')
  const looking = !!viewer && !expanded && !trip && panorama > 0
  const scene = stops[panorama - 1]

  useLayoutEffect(() => {
    if (!active) return
    const section = track.current!
    const screen = stage.current!
    let cap = parseFloat(getComputedStyle(screen).top)
    let frame = 0
    let previous = -1
    function paint() {
      frame = 0
      const bounds = section.getBoundingClientRect()
      const height = screen.offsetHeight
      viewer?.holdDetails(!expanded && (bounds.top >= innerHeight || bounds.bottom < height + cap - 3))
      if (bounds.bottom <= 0) return
      const travel = section.offsetHeight - height
      // Ukur lintasan sebelum transformasi visual di ujung tur.
      const done = screen.offsetTop
      const screenTop = bounds.top + done
      const raw = travel > 0 ? Math.min(last, Math.max(0, last * done / travel)) : 0
      const quiet = reduced()
      const p = quiet ? Math.round(raw) : raw
      // Ketika album bergerak, kamera yang sudah di ujung tidak perlu diperbarui.
      if (p === previous && !trip && !panorama) return
      previous = p
      if (trip && raw > .005) departed.current = true
      const direct = trip && !quiet && raw < trip.stop - .002 && (!departed.current || raw > .003)
      if (trip && !direct) {
        cancelAnimationFrame(motion.current)
        if (viewer && Math.abs(raw - trip.stop) < .04 && screenTop >= 0) setPanorama(trip.stop)
        setTrip(null)
      }
      setStop(p < .22 ? 0 : Math.max(1, Math.round(p)))
      setShowNight(Math.abs(p - 5) < .2)
      const walking = !!direct || p >= .22
      if (screen.dataset.walking !== String(walking)) screen.dataset.walking = String(walking)
      screen.style.setProperty('--distance', String(direct ? raw / trip.stop : 0))
      intro.current!.style.opacity = String(1 - ramp(p, .04, .25))
      if (intro.current!.inert !== walking) intro.current!.inert = walking
      // Layar tetap dalam mode tur saat langsung tiba, tetapi hanya panorama yang mengarahkan kamera.
      if (looking && Math.abs(raw - panorama) < .15 && screenTop >= 0) return
      if (panorama) setPanorama(0)
      if (!viewer) {
        for (const [i, photo] of photos.current.entries()) {
          if (!photo) continue
          const { opacity, scale } = stillAt(p, i + 1, quiet)
          photo.style.opacity = String(opacity)
          photo.style.visibility = opacity ? 'visible' : 'hidden'
          photo.style.transform = 'scale(' + scale + ')'
        }
        return
      }
      if (expanded) return
      if (direct && p >= 1) {
        const t = (p - 1) / (trip.stop - 1)
        const focus = stops[0]!.focus + (stops[trip.stop - 1]!.focus - stops[0]!.focus) * t
        viewer.setProgress(p, focus, walkPose(trip, t))
        return
      }
      const from = stops[Math.max(0, Math.floor(p) - 1)]!.focus
      const to = stops[Math.max(0, Math.ceil(p) - 1)]!.focus
      viewer.setProgress(p, from + (to - from) * ramp(p % 1, .2, .8))
    }
    const schedule = () => { frame ||= requestAnimationFrame(paint) }
    const resize = () => {
      cap = parseFloat(getComputedStyle(screen).top)
      if (looking) window.scrollTo({ top: position(panorama), behavior: 'instant' })
      schedule()
    }
    paint()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', resize)
    return () => {
      viewer?.holdDetails(false)
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', resize)
    }
  }, [active, viewer, expanded, trip, looking, panorama, stop])

  useLayoutEffect(() => {
    if (stop !== 5) setNight(false)
  }, [stop])

  useLayoutEffect(() => {
    const cancel = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('.ride-controls')) return
      if (event instanceof KeyboardEvent && !['ArrowDown', 'ArrowUp', 'PageUp', 'PageDown', 'Escape', 'Home', 'End', ' '].includes(event.key)) return
      cancelAnimationFrame(motion.current)
      setPaused(true)
    }
    // Tangkap roda sebelum OrbitControls menghentikan perambatan di kanvas.
    const events = ['wheel', 'pointerdown', 'keydown', 'resize']
    for (const type of events) window.addEventListener(type, cancel, { passive: true, capture: true })
    return () => {
      cancelAnimationFrame(motion.current)
      for (const type of events) window.removeEventListener(type, cancel, true)
    }
  }, [])

  function position(index: number) {
    const screen = stage.current!
    const section = track.current!
    const start = section.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(screen).top)
    return start + (section.offsetHeight - screen.offsetHeight) * index / last
  }

  function travelTo(destination: Destination, resume = false) {
    cancelAnimationFrame(motion.current)
    if (reduced()) {
      look(destination.stop)
      return
    }
    setPanorama(0)
    const top = position(0)
    const step = position(1) - top
    if (!resume) {
      departed.current = false
      window.scrollTo({ top, behavior: 'instant' })
    }
    setPaused(false)
    setTrip(destination)
    // Gunakan posisi gulir yang sama saat turun ke pintu dan berjalan menuju area.
    const descentMs = 1800
    const p = Math.max(0, (scrollY - top) / step)
    const elapsed = p < 1 ? p * descentMs : descentMs + (p - 1) / (destination.stop - 1) * destination.duration
    const begin = performance.now() - elapsed
    const move = (time: number) => {
      const ms = Math.max(0, time - begin)
      const next = ms < descentMs ? ms / descentMs
        : 1 + (destination.stop - 1) * Math.min(1, (ms - descentMs) / destination.duration)
      window.scrollTo({ top: top + step * next, behavior: 'instant' })
      if (next < destination.stop) motion.current = requestAnimationFrame(move)
    }
    motion.current = requestAnimationFrame(move)
  }

  function visit(destination: Destination) {
    if (!expanded) return travelTo(destination)
    close()
    motion.current = requestAnimationFrame(() => travelTo(destination))
  }

  function go(index: number) {
    cancelAnimationFrame(motion.current)
    setPanorama(0)
    setTrip(null)
    const top = position(index)
    const from = scrollY
    if (trip || reduced() || Math.abs(stop - index) !== 1 || Math.abs(from - top) > innerHeight * 1.5) {
      window.scrollTo({ top, behavior: 'instant' })
      return
    }
    const begin = performance.now()
    const move = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - begin) / (stop ? 920 : 1450)))
      window.scrollTo({ top: from + (top - from) * t * t * (3 - 2 * t), behavior: 'instant' })
      if (t < 1) motion.current = requestAnimationFrame(move)
    }
    motion.current = requestAnimationFrame(move)
  }

  function look(index: number) {
    cancelAnimationFrame(motion.current)
    setNight(false)
    setTrip(null)
    window.scrollTo({ top: position(index), behavior: 'instant' })
    setStop(index)
    setPanorama(index)
  }

  function begin() {
    if (expanded) {
      close()
      requestAnimationFrame(() => go(1))
    } else go(1)
  }

  return <>
    <section className="journey" ref={track} aria-label="Jelajahi Antheng Jombang">
      <div className="welcome" ref={stage}>
        <div className="frame">
          <div className="invitation" ref={intro}>
            <h2>Pilih area</h2>
            <p className="map-hint">{viewer ? 'Pilih titik di denah untuk melihat tempatnya.' : 'Lihat suasana dari pintu masuk hingga ruang dalam.'}</p>
            <div className="button-row" data-appear="links">
              <button className="pill gold" onClick={begin}><IconDoorEnter aria-hidden="true" /> Ikuti rute</button>
              <a className="free-walk" href="#jelajah/pintu"><IconWalk aria-hidden="true" /> Jelajah bebas</a>
            </div>
            <Summary open={conditions} />
          </div>
          <div className="diorama">
            {active && <Suspense fallback={<Preview />}>
              <Model stills={stills} expanded={expanded} initial={initial} expand={expand} close={close} start={begin} visit={visit} onViewer={setViewer} />
            </Suspense>}
          </div>
        </div>
        <div className="walk-photos" aria-hidden="true">
          {/* Begitu WebGL siap, pertahankan geometri asli juga saat berhenti. */}
          {active && !viewer && stop > 0 && stops.map((item, i) => Math.abs(i + 1 - stop) > 1 ? null : (
            <img key={item.title} decoding="async" alt="" ref={node => { photos.current[i] = node }} src={previews[i]}
              style={{ objectPosition: item.focus * 100 + '% center' }} fetchPriority="low" />
          ))}
          {night && showNight && !looking && !trip && <img className="walk-night" src={evening} alt="" />}
        </div>
        {trip && <div className="ride-overlay">
          <div className="ride-controls">
            <div className="ride-heading">
              <span role="status">Menuju {trip.label.toLowerCase()}</span>
              <button onClick={() => {
                if (paused) travelTo(trip, true)
                else { cancelAnimationFrame(motion.current); setPaused(true) }
              }} aria-label={paused ? 'Lanjutkan perjalanan' : 'Jeda perjalanan'}>
                {paused ? <IconPlayerPlay /> : <IconPlayerPause />}
              </button>
            </div>
            <div className="ride-meter" />
            <div className="ride-actions">
              <button onClick={() => go(0)}><IconHome /> Denah</button>
              <button onClick={() => look(trip.stop)}>Lewati perjalanan <IconArrowRight /></button>
            </div>
          </div>
        </div>}
        {looking && scene && <LookAround key={panorama} viewer={viewer} index={panorama} title={scene.title} focus={scene.focus}
          ask={scene.seat ? () => ask(scene.title) : undefined} exit={() => setPanorama(0)} home={() => go(0)} />}
        {!trip && !looking && current && <div className="walk-overlay">
          <div className="frame walk-top">
            <button onClick={() => go(0)}><IconHome /> Denah</button>
            {stop === 5 && <button onClick={() => { go(5); setNight(!night) }}>
              {night ? <><IconSun /> Siang</> : <><IconMoon /> Malam</>}
            </button>}
            {stop !== last && <a href="#area">Semua area <IconChevronsDown /></a>}
          </div>
          <div className="frame walk-bottom">
            <div className="walk-info" key={stop} aria-live="polite" aria-atomic="true">
              <p className="tour-progress">{stop} dari {last}<Ink name="circle" /></p>
              <h2>{current.title}</h2>
              {current.line && <p>{stop === 1 && viewer ? 'Gulir untuk maju. Geser ke samping untuk menoleh.' : current.line}</p>}
              {current.seat && <Status id={stopIds[stop - 1]!} time />}
              {note && viewer && !night && <small className="visitors-note">{note}</small>}
              {current.seat && <button className="pill" onClick={() => ask(current.title)}>
                <IconMessageCircle /> Tanya tempat
              </button>}
              {current.image === counter && <a href="#menu" className="pill"><IconBook2 /> Lihat menu</a>}
              {viewer && <button className="look-open" onClick={() => look(stop)}>
                <IconView360 /> {night && showNight ? 'Siang 360°' : 'Lihat 360°'}
              </button>}
            </div>
            <div className="arrows">
              <button className="round" aria-label="Langkah sebelumnya" onClick={() => go(stop - 1)}><IconArrowLeft /></button>
              {stop === last
                ? <a className="pill" href="#area">Semua area <IconArrowDown /></a>
                : <button className="round" aria-label="Langkah berikutnya" onClick={() => go(stop + 1)}><IconArrowRight /></button>}
            </div>
            <nav aria-label="Bagian warung">
              {stops.map(({ title }, i) => <button key={title} aria-label={'Ke ' + title}
                aria-current={stop === i + 1 ? 'step' : undefined} onClick={() => go(i + 1)}>
                <span>{title}</span>
              </button>)}
            </nav>
          </div>
        </div>}
      </div>
    </section>
    <Album scene={stage} />
  </>
}
