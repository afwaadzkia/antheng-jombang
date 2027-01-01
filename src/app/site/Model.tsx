import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import {
  IconArrowRight, IconChevronLeft, IconChevronRight, IconHome, IconMaximize, IconMinus, IconPlus, IconRotate, IconRotateClockwise,
} from '@tabler/icons-react'
import { crowdFrom } from '../../features/scene/crowd.ts'
import { prepareDetail } from '../../features/scene/detail.ts'
import { deviceProfile } from '../../features/scene/profile.ts'
import { type Viewer, type ViewerReady, createViewer } from '../../features/scene/viewer.ts'
import { parseManifest, parseCamera } from '../../features/scene/manifest.ts'
import { destinations, zoneAt, type Destination } from '../../features/tour/destinations.ts'
import manifest from '../../../public-demo/scene.json'
import { camera } from '../../../public-demo/katalog.json'
import horizonUrl from '../../assets/site/hd/Latar6144.webp'
import poster from '../../assets/site/ringan/denah.webp'
import gate from '../../assets/site/hd/P_Pintu_Sela4096.webp'
import entry from '../../assets/site/hd/P_Masuk_Sela4096.webp'
import front from '../../assets/site/hd/P_Depan_Sela4096.webp'
import counter from '../../assets/site/hd/P_Kasir_Sela4096.webp'
import garden from '../../assets/site/teras/P_Halaman_Sela4096.webp'
import terrace from '../../assets/site/teras/P_Teras_Sela4096.webp'
import gallery from '../../assets/site/teras/P_Selasar_Sela4096.webp'
import room from '../../assets/site/teras/P_Indoor_Sela4096.webp'
import { areas, type Area } from './areas.ts'
import { Status, useBoard } from './ConditionsPanel.tsx'
import { rankedAreas, words } from './conditions.ts'
import { Dialog } from './Details.tsx'

const panoramas = { 1: gate, 2: entry, 3: front, 4: counter, 5: garden, 6: terrace, 7: gallery, 8: room }
const scene = parseManifest(manifest)
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

interface Props {
  stills: readonly string[]
  expanded: boolean
  initial?: string
  start: () => void
  visit: (destination: Destination) => void
  onViewer: (viewer: Viewer | null) => void
  expand: (group?: string) => void
  close: () => void
}

