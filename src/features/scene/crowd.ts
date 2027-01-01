import type { Conditions } from '../../app/site/conditions.ts'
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
