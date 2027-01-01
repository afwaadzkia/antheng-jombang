import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { crowdFrom, queueFor } from '../scene/crowd.ts'
import { words } from '../../app/site/conditions.ts'
import { Band, Status, useBoard } from '../../app/site/ConditionsPanel.tsx'
import { stops as originals } from '../tour/stops.ts'
import pintuThumb from '../../assets/site/ringan/pintu-mini.webp'
import masukThumb from '../../assets/site/ringan/masuk-mini.webp'
import kasirThumb from '../../assets/site/ringan/kasir-mini.webp'
import pintu from '../../assets/site/hd/Pintu_Sela2304.webp'
import masuk from '../../assets/site/hd/Masuk_Sela2304.webp'
import kasir from '../../assets/site/hd/Kasir_Sela2304.webp'
import { areas } from '../../app/site/areas.ts'
import type { StopId } from '../tour/path.ts'
import { Icon } from '../venue/Icon.tsx'
import type { TourEngine } from './walk.ts'

const front: Partial<Record<StopId, { title: string; large: string; small: string }>> = {
  pintu: { title: 'Pintu masuk', large: pintu, small: pintuThumb },
  masuk: { title: 'Jalur masuk', large: masuk, small: masukThumb },
  kasir: { title: 'Kasir', large: kasir, small: kasirThumb },
}
const stops = originals.map(item => {
  const area = areas.find(a => a.id === item.id)
  return area ? { ...item, title: area.name, alt: area.alt, small: area.thumb, large: area.large } : { ...item, ...front[item.id] }
})

interface Props {
  initial: StopId
  mapFirst: boolean
  onExit: () => void
}

