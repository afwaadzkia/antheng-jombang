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
