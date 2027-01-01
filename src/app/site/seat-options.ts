import type { EffectiveStatus } from '../../domain/types.ts'
import { rankedAreas, type Conditions } from './conditions.ts'

export const roofs = ['Semua', 'Terbuka', 'Beratap', 'Meja panjang'] as const
export type SeatFilters = { roof: typeof roofs[number]; filter: EffectiveStatus | 'all' }

export function startingRoof(hash: string): SeatFilters['roof'] {
  if (hash === '#kondisi/beratap') return 'Beratap'
  if (hash === '#kondisi/panjang') return 'Meja panjang'
  return 'Semua'
}

export function seatOptions<T extends { id: string; name: string }>(
  areas: readonly T[], reports: Conditions, { roof, filter }: SeatFilters,
) {
  const state = (area: T) => reports[area.id]?.status ?? 'unknown'
  const sorted = rankedAreas(areas, reports)
  const reported = sorted.filter(a => state(a) !== 'unknown').length
  const filtered = sorted.filter(a => roof === 'Meja panjang'
    ? a.id === 'indoor' || a.id === 'teras'
    : roof === 'Semua' || (roof === 'Terbuka') === (a.id === 'halaman'))
  const checked = filtered.filter(a => state(a) !== 'unknown').length
  const selected = reported ? filter : 'all'
  const matches = filtered.filter(a => selected === 'all' || state(a) === selected)
  const only = matches.length === 1 ? matches[0] : undefined
  const best = filtered.find(a => state(a) === 'open')
  const busy = filtered.some(a => state(a) === 'limited')
  const full = filtered.filter(a => state(a) === 'full').length
  const closed = filtered.filter(a => state(a) === 'closed').length
  const blocked = matches.length > 0 && matches.every(a => state(a) === 'full' || state(a) === 'closed')
  const other = sorted.find(a => state(a) === 'open' && !matches.includes(a))
  const target = only?.name ?? (roof === 'Beratap' ? 'Area beratap' : roof === 'Meja panjang' ? roof : undefined)
  const path = only?.id ?? (roof === 'Beratap' ? 'beratap' : roof === 'Meja panjang' ? 'panjang' : '')
  return { state, reported, filtered, checked, selected, matches, only, best, busy, full, closed,
    blocked, other, path, question: blocked ? undefined : target }
}
