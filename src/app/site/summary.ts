import { rankedAreas, type Conditions } from './conditions.ts'

// Setiap area hanya masuk satu kelompok. Status kosong tidak dianggap longgar.
export function summarizeAreas<T extends { id: string; name: string }>(areas: readonly T[], reports: Conditions) {
  const sorted = rankedAreas(areas, reports)
  const counts = { open: 0, limited: 0, full: 0, closed: 0, unknown: 0 }
  for (const area of areas) counts[reports[area.id]?.status ?? 'unknown']++
  const { open, limited, full, closed, unknown } = counts
  const known = areas.length - unknown
  const title = open === 1 ? sorted[0]!.name + ' longgar'
    : open ? open + ' area longgar'
    : full === areas.length ? 'Semua area penuh'
    : closed === areas.length ? 'Semua area tutup'
    : full + closed === areas.length ? 'Semua penuh atau tutup'
    : limited ? limited + ' area ramai'
    : full ? full + ' area penuh'
    : closed ? closed + ' area tutup' : ''
  const mixedBlocked = full + closed === areas.length && full && closed
  const rest = [
    open && limited && limited + ' ramai',
    full && (open || limited || mixedBlocked) && full + ' penuh',
    closed && (open || limited || full) && closed + ' tutup',
    unknown && unknown + ' belum dicek',
  ].filter(Boolean)
  const detail = !known ? 'Belum dicek oleh staf'
    : full === areas.length || closed === areas.length ? 'Lihat semua area'
    : rest.join(' · ') || 'Lihat semua area'
  return { sorted, title, detail, known, signal: open ? 'open' : limited ? 'limited' : full ? 'full' : 'closed',
    ask: !known || full + closed === areas.length }
}
