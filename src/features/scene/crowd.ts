import type { Object3D, Scene } from 'three'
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

// Muat setelah model utama tampil. Abaikan hasil unduhan jika laporan sudah berubah.
export function createCrowd(scene: Scene, profile: Profile, draw: () => void, signal: AbortSignal) {
  let release: (() => void) | undefined
  let current = ''
  let model: Object3D | undefined
  return {
    attach(root: Object3D) { model = root },
    update(states: Crowd) {
      const key = Object.entries(states).sort().join('|')
      if (current === key || !model || signal.aborted) return
      current = key
      if (release) { release(); release = undefined; draw() }
      if (!key) return
      const root = model
      void import('./visitors.ts').then(({ addVisitors }) => {
        if (signal.aborted || key !== current || release) return
        release = addVisitors(scene, root, states, profile)
        draw()
      }).catch(() => { if (current === key) current = '' })
    },
    dispose() { release?.(); model = undefined },
  }
}