export default function Model({ stills, expanded, initial, start, visit, onViewer, expand, close }: Props) {
  const { reports } = useBoard()
  // Ikuti rekomendasi beranda sampai pengunjung menelusuri area sendiri.
  const [chosen, setChosen] = useState<Area>()
  const area = chosen ?? rankedAreas(areas, reports)[0]!
  const changeArea = (step: number) => setChosen(areas[(areas.indexOf(area) + step + areas.length) % areas.length])
  const holder = useRef<HTMLDivElement>(null)
  const [host] = useState(() => document.createElement('div'))
  const [anchor] = useState(() => document.createElement('div'))
  const viewer = useRef<Viewer | null>(null)
  const markers = useRef(new Map<string, HTMLButtonElement>())
  const [drawn, setDrawn] = useState(false)
  const [open, setOpen] = useState(true)
  const [ready, setReady] = useState<ViewerReady | null>(null)
  const initialCrowd = useEffectEvent(() => crowdFrom(reports))
  useEffect(() => {
    viewer.current?.setCrowd(crowdFrom(reports))
  }, [reports])
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  // Pindahkan kanvas yang sama ke dalam dialog tanpa mengunduh atau membuat model kedua.
  useLayoutEffect(() => {
    host.className = 'model-host'
    anchor.className = 'model-anchor'
    holder.current!.append(anchor, host)
    if (expanded) viewer.current?.setProgress(0, 0.5)
    return () => {
      host.remove()
      anchor.remove()
    }
  }, [expanded, host, anchor])

  useLayoutEffect(() => {
    onViewer(ready && !expanded ? viewer.current : null)
    return () => onViewer(null)
  }, [ready, expanded, onViewer])

  const pick = useEffectEvent(pickArea)

  useEffect(() => {
    let active = true
    const fail = () => {
      if (!active) return
      setFailed(true)
      setDrawn(false)
      setReady(null)
      viewer.current?.dispose()
      viewer.current = null
    }
    function startViewer() {
      if (!active) return
      const instance = createViewer({
        host, anchor, centered: true, detail: prepareDetail, horizonUrl, panoramas, stills, manifest: scene, camera: parseCamera(camera),
        reducedMotion,
        pickZone: (origin, direction) => zoneAt(destinations, origin, direction),
        onPick: id => pick(id),
        onFrame: place => {
          for (const zone of destinations) {
            const marker = markers.current.get(zone.id)
            if (!marker) continue
            const point = place(zone.point)
            marker.hidden = !point
            if (point) marker.style.translate = point.left + 'px ' + point.top + 'px'
          }
        },
        onIntroEnd: () => { if (active) setDrawn(true) }, onLost: fail,
      })
      viewer.current = instance
      instance.setCrowd(initialCrowd())
      instance.ready.then(info => { if (active && viewer.current) setReady(info) }, fail)
    }
    function begin() {
      try { startViewer() } catch { fail() }
    }
    // Dahulukan respons gulir dan sentuhan ketika konteks WebGL pertama dibuat.
    let idle: number | undefined
    if (deviceProfile() !== 'desktop' && typeof window.requestIdleCallback === 'function') {
      idle = window.requestIdleCallback(begin, { timeout: 220 })
    } else begin()
    return () => {
      active = false
      if (idle !== undefined) window.cancelIdleCallback(idle)
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [attempt, host, anchor, stills])

  useEffect(() => {
    setOpen(true)
  }, [expanded, initial])

  useEffect(() => {
    if (!ready || !viewer.current) return
    viewer.current.setRoofOpen(open)
    viewer.current.select(initial ?? null)
  }, [initial, ready, open])

  function pickArea(id: string) {
    const target = destinations.find(zone => zone.id === id)
    if (target) visit(target)
  }

  function reset() {
    viewer.current?.reset()
    setOpen(true)
    viewer.current?.select(null)
  }

  const diagram = (
    <div className="model">
      <div ref={holder} />
      <div className="map-pins" hidden={!drawn || !open} role="group" aria-label="Jalan langsung ke area">
        {destinations.map(zone => (
          <button key={zone.id} className="map-pin" data-state={zone.id === 'kasir' ? undefined : reports[zone.id]?.status ?? 'unknown'}
            aria-description={zone.id === 'kasir' ? undefined : words[reports[zone.id]?.status ?? 'unknown']} aria-label={'Jalan ke ' + zone.label}
            ref={node => { if (node) markers.current.set(zone.id, node); else markers.current.delete(zone.id) }}
            data-preview={!expanded && area.id === zone.id}
            onClick={() => visit(zone)}>
            <span>{zone.label}{zone.id !== 'kasir' && ' · ' + words[reports[zone.id]?.status ?? 'unknown']}</span>
          </button>
        ))}
      </div>
      {!ready && <img className="poster" src={poster} alt="Denah Antheng Jombang dari atas" />}
      {ready && <div className="tools" role="group" aria-label="Kontrol kamera">
        <button aria-label="Putar kiri" onClick={() => viewer.current?.turn(-30)}><IconRotate /></button>
        <button aria-label="Putar kanan" onClick={() => viewer.current?.turn(30)}><IconRotateClockwise /></button>
        <button aria-label="Perkecil" onClick={() => viewer.current?.zoom(0.8)}><IconMinus /></button>
        <button aria-label="Perbesar" onClick={() => viewer.current?.zoom(1.25)}><IconPlus /></button>
        <button aria-label="Kembali ke tampilan awal" onClick={reset}><IconHome /></button>
        {!expanded && <button className="expand-map" aria-label="Perluas denah 3D" title="Perluas denah dan atur kamera" onClick={() => expand()}><IconMaximize /></button>}
      </div>}
      {ready && !expanded && <div className="area-dial" role="group" aria-label="Pilih area di denah">
        <button aria-label="Sorot area sebelumnya" onClick={() => changeArea(-1)}><IconChevronLeft /></button>
        <button className="area-shortcut" onClick={() => pickArea(area.id)}>
          <img src={area.thumb} alt="" key={area.id} fetchPriority="low" />
          <span aria-live="polite">{area.name}<Status id={area.id} /></span>
          <IconArrowRight />
        </button>
        <button aria-label="Sorot area berikutnya" onClick={() => changeArea(1)}><IconChevronRight /></button>
      </div>}
      {!ready && <div className="model-status" role="status">
        {failed ? <button onClick={() => {
          setFailed(false)
          setAttempt(attempt + 1)
        }}>Denah belum bisa dibuka. Coba lagi</button> : 'Menyiapkan denah…'}
      </div>}
    </div>
  )
  if (!expanded) return diagram
  return (
    <Dialog type="model" title="Denah 3D" close={close}>
      {diagram}
      {ready && <div className="model-footer">
          <div className="switches">
            {destinations.map(zone => <button key={zone.id} onClick={() => visit(zone)}>{zone.label}</button>)}
            {ready.hasRoof && <button onClick={() => setOpen(!open)}>{open ? 'Tutup atap' : 'Buka atap'}</button>}
          </div>
          <button className="inline-action" onClick={start}>Masuk <IconArrowRight /></button>
      </div>}
    </Dialog>
  )
}
