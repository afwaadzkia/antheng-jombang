import type { Camera, Object3D, Scene } from 'three'
import type { Conditions } from '../../app/site/conditions.ts'
import type { Profile } from './profile.ts'

export type Crowd = Record<string, 'limited' | 'full'>

export function crowdFrom(reports: Conditions): Crowd {
  const result: Crowd = {}
  for (const [id, row] of Object.entries(reports)) {
    if (row?.status === 'limited' || row?.status === 'full') result[id] = row.status
  }
  return result
}

// Kasir tidak punya data tersendiri. Antrean hanya ilustrasi suasana.
export function queueFor(states: Crowd) {
  const levels = Object.values(states)
  return levels.includes('full') ? 'full' : levels.includes('limited') ? 'limited' : null
}

type Cast = Awaited<ReturnType<typeof import('./visitors.ts').addVisitors>>
type Role = 'staff' | 'guests'

export function createCrowd(scene: Scene, profile: Profile, draw: () => void, signal: AbortSignal, host: HTMLElement) {
  const cast: Partial<Record<Role, Cast>> = {}
  const loading = new Set<Role>()
  let current = ''
  let model: Object3D | undefined
  let latest: Crowd = {}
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
      if (current) void prepare('guests')
      draw()
    } else last = 0
  })
  observer.observe(host)
  motion.addEventListener('change', draw, {signal})

  function needed(role: Role) {
    return model && !signal.aborted && (role === 'staff' || current)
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
      if (role === 'guests') steps = 0
      actors.place(latest)
      draw()
    } catch {
      release(role)
      if (role === 'guests') current = ''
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
      if (current === key || !model || signal.aborted) return
      current = key
      latest = states
      if (!key) { release('guests'); draw() }
      else if (cast.guests) { cast.guests.place(states); draw() }
      else void prepare('guests')
    },
    tick(now: number, camera: Camera | null) {
      if (!visible || !camera || document.hidden) { last = 0; return }
      if (motion.matches) {
        if (walking) cast.guests?.pose(null)
        walking = false
        last = 0
        return
      }
      const staff = cast.staff?.inView(camera)
      const guests = cast.guests && (staff || cast.guests.inView(camera))
      if (!staff && !guests) { last = 0; return }
      const delta = last ? Math.max(0, Math.min(.18, (now - last) / 1000)) : 0
      seconds += delta
      last = now
      if (staff) cast.staff?.pose(seconds)
      if (guests) {
        walking = true
        steps += delta
        cast.guests?.pose(steps)
      }
      const fps = profile === 'desktop' ? 28 : profile === 'compact' ? (guests ? 16 : 10) : 21
      if (!timer) timer = window.setTimeout(() => {
        timer = 0
        if (visible && !document.hidden && !signal.aborted) draw()
      }, 1000 / fps)
    },
    dispose() {
      observer.disconnect()
      window.clearTimeout(timer)
      release('guests')
      release('staff')
      model = undefined
    },
  }
}
