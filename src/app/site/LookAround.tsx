import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import {
  IconArrowLeft, IconArrowRight, IconBook2, IconChevronLeft, IconHome, IconMessageCircle,
  IconNavigationFilled, IconView360,
} from '@tabler/icons-react'
import { Status, useBoard } from './ConditionsPanel.tsx'
import { crowdFrom, queueFor } from '../../features/scene/crowd.ts'
import { stopIds } from '../../features/tour/path.ts'
import type { Viewer } from '../../features/scene/viewer.ts'
import { bearing, dragAngles, forward, lookPose, pan, returnYaw, type Direction } from '../../features/tour/look.ts'
import '../../styles/look.css'

interface Props {
  viewer: Viewer
  index: number
  title: string
  focus: number
  ask?: () => void
  exit: () => void
  home: () => void
}

interface Drag {
  id: number
  x: number
  y: number
  time: number
  velocity: Direction
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function LookAround({ viewer, index, title, focus, ask, exit, home }: Props) {
  const surface = useRef<HTMLDivElement>(null)
  const compass = useRef<HTMLSpanElement>(null)
  const degrees = useRef<HTMLSpanElement>(null)
  const direction = useRef<Direction>(forward)
  const blend = useRef(0)
  const drag = useRef<Drag | null>(null)
  const turnFrame = useRef(0)
  const [hint, setHint] = useState(true)
  const { reports } = useBoard()
  const crowd = crowdFrom(reports)
  const area = stopIds[index - 1]!

  function renderView() {
    const view = direction.current
    viewer.setProgress(index, focus, lookPose(index, view, blend.current))
    if (compass.current) compass.current.style.transform = 'rotate(' + view.yaw + 'deg)'
    if (degrees.current) degrees.current.textContent = bearing(view.yaw) + '°'
  }

  useLayoutEffect(() => {
    surface.current?.focus({ preventScroll: true })
    const start = performance.now()
    let frame = 0
    const open = (now: number) => {
      const t = reduced() ? 1 : Math.min(1, Math.max(0, (now - start) / 420))
      blend.current = t * t * (3 - 2 * t)
      renderView()
      if (t < 1) frame = requestAnimationFrame(open)
    }
    open(start)
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(turnFrame.current)
    }
  }, [index, focus, viewer])

  function turnTo(goal: Direction, duration = 340) {
    setHint(false)
    cancelAnimationFrame(turnFrame.current)
    const origin = direction.current
    const start = performance.now()
    const tick = (now: number) => {
      const t = reduced() ? 1 : Math.min(1, Math.max(0, (now - start) / duration))
      const ease = 1 - (1 - t) ** 3
      direction.current = pan(origin, (goal.yaw - origin.yaw) * ease, (goal.pitch - origin.pitch) * ease)
      renderView()
      if (t < 1) turnFrame.current = requestAnimationFrame(tick)
    }
    tick(start)
  }

  function reset() {
    turnTo({ yaw: returnYaw(direction.current.yaw), pitch: 0 }, 440)
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    cancelAnimationFrame(turnFrame.current)
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, velocity: forward }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const last = drag.current
    if (!last || last.id !== event.pointerId) return
    const area = event.currentTarget
    const delta = dragAngles(event.clientX - last.x, event.clientY - last.y, area.clientWidth, area.clientHeight)
    const dt = Math.max(8, event.timeStamp - last.time)
    last.velocity = { yaw: delta.yaw / dt, pitch: delta.pitch / dt }
    last.x = event.clientX
    last.y = event.clientY
    last.time = event.timeStamp
    direction.current = pan(direction.current, delta.yaw, delta.pitch)
    if (hint) setHint(false)
    renderView()
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const last = drag.current
    if (!last || last.id !== event.pointerId) return
    drag.current = null
    if (event.type !== 'pointerup' || reduced() || event.timeStamp - last.time > 65) return
    const glide = (speed: number) => Math.max(-24, Math.min(24, speed * 64))
    if (Math.hypot(last.velocity.yaw, last.velocity.pitch) > .035)
      turnTo(pan(direction.current, glide(last.velocity.yaw), glide(last.velocity.pitch)), 240)
  }

  function onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const step = event.shiftKey ? 45 : 15
    switch (event.key) {
      case 'ArrowRight': turnTo(pan(direction.current, step, 0), 180); break
      case 'ArrowLeft': turnTo(pan(direction.current, -step, 0), 180); break
      case 'ArrowUp': turnTo(pan(direction.current, 0, step), 180); break
      case 'ArrowDown': turnTo(pan(direction.current, 0, -step), 180); break
      case 'Home': reset(); break
      case 'Escape': exit(); break
      default: return
    }
    event.preventDefault()
  }

  return (
    <div className="look" onKeyDown={onKey}>
      <div className="look-surface" tabIndex={0} ref={surface} role="group"
        aria-label={'Panorama 360° ' + title + '. Geser atau tekan tombol panah untuk melihat sekeliling. Home untuk arah awal dan Escape untuk keluar.'}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
        onPointerCancel={endDrag} onLostPointerCapture={endDrag} />
      <div className="frame walk-top">
        <button onClick={home}><IconHome /> Denah</button>
        <button onClick={exit}><IconChevronLeft /> Kembali</button>
      </div>
      <div className="frame look-bottom">
        <div className="look-title">
          <p><IconView360 /> Panorama 360°</p>
          <h2>{title}</h2>
          <Status id={area} time />
          {area === 'kasir' && queueFor(crowd) && <small className="visitors-note">Antrean kasir hanya ilustrasi.</small>}
          {crowd[area] && <small className="visitors-note">Figur 3D menandai area ramai atau penuh.</small>}
        </div>
        <div className="look-turn" role="group" aria-label="Arah pandang">
          <button aria-label="Lihat ke kiri" onClick={() => turnTo(pan(direction.current, -45, 0))}><IconArrowLeft /></button>
          <button aria-label="Kembalikan arah awal" title="Kembalikan arah awal" onClick={reset}>
            <span ref={compass}><IconNavigationFilled /></span><span ref={degrees}>0°</span>
          </button>
          <button aria-label="Lihat ke kanan" onClick={() => turnTo(pan(direction.current, 45, 0))}><IconArrowRight /></button>
        </div>
        <div className="look-action">
          {ask && <button className="pill" onClick={ask}><IconMessageCircle /> Tanya tempat</button>}
          {index === 4 && <a href="#menu" className="pill"><IconBook2 /> Lihat menu</a>}
        </div>
        <span className="look-hint" aria-hidden={!hint}>Geser untuk melihat sekeliling</span>
      </div>
    </div>
  )
}
