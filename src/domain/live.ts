import { isAreaStatus } from './selectors.ts'
import { readings, validSeconds, type Reading } from '../app/site/conditions.ts'

/** Tanggal ponsel pengunjung bisa berbeda dari jam server. Semua waktu dari API dalam detik. */
export function parseBoard(value: unknown, ids: string[]) {
  if (!value || typeof value !== 'object' || !('now' in value) || !('areas' in value)
    || typeof value.now !== 'number' || !Number.isSafeInteger(value.now) || value.now <= 0
    || !Array.isArray(value.areas) || value.areas.length !== ids.length) {
    throw new Error('Laporan tidak lengkap.')
  }
  const now = value.now
  const versions: Record<string, number> = {}
  const reports: Reading[] = []
  for (const row of value.areas) {
    if (!row || typeof row.id !== 'string' || !ids.includes(row.id) || Object.hasOwn(versions, row.id)
      || !Number.isSafeInteger(row.version) || row.version < 0) throw new Error('Versi area tidak valid.')
    versions[row.id] = row.version
    if (isAreaStatus(row.status) && Number.isSafeInteger(row.at) && row.at > 0
      && row.at <= now && now - row.at < validSeconds) {
      reports.push({ id: row.id, status: row.status, at: new Date(row.at * 1000).toISOString() })
    }
  }
  return { versions, reports: readings(reports, now * 1000) }
}