export function Explorer({ initial, mapFirst, onExit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const engine = useRef<TourEngine | null>(null)
  const pins = useRef(new Map<StopId, HTMLButtonElement>())
  const strip = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [current, setCurrent] = useState(initial)
  const [map, setMap] = useState(mapFirst)
  const [full, setFull] = useState(false)
  const [help, setHelp] = useState(false)
  const [notice, setNotice] = useState('')
  const index = stops.findIndex((stop) => stop.id === current)
  const selected = stops[index]!
  const ready = stage === 'ready'
  const { reports } = useBoard()
  const crowd = useMemo(() => crowdFrom(reports), [reports])
  const queue = queueFor(crowd)
  useEffect(() => {
    if (ready) engine.current?.setCrowd(crowd)
  }, [crowd, ready])

  useLayoutEffect(() => {
    const modal = dialog.current!
    const prior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    modal.showModal()
    const update = () => setFull(document.fullscreenElement === modal)
    document.addEventListener('fullscreenchange', update)
    return () => {
      document.removeEventListener('fullscreenchange', update)
      modal.close()
      document.body.style.overflow = prior
    }
  }, [])

  useEffect(() => {
    let gone = false
    const fail = (error: unknown) => {
      if (gone) return
      console.warn('Model 3D belum bisa dibuka.', error)
      engine.current?.dispose()
      engine.current = null
      setStage('failed')
      setMap(false)
    }
    void import('./walk.ts').then(({ createWalk }) => {
      if (gone || !canvas.current) return
      engine.current = createWalk(canvas.current, initial, mapFirst, {
        ready: () => {
          setCurrent(initial)
          setMap(mapFirst)
          setStage('ready')
        },
        error: fail,
        position: setCurrent,
        marker(id, left, top, visible) {
          const pin = pins.current.get(id)
          if (pin) {
            pin.style.left = `${left}px`
            pin.style.top = `${top}px`
            pin.hidden = !visible
          }
        },
      })
    }).catch(fail)
    return () => {
      gone = true
      engine.current?.dispose()
      engine.current = null
    }
  }, [initial, mapFirst, attempt])

  useLayoutEffect(() => {
    const el = strip.current
    const chosen = el?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (el && chosen) el.scrollLeft = chosen.offsetLeft + chosen.clientWidth / 2 - el.clientWidth / 2
  }, [current, stage])

  const go = (id: StopId) => {
    setHelp(false)
    setMap(false)
    setCurrent(id)
    engine.current?.go(id)
  }
  const toggleMap = () => {
    engine.current?.viewMap(!map)
    setMap(!map)
    setHelp(false)
  }
  const fullscreen = async () => {
    setNotice('')
    try {
      if (full) await document.exitFullscreen()
      else await dialog.current?.requestFullscreen()
    } catch {
      setNotice('Layar penuh tidak didukung di peramban ini.')
    }
  }

  return (
    <dialog ref={dialog} className="walk" aria-label="Jelajah 3D Antheng Jombang" data-map={map && ready}
      onCancel={(e) => {
        e.preventDefault()
        if (help) setHelp(false)
        else onExit()
      }}>
      <div className="walk__world" ref={canvas} />
      {!ready && <img className="walk__still" src={selected.large} alt={selected.alt} />}
      <div className="walk__shade" />
      <div className="walk__top">
        <button className="walk__btn" type="button" onClick={onExit} aria-label="Kembali ke situs"><Icon name="arrow-left" /><span>Kembali</span></button>
        {ready && (
          <button className="walk__btn walk__switch" type="button" onClick={toggleMap}>
            <Icon name={map ? 'walk' : 'map'} />{map ? 'Jelajah' : 'Denah 3D'}
          </button>
        )}
        {ready && <button type="button" title="Cara menjelajah" aria-label="Cara menjelajah" aria-expanded={help} className="walk__btn"
          onClick={() => setHelp(!help)}><Icon name="info-circle" size={23}/></button>}
        {document.fullscreenEnabled && <button type="button" className="walk__btn" aria-label={full ? 'Keluar layar penuh' : 'Layar penuh'}
          title="Layar penuh" onClick={() => void fullscreen()}><Icon name={full ? 'arrows-minimize' : 'arrows-maximize'} /></button>}
      </div>
      {notice && <p role="status" className="walk__notice">{notice}</p>}
      {ready && help && (
        <aside className="walk__help">
          <h3>Cara menjelajah</h3>
          <p>Geser layar untuk menoleh. Tarik tuas untuk berjalan. Cubit layar atau gulir untuk mengatur jarak.</p>
          <p>Di komputer, gunakan WASD untuk berjalan. Belok dengan panah kiri atau kanan. Tekan Q untuk melihat ke bawah dan E untuk melihat ke atas.</p>
          <p>Untuk pindah area, pilih nomornya di denah.</p>
          <button type="button" onClick={() => setHelp(false)}>Mengerti</button>
        </aside>
      )}
      {stage === 'loading' && (
        <div className="walk__loading" role="status">
          <Icon name="cube" size={34} />
          <span>Masuk ke Antheng…</span>
        </div>
      )}
      {stage === 'failed' && (
        <div className="walk__failed" role="alert">
          <p>Tampilan 3D belum bisa dibuka. Pilih gambar di bawah untuk melihat tiap area.</p>
          <button type="button" onClick={() => { setStage('loading'); setAttempt((x) => x + 1) }}>Coba lagi</button>
        </div>
      )}
      {/* Pasang penanda sebelum frame WebGL pertama agar proyeksi awal tidak hilang. */}
      <div className="walk__pins" hidden={!ready || !map}>
        {stops.map((s,i) => {
          const state = areas.some(a => a.id === s.id) ? reports[s.id]?.status ?? 'unknown' : undefined
          const label = state ? s.title + ' · ' + words[state] : s.title
          return <button type="button" key={s.id} ref={(el) => { if (el) pins.current.set(s.id,el); else pins.current.delete(s.id) }}
            title={label} aria-label={`Masuk ke ${s.title}`} aria-description={state && words[state]}
            data-state={state} data-active={s.id === current} onClick={() => go(s.id)}>
            {i + 1}
          </button>
        })}
      </div>
      {ready && (
        <div className="walk__tools">
          <button type="button" className="walk__btn" aria-label="Perbesar" title="Perbesar" onClick={() => engine.current?.zoom(1.25)}><Icon name="zoom-in" /></button>
          <button type="button" className="walk__btn" aria-label="Perkecil" title="Perkecil" onClick={() => engine.current?.zoom(.8)}><Icon name="zoom-out" /></button>
          <button type="button" className="walk__btn" aria-label="Atur ulang pandangan" title="Atur ulang pandangan"
            onClick={() => map ? engine.current?.viewMap(true) : go(current)}><Icon name="rotate-2" /></button>
        </div>
      )}
      {stage !== 'loading' && <div className="walk__bottom">
        <div className="walk__row">
          <div className="walk__caption">
            <Band />
            {!ready && <p>Ilustrasi area</p>}
            <h2 aria-live="polite">{map ? 'Mau ke mana?' : selected.title}</h2>
            {!map && <Status id={selected.id} time />}
            {ready && queue && (map || current === 'kasir' || crowd[current]) && <small className="visitors-note">
              {map || crowd[current] ? 'Figur 3D menandai area ramai atau penuh. ' : ''}
              {(map || current === 'kasir') && 'Antrean kasir hanya ilustrasi.'}
            </small>}
            {ready && <p>{map ? 'Pilih nomor di denah untuk pindah area.' : 'Geser untuk menoleh. Tarik tuas untuk berjalan.'}</p>}
          </div>
          {ready && !map && <Joystick onMove={(x,y) => engine.current?.stick(x,y)} />}
        </div>
        <div className="walk__nav">
          <button className="walk__btn" aria-label="Titik sebelumnya" type="button" onClick={() => go(stops[(index+stops.length-1)%stops.length]!.id)}>
            <Icon name="chevron-left" />
          </button>
          <div className="walk__strip" ref={strip} role="group" aria-label="Pilih sudut pandang">
            {stops.map((s,i) => (
              <button key={s.id} aria-label={s.title} type="button" title={s.title} aria-pressed={current === s.id} onClick={() => go(s.id)}>
                <img src={s.small} width={120} height={80} alt="" />
                <span>{i+1}</span>
              </button>
            ))}
          </div>
          <button className="walk__btn" aria-label="Titik berikutnya" type="button" onClick={() => go(stops[(index+1)%stops.length]!.id)}>
            <Icon name="chevron-right" />
          </button>
        </div>
      </div>}
    </dialog>
  )
}

function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const pointer = useRef<number | null>(null)
  const steer = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (pointer.current !== e.pointerId) return
    const r = el.getBoundingClientRect()
    const dx = e.clientX - r.x - r.width / 2
    const dy = e.clientY - r.y - r.height / 2
    const radius = r.width * .29
    const norm = Math.max(radius, Math.hypot(dx, dy))
    el.style.setProperty('--dx', `${radius*dx/norm}px`)
    el.style.setProperty('--dy', `${radius*dy/norm}px`)
    onMove(dx/norm, -dy/norm)
  }
  const release = (e: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    e.currentTarget.style.removeProperty('--dx')
    e.currentTarget.style.removeProperty('--dy')
    onMove(0, 0)
  }
  return (
    <div className="joystick" role="group" aria-label="Kendali jalan. Gunakan W A S D pada keyboard."
      onPointerDown={(e) => {
        if (pointer.current !== null) return
        pointer.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        steer(e)
      }}
      onPointerMove={steer} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      <span><Icon name="arrows-move" size={24} /></span>
    </div>
  )
}
