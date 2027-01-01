import { createContext, useContext } from 'react'
import { IconChevronRight } from '@tabler/icons-react'
import { areas } from './areas.ts'
import { checkTime, words, type Conditions } from './conditions.ts'
import { summarizeAreas } from './summary.ts'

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

export function Summary({ open, ask }: { open: () => void; ask?: () => void }) {
  const { reports, error, pending } = useBoard()
  const { sorted, title, detail, known, signal, ask: needsContact } = summarizeAreas(areas, reports)
  const shortcut = ask && !pending && (error || needsContact)
  const button = <button type="button" className="condition-summary" onClick={open} title="Kondisi area" aria-haspopup="dialog">
    {ask && <span className="area-stack" aria-hidden="true">
      {sorted.slice(0, 3).map(a => <img key={a.id} src={a.thumb} alt="" width="40" height="40" decoding="async" />)}
    </span>}
    <span className="area-label" aria-live="polite" aria-atomic="true">
      {known > 0 && <i aria-hidden="true" data-signal={signal} />}
      {title || (ask ? 'Cek kondisi ' + areas.length + ' area' : 'Cek tempat duduk')}
      {ask && <span className="summary-line">{pending ? 'Mengecek kondisi…' : error ? 'Info terputus · Coba lagi' : detail}</span>}
    </span>
    {!shortcut && <IconChevronRight aria-hidden="true" />}
  </button>
  return ask ? <div className="condition-bar" data-ask={!!shortcut}>
    {button}
    {shortcut && <button className="ask-staff" type="button" onClick={ask} aria-haspopup="dialog">Tanya tempat</button>}
  </div> : button
}

export function Band({ top = false }: { top?: boolean }) {
  const { ribbon } = useBoard()
  return ribbon ? <div className={'status-ribbon' + (top ? ' primary' : '')}>
    {ribbon}{top && <a href="#pantau" target="_blank" rel="noopener">Panel staf ↗</a>}
  </div> : null
}
