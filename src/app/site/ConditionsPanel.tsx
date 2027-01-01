import { createContext, useContext } from 'react'
import { IconChevronRight } from '@tabler/icons-react'
import { areas } from './areas.ts'
import { checkTime, rankedAreas, words, type Conditions } from './conditions.ts'

export const Board = createContext<{ reports: Conditions; ribbon?: string; error?: boolean; live?: boolean; pending?: boolean; refresh?: () => Promise<void> }>({ reports: {} })
export const useBoard = () => useContext(Board)

export function Status({ id, time = false }: { id: string; time?: boolean }) {
  const { reports, pending, error } = useBoard()
  if (!areas.some(a => a.id === id)) return null
  const row = reports[id]
  const status = row?.status ?? 'unknown'
  return <span className="density" data-state={status}>
    <i key={status} aria-hidden="true" />{pending ? 'Mengecek…' : error ? 'Info belum tersedia' : words[status]}
    {time && status !== 'unknown' && <small>{checkTime(row)}</small>}
  </span>
}

export function Summary({ open, hero = false }: { open: () => void; hero?: boolean }) {
  const { reports, error, pending } = useBoard()
  const sorted = rankedAreas(areas, reports)
  const count = (status: string) => sorted.filter(a => reports[a.id]?.status === status).length
  const quiet = count('open'), busy = count('limited'), full = count('full'), closed = count('closed')
  const known = quiet + busy + full + closed
  const best = sorted[0]!
  const title = quiet === 1 ? best.name + ' longgar'
    : quiet ? quiet + ' area longgar'
    : full === areas.length ? 'Semua area penuh'
    : closed === areas.length ? 'Semua area tutup'
    : full + closed === areas.length ? 'Semua penuh atau tutup'
    : busy ? busy + ' area ramai'
    : full ? full + ' area penuh'
    : closed ? closed + ' area tutup'
    : hero ? 'Cek kondisi ' + areas.length + ' area' : 'Cek tempat duduk'
  const detail = pending ? 'Mengecek kondisi…' : error ? 'Coba lagi atau tanya staf'
    : !known ? 'Belum dicek · Tanya staf'
    : quiet === 1 ? checkTime(reports[best.id]) + (full ? ' · ' + full + ' penuh' : busy ? ' · ' + busy + ' ramai' : ' · Lihat semua')
    : full === areas.length || closed === areas.length ? 'Lihat ' + areas.length + ' area · Tanya staf'
    : busy && full && closed ? 'Lihat kondisi tiap area'
    : [quiet > 0 && busy && busy + ' ramai', (busy || quiet) && full && full + ' penuh', (busy || quiet || full) && closed && closed + ' tutup',
      known < areas.length && (areas.length - known) + ' belum dicek'].filter(Boolean).join(' · ') || 'Lihat semua area'
  return <button type="button" className="condition-summary" onClick={open} title="Kondisi area" aria-haspopup="dialog">
    {hero && <span className="area-stack" aria-hidden="true">
      {sorted.slice(0, 3).map(a => <img key={a.id} src={a.thumb} alt="" width="40" height="40" decoding="async" />)}
    </span>}
    <span className="area-label" aria-live="polite" aria-atomic="true">
      {known > 0 && <i aria-hidden="true" data-signal={quiet ? 'open' : busy ? 'limited' : full ? 'full' : 'closed'} />}{title}
    </span>
    {hero && <span className="summary-line">{detail}</span>}
    <IconChevronRight aria-hidden="true" />
  </button>
}

export function Band({ top = false }: { top?: boolean }) {
  const { ribbon } = useBoard()
  return ribbon ? <div className={'status-ribbon' + (top ? ' primary' : '')}>
    {ribbon}{top && <a href="#pantau" target="_blank" rel="noopener">Panel staf ↗</a>}
  </div> : null
}
