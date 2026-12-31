import { observeArea, type Observation } from '../../domain/selectors.ts'
import type { AreaStatus, EffectiveStatus } from '../../domain/types.ts'

export type Reading = { id: string; status: AreaStatus; at: string }
export type Conditions = Record<string, Observation | undefined>
export const validSeconds = 600
export const words: Record<EffectiveStatus, string> = {
  open: 'Longgar', limited: 'Ramai', full: 'Penuh', closed: 'Tutup', unknown: 'Belum dicek',
}
export function readings(rows: Reading[], at: number): Conditions {
  const board: Conditions = {}
  for (const row of rows) {
    if (!row || typeof row.at !== 'string' || typeof row.id !== 'string') continue
    board[row.id] = observeArea({
      id: row.id, name: row.id, active: true, needs_recheck: false,
      status: row.status, observed_at: row.at, version: 1,
    }, at, validSeconds)
  }
  return board
}
const wib = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta', hourCycle: 'h23',
})
export const checkTime = (report?: Observation) =>
  report?.checkedAt && report.status !== 'unknown' ? 'Dicek ' + wib.format(new Date(report.checkedAt)) + ' WIB'
    : report?.why === 'stale' ? 'Perlu dicek ulang' : 'Tanyakan ke pengelola'

const order: EffectiveStatus[] = ['open', 'limited', 'unknown', 'full', 'closed']
const stamp = (report?: Observation) =>
  report?.checkedAt && report.status !== 'unknown' ? Date.parse(report.checkedAt) : 0

// Dahulukan pilihan yang masih longgar, lalu laporan terbaru dari kelompok yang sama.
export function rankedAreas<T extends { id: string }>(areas: readonly T[], reports: Conditions) {
  return [...areas].sort((a, b) => {
    const left = reports[a.id], right = reports[b.id]
    return order.indexOf(left?.status ?? 'unknown') - order.indexOf(right?.status ?? 'unknown')
      || stamp(right) - stamp(left)
  })
}

export function nextCheck<T extends { id: string }>(areas: readonly T[], reports: Conditions) {
  const missing = areas.filter(a => !stamp(reports[a.id]))
  const next = missing[0] ?? [...areas].sort((a, b) => stamp(reports[a.id]) - stamp(reports[b.id]))[0]
  return { next, count: areas.length - missing.length }
}

export function expiryTime(report?: Observation) {
  const at = stamp(report)
  return at ? wib.format(new Date(at + validSeconds * 1000)) + ' WIB' : ''
}
