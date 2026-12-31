import { createContext, useContext, useState } from 'react'
import { IconArrowUpRight, IconChevronRight } from '@tabler/icons-react'
import { areas, type Area } from './areas.ts'
import { checkTime, words, type Conditions } from './conditions.ts'
import type { EffectiveStatus } from '../../domain/types.ts'

export const Board = createContext<{ reports: Conditions; ribbon?: string; error?: boolean; live?: boolean }>({ reports: {} })
export const useBoard = () => useContext(Board)

export function Status({ id, time = false }: { id: string; time?: boolean }) {
  const { reports } = useBoard()
  if (!areas.some(a => a.id === id)) return null
  const row = reports[id]
  const status = row?.status ?? 'unknown'
  return <span className="density" data-state={status}>
    <i aria-hidden="true" />{words[status]}{time && <small>{checkTime(row)}</small>}
  </span>
}

export function Summary({ open }: { open: () => void }) {
  const { reports } = useBoard()
  const states = areas.map(a => reports[a.id]?.status ?? 'unknown')
  const counts = (['open', 'limited', 'full', 'closed', 'unknown'] as const)
    .map(key => ({ key, n: states.filter(x => key === x).length })).filter(c => c.n)
  const pending = states.every(state => state === 'unknown')
  return <button type="button" className="condition-summary" onClick={open} title="Kondisi area">
    {!pending && <span className="sr-only">Kondisi area</span>}
    <span className="summary-line" aria-live="polite">
      {pending ? <span className="density" data-state="unknown"><i aria-hidden="true" />Kondisi belum dicek</span>
        : counts.map((c, index) => <span className="density" key={c.key} data-state={c.key}>
        <i aria-hidden="true" />
        <span><b key={c.n}>{c.n}</b>{index === 0 ? ' area ' : ' '}{words[c.key].toLowerCase()}</span>
      </span>)}
    </span>
    <IconChevronRight aria-hidden="true" />
  </button>
}

export function ConditionsPanel({ choose, ask }: { choose: (area: Area) => void; ask: () => void }) {
  const { reports, error, ribbon, live } = useBoard()
  const [filter, setFilter] = useState<EffectiveStatus | 'all'>('all')
  const state = (a: Area) => reports[a.id]?.status ?? 'unknown'
  const hasReports = Object.keys(reports).length > 0
  const selected = live && !hasReports ? 'all' : filter
  const matches = areas.filter(a => selected === 'all' || state(a) === selected)
  return <div className="condition-panel">
    <p>{error ? 'Kondisi area belum bisa dimuat. Coba lagi nanti.'
      : ribbon || live ? 'Setiap laporan berlaku 10 menit.'
      : 'Kondisi tempat duduk belum diketahui.'}</p>
    {(ribbon || (live && hasReports)) && <div className="filters" role="group" aria-label="Saring kondisi">
      {(['all', 'open', 'limited', 'full', 'closed', 'unknown'] as const)
        .filter(s => s === 'all' || filter === s || areas.some(a => state(a) === s))
        .map(s => <button type="button" key={s} aria-pressed={s === filter} onClick={() => setFilter(s)}>
          {s === 'all' ? 'Semua' : words[s]}
        </button>)}
    </div>}
    <div className="condition-list" aria-live="polite">
      {matches.length === 0 && <p>Belum ada area dengan kondisi ini.</p>}
      {matches.map(a => <button type="button" key={a.id} onClick={() => choose(a)}>
        <img src={a.thumb} decoding="async" alt="" width="84" height="60" />
        <span>{a.name}<small>{checkTime(reports[a.id])}</small></span>
        <Status id={a.id} /><IconChevronRight />
      </button>)}
    </div>
    <div className="condition-question">
      <p>Untuk memastikan, hubungi warung.</p>
      <button type="button" className="pill" onClick={ask}>Tanya tempat <IconArrowUpRight /></button>
    </div>
  </div>
}

export function Band({ top = false }: { top?: boolean }) {
  const { ribbon } = useBoard()
  return ribbon ? <div className={'status-ribbon' + (top ? ' primary' : '')}>
    {ribbon}{top && <a href="#pantau" target="_blank" rel="noopener">Panel staf ↗</a>}
  </div> : null
}
