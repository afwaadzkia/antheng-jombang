import type { EffectiveStatus } from '../../domain/types.ts'
import type { Profile } from './profile.ts'

export type Density = Exclude<EffectiveStatus, 'closed'>

// Pilih titik yang berhadapan di meja yang sama. Koordinat hanya untuk
// mencari kursi pada model, bukan data jumlah tamu atau ketersediaan kursi.
export const centers: Record<string, [number,number][]> = {
  teras: [[3.65,-9.32],[1.17,-9.32],[8.61,-9.32],[-1.31,-9.32],[11.09,-5.95],[3.65,-2.45],[-1.31,-5.95],[6.13,-2.45]],
  halaman: [[-4.26,-23.02],[-6.74,-19.94],[-1.78,-19.94],[-9.22,-19.94],[1.78,-23.02],[6.74,-16.06],[4.26,-12.98],[9.22,-19.94],[-4.26,-16.06],[-9.22,-16.06],[4.26,-23.02],[-6.74,-12.98]],
  'teras-belakang': [[-6.47,-30.04],[-8.95,-30.04],[.97,-30.04],[-11.43,-30.04],[.97,-26.43],[5.93,-30.04],[-6.47,-26.43],[8.41,-26.43]],
  selasar: [[-14.06,-21.38],[-14.06,-25.23],[-14.06,-27.6],[-17.43,-24.62],[-14.06,-19.15],[-17.43,-29.58],[-17.43,-17.18],[-14.06,-14.62]],
  indoor: [[-22.75,-24.50],[-22.75,-26.15],[-22.75,-27.79],[-20.15,-19.61],[-22.75,-25.33],[-22.75,-26.97],[-24.2,-17.24],[-20.15,-14.86]],
}

export function seatBudget(status: Density, profile: Profile) {
  if (status === 'open' || status === 'unknown') return 2
  const busy = status === 'limited'
  if (profile === 'compact') return busy ? 5 : 8
  if (profile === 'mobile') return busy ? 6 : 10
  return busy ? 8 : 16
}

// Dua orang yang terlihat dari pintu masuk tiap area. Mereka tetap di kursi
// yang sama saat laporan berubah. Ponsel bisa dipegang satu atau dua tangan.
type Activity = 'work' | 'sip' | 'talk' | 'reply' | 'listen' | 'phone' | 'scroll'
const pairs: Record<string, [Activity, Activity]> = {
  teras: ['reply', 'talk'],
  halaman: ['reply', 'sip'],
  'teras-belakang': ['scroll', 'sip'],
  selasar: ['work', 'phone'],
  indoor: ['work', 'sip'],
}

// Tamu tambahan menggunakan model pendengar yang dimuat bersama antrean.
const groups: [Activity, Activity][] = [
  ['talk', 'listen'], ['listen', 'sip'], ['scroll', 'listen'],
  ['sip', 'reply'], ['listen', 'phone'], ['reply', 'talk'],
]

export function seating(id: string, status: Density, profile: Profile) {
  const tables = centers[id]
  const first = pairs[id]
  if (!tables || !first) return []
  const budget = seatBudget(status, profile)
  const layout: { table: number; side: number; position: number; activity: Activity }[] = []
  const pair = id === 'teras' || id === 'teras-belakang' || id === 'halaman' ? 1 : 0
  const firstSide = id === 'indoor' ? 1 : -1
  layout.push({ table: pair, side: firstSide, position: 0, activity: first[0] })
  layout.push({ table: id === 'indoor' ? 4 : pair, side: -firstSide, position: 0, activity: first[1] })
  const order = id === 'indoor' ? [1,2,5,3,6,7] : tables.keys()
  let next = Object.keys(pairs).indexOf(id)
  for (const i of order) {
    if (layout.length >= budget) break
    if (i === pair || (id === 'indoor' && i === 4)) continue
    const group = groups[next++ % groups.length]!
    for (const side of [-1, 1]) {
      if (layout.length >= budget) break
      if (id === 'indoor' && i === 2 && side === 1) continue
      const activity = id === 'indoor' && i === 2 ? 'work' : group[side === 1 ? 1 : 0]
      layout.push({ table: i, side, position: i % 2, activity })
    }
  }
  return layout
}
