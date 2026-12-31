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

export function Summary({ open, hero = false }: { open: () => void; hero?: boolean }) {
  const { reports, error } = useBoard()
  const states = areas.map(a => reports[a.id]?.status ?? 'unknown')
  const counts = (['open', 'limited', 'full', 'closed', 'unknown'] as const)
    .map(key => ({ key, n: states.filter(x => key === x).length })).filter(c => c.n)
  const pending = states.every(state => state === 'unknown')
  const quiet = areas.filter((_, i) => states[i] === 'open')
  return <button type="button" className="condition-summary" onClick={open} title="Kondisi area">
    {hero && <span className="area-stack" aria-hidden="true">
      {areas.slice(0, 3).map(a => <img key={a.id} src={a.thumb} alt="" width="40" height="40" decoding="async" />)}
    </span>}
    {hero && <span className="area-label">{quiet.length === 1 ? quiet[0]!.name + ' masih longgar'
      : pending ? 'Bandingkan ' + areas.length + ' area' : 'Cek kondisi ' + areas.length + ' area'}</span>}
    {!hero && !pending && <span className="sr-only">Kondisi area</span>}
    <span className="summary-line" aria-live="polite">
      {pending ? <span className="density" data-state="unknown"><i aria-hidden="true" />{hero ? 'Terbuka atau beratap?' : error ? 'Laporan tidak tersedia' : 'Bandingkan area'}</span>
        : counts.map((c, index) => <span className="density" key={c.key} data-state={c.key}>
        <i aria-hidden="true" />
        <span><b key={c.n}>{c.n}</b>{index === 0 ? ' area ' : ' '}{words[c.key].toLowerCase()}</span>
      </span>)}
    </span>
    <IconChevronRight aria-hidden="true" />
  </button>
}

const roofs = ['Semua', 'Terbuka', 'Beratap'] as const
export function ConditionsPanel({ choose, ask }: { choose: (area: Area) => void; ask: (area?: string) => void }) {
  const { reports, error, ribbon, live } = useBoard()
  const [filter, setFilter] = useState<EffectiveStatus | 'all'>('all')
  const state = (a: Area) => reports[a.id]?.status ?? 'unknown'
  const hasReports = areas.some(a => state(a) !== 'unknown')
  const [roof, setRoof] = useState<typeof roofs[number]>('Semua')
  const matches = hasReports
    ? areas.filter(a => filter === 'all' || state(a) === filter)
    : areas.filter(a => roof === 'Semua' || (roof === 'Terbuka') === (a.id === 'halaman'))
  return <div className="condition-panel">
    <p>{error ? 'Laporan belum bisa dimuat. Tanyakan langsung ke warung.'
      : !hasReports && (live || ribbon) ? 'Belum ada laporan dalam 10 menit terakhir. Pilih tempat atau tanya langsung ke warung.'
      : hasReports ? 'Laporan staf berlaku 10 menit. Pilih area untuk melihat suasananya.'
      : 'Pilih area untuk melihat suasananya. Tanyakan kondisi terkini ke warung.'}</p>
    {!hasReports ? <div className="filters" role="group" aria-label="Jenis tempat">
      {roofs.map(r => <button type="button" key={r} aria-pressed={r === roof} onClick={() => setRoof(r)}>{r}</button>)}
    </div> : <div className="filters" role="group" aria-label="Saring kondisi">
      {(['all', 'open', 'limited', 'full', 'closed', 'unknown'] as const)
        .filter(s => s === 'all' || filter === s || areas.some(a => state(a) === s))
        .map(s => <button type="button" key={s} aria-pressed={s === filter} onClick={() => setFilter(s)}>
          {s === 'all' ? 'Semua' : words[s]}
        </button>)}
    </div>}
    <div className={'condition-list' + (hasReports ? '' : ' compare')} aria-live="polite">
      {matches.length === 0 && <p>Belum ada area dengan kondisi ini.</p>}
      {matches.map(a => <button type="button" key={a.id} onClick={() => choose(a)}>
        <img src={a.thumb} decoding="async" alt="" width="84" height="60" />
        <span>{a.name}<small>{state(a) === 'unknown' ? a.detail : checkTime(reports[a.id])}</small></span>
        {hasReports && <Status id={a.id} />}<IconChevronRight aria-hidden="true" />
      </button>)}
    </div>
    <div className="condition-question">
      {live && hasReports ? <details className="condition-key">
        <summary>Arti status area</summary>
        <dl>{([
          ['open', 'Masih banyak tempat duduk.'],
          ['limited', 'Pilihan tempat duduk terbatas.'],
          ['full', 'Semua tempat duduk terisi.'],
          ['closed', 'Area sedang ditutup.'],
          ['unknown', 'Belum ada laporan yang berlaku.'],
        ] as const).map(([key, info]) => <div key={key}>
          <dt><span className="density" data-state={key}><i aria-hidden="true" />{words[key]}</span></dt>
          <dd>{info}</dd>
        </div>)}</dl>
      </details> : <span>{matches.length} area</span>}
      <button type="button" className="pill" onClick={() => ask(matches.length === 1 ? matches[0]?.name : undefined)}>Tanya tempat <IconArrowUpRight aria-hidden="true" /></button>
    </div>
  </div>
}

export function Band({ top = false }: { top?: boolean }) {
  const { ribbon } = useBoard()
  return ribbon ? <div className={'status-ribbon' + (top ? ' primary' : '')}>
    {ribbon}{top && <a href="#pantau" target="_blank" rel="noopener">Panel staf ↗</a>}
  </div> : null
}
