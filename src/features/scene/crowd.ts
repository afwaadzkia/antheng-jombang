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

export function createCrowd(scene: Scene, profile: Profile, draw: () => void, signal: AbortSignal, host: HTMLElement) {
  let cast: Awaited<ReturnType<typeof import('./visitors.ts').addVisitors>> | undefined
  let current = ''
  let model: Object3D | undefined
  let latest: Crowd = {}
  let loading = false
  let timer = 0
  let visible = false
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const delay = 1000 / (profile === 'desktop' ? 24 : profile === 'compact' ? 12 : 18)
  const observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible && cast) draw()
  })
  observer.observe(host)
  motion.addEventListener('change', draw, {signal})

  async function prepare() {
    loading = true
    try {
      const { addVisitors } = await import('./visitors.ts')
      if (!model || signal.aborted || !current) return
      const actors = await addVisitors(scene, model, profile)
      if (!model || signal.aborted || !current) return actors.dispose()
      cast = actors
      cast.place(latest)
      draw()
    } catch {
      cast?.dispose()
      cast = undefined
      current = ''
    } finally {
      loading = false
    }
  }
  function release() {
    window.clearTimeout(timer)
    timer = 0
    cast?.dispose()
    cast = undefined
  }
  return {
    attach(root: Object3D) { model = root },
    activeAt(id?: string) {
      return Boolean(id && current && (id === 'kasir' || latest[id]))
    },
    update(states: Crowd) {
      const key = Object.entries(states).sort().join('|')
      if (current === key || !model || signal.aborted) return
      current = key
      latest = states
      if (!key) { release(); draw() }
      else if (cast) { cast.place(states); draw() }
      else if (!loading) void prepare()
    },
    tick(now: number, camera: Camera | null) {
      if (!cast || !visible || !camera || motion.matches || document.hidden || !cast.inView(camera)) return
      cast.clock.value = now / 1000
      if (!timer) timer = window.setTimeout(() => {
        timer = 0
        if (visible && !document.hidden && !signal.aborted) draw()
      }, delay)
    },
    dispose() {
      observer.disconnect()
      release()
      model = undefined
    },
  }
}
