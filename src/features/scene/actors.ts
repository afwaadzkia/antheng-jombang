import { Group, type Camera, type Object3D, type Scene } from 'three'
import { guestLayers, type Crowd, type Role } from './crowd.ts'
import type { Profile } from './profile.ts'
import { loadModel } from './model-data.ts'
import { addVisitors } from './visitors.ts'
import people from '../../assets/site/pengunjung.glb?url'
import seatedPeople from '../../assets/site/duduk.glb?url'
import cashier from '../../assets/site/petugas.glb?url'

type Cast = Awaited<ReturnType<typeof addVisitors>>
const assets = { staff: cashier, seated: seatedPeople, guests: people }
const figures = new Map<Role, Promise<ArrayBuffer>>()

function readFigure(role: Role) {
  let result = figures.get(role)
  if (!result) {
    result = loadModel(assets[role]).catch(error => {
      figures.delete(role)
      throw error
    })
    figures.set(role, result)
  }
  return result
}

export function createCrowd(scene: Scene, profile: Profile, draw: () => void, signal: AbortSignal, host: HTMLElement) {
  const group = new Group()
  scene.add(group)
  const cast: Partial<Record<Role, Cast>> = {}
  const loading = new Set<Role>()
  const retries = new Map<Role, number>()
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
  function start() {
    void prepare('staff')
    for (const role of layers) void prepare(role)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible) {
      start()
      draw()
    } else last = 0
  })
  observer.observe(host)
  motion.addEventListener('change', draw, {signal})
  window.addEventListener('online', start, {signal})

  function needed(role: Role) {
    return !signal.aborted && (role === 'staff' || layers.includes(role))
  }
  async function prepare(role: Role, retry = true) {
    if (!visible || !needed(role) || loading.has(role) || cast[role] || retries.has(role)) return
    loading.add(role)
    try {
      // GLB boleh tiba sebelum bangunan siap. Posisi kursi baru
      // dicari setelah proses penggabungan perabot selesai.
      const buffer = await readFigure(role)
      if (!model || !needed(role)) return
      const actors = await addVisitors(group, model, profile, role, buffer)
      if (!needed(role)) return actors.dispose()
      cast[role] = actors
      actors.place(latest)
      draw()
    } catch {
      release(role)
      if (retry && needed(role) && navigator.onLine) {
        retries.set(role, window.setTimeout(() => {
          retries.delete(role)
          void prepare(role, false)
        }, 900))
      }
    } finally {
      loading.delete(role)
    }
  }
  function release(role: Role) {
    window.clearTimeout(retries.get(role))
    retries.delete(role)
    cast[role]?.dispose()
    delete cast[role]
  }
  return {
    group,
    attach(root: Object3D) {
      model = root
      start()
    },
    activeAt(id?: string) {
      return id === 'kasir' || Boolean(id && current && latest[id])
    },
    update(states: Crowd) {
      const key = Object.entries(states).sort().join('|')
      if (signal.aborted) return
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
      if (profile !== 'desktop') {
        cast.seated?.filter(camera)
        cast.guests?.filter(camera)
      }
      if (!visible || !camera || document.hidden) { last = 0; return false }
      if (motion.matches) {
        if (walking) {
          cast.guests?.pose(null)
          cast.seated?.pose(null)
        }
        walking = false
        last = 0
        return false
      }
      const staff = cast.staff?.inView(camera)
      const guests = cast.guests && (staff || cast.guests.inView(camera))
      const seated = cast.seated?.inView(camera)
      if (!staff && !guests && !seated) { last = 0; return false }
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
      // Jadwalkan sebelum v-sync berikutnya. Jangan tambahkan durasi gambar
      // bingkai sebelumnya ke jeda animasi.
      const fps = profile === 'compact' ? 24 : 30
      if (!timer) timer = window.setTimeout(() => {
        timer = 0
        if (visible && !document.hidden && !signal.aborted) draw()
      }, Math.max(0, now + 1000 / fps - performance.now() - 8))
      return true
    },
    dispose() {
      observer.disconnect()
      window.clearTimeout(timer)
      release('guests')
      release('seated')
      release('staff')
      group.removeFromParent()
      model = undefined
    },
  }
}
