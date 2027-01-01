import type { Camera, Object3D, Scene } from 'three'
import type { Conditions } from '../../app/site/conditions.ts'
import type { Profile } from './profile.ts'
import { centers, type Density } from './seating.ts'

export type Crowd = Record<string, Density>

// Ilustrasi hanya untuk area berkursi. Laporan staf tetap menjadi sumber status di situs.
export function crowdFrom(reports: Conditions): Crowd {
  const result: Crowd = {}
  for (const id of Object.keys(centers)) {
    const status = reports[id]?.status ?? 'unknown'
    if (status !== 'closed') result[id] = status
  }
  return result
}

// Kasir tidak punya data tersendiri. Antrean hanya ilustrasi suasana.
export function queueFor(states: Crowd) {
  const levels = Object.values(states)
  return levels.includes('full') ? 'full' : levels.includes('limited') ? 'limited' : null
}

type Cast = Awaited<ReturnType<typeof import('./visitors.ts').addVisitors>>
export type Role = 'staff' | 'seated' | 'guests'

export function guestLayers(states: Crowd): Role[] {
  if (queueFor(states)) return ['seated', 'guests']
  return Object.keys(states).length ? ['seated'] : []
}

export function visitorNote(states: Crowd, id: string, map = false) {
  if (id === 'kasir' && !map) return queueFor(states) ? 'Antrean kasir hanya ilustrasi.' : ''
  if (map) {
    if (queueFor(states)) return 'Pengunjung dan antrean kasir hanya ilustrasi.'
    if (!Object.keys(states).length) return ''
  } else if (!states[id]) return ''
  return 'Jumlah pengunjung hanya ilustrasi.'
}

export function createCrowd(scene: Scene, profile: Profile, draw: () => void, signal: AbortSignal, host: HTMLElement) {
  const cast: Partial<Record<Role, Cast>> = {}
  const loading = new Set<Role>()
  let current = ''
  let model: Object3D | undefined
  let latest: Crowd = {}
  let layers: Role[] = []
  let timer = 0
  let last = 0
  let seconds = 0
  let steps = 0
  let walking = false
  let visible = false
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible) {
      void prepare('staff')
      for (const role of layers) void prepare(role)
      draw()
    } else last = 0
  })
  observer.observe(host)
  motion.addEventListener('change', draw, {signal})

  function needed(role: Role) {
    return model && !signal.aborted && (role === 'staff' || layers.includes(role))
  }
  async function prepare(role: Role) {
    if (!visible || !needed(role) || loading.has(role) || cast[role]) return
    loading.add(role)
    try {
      const { addVisitors } = await import('./visitors.ts')
      if (!model || !needed(role)) return
      const actors = await addVisitors(scene, model, profile, role)
      if (!needed(role)) return actors.dispose()
      cast[role] = actors
      actors.place(latest)
      draw()
    } catch {
      release(role)
    } finally {
      loading.delete(role)
    }
  }
  function release(role: Role) {
    cast[role]?.dispose()
    delete cast[role]
  }
  return {
    attach(root: Object3D) {
      model = root
      void prepare('staff')
    },
    activeAt(id?: string) {
      return id === 'kasir' || Boolean(id && current && latest[id])
    },
    update(states: Crowd) {
      const key = Object.entries(states).sort().join('|')
      if (!model || signal.aborted) return
      if (key === current) {
        for (const role of layers) void prepare(role)
        return
      }
      current = key
      latest = states
      layers = guestLayers(states)
      if (!key) steps = 0
      for (const role of ['guests','seated'] as const) {
        if (!layers.includes(role)) release(role)
        else if (cast[role]) cast[role].place(states)
        else void prepare(role)
      }
      draw()
    },
    tick(now: number, camera: Camera | null) {
      if (!visible || !camera || document.hidden) { last = 0; return }
      if (motion.matches) {
        if (walking) {
          cast.guests?.pose(null)
          cast.seated?.pose(null)
        }
        walking = false
        last = 0
        return
      }
      const staff = cast.staff?.inView(camera)
      const guests = cast.guests && (staff || cast.guests.inView(camera))
      const seated = cast.seated?.inView(camera)
      if (!staff && !guests && !seated) { last = 0; return }
      const delta = last ? Math.max(0, Math.min(.18, (now - last) / 1000)) : 0
      seconds += delta
      last = now
      if (staff) cast.staff?.pose(seconds)
      if (guests || seated) {
        walking = true
        steps += delta
        if (guests) cast.guests?.pose(steps)
        if (seated) cast.seated?.pose(steps)
      }
      const fps = profile === 'desktop' ? 28 : profile === 'compact' ? (guests || seated ? 16 : 10) : 21
      if (!timer) timer = window.setTimeout(() => {
        timer = 0
        if (visible && !document.hidden && !signal.aborted) draw()
      }, 1000 / fps)
    },
    dispose() {
      observer.disconnect()
      window.clearTimeout(timer)
      release('guests')
      release('seated')
      release('staff')
      model = undefined
    },
  }
}
