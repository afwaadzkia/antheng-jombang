import { useEffect, useState } from 'react'
import { IconBox, IconChevronRight, IconMessageCircle, IconRefresh } from '@tabler/icons-react'
import { roofs, seatOptions, startingRoof, type SeatFilters } from './seat-options.ts'
import { areas, type Area } from './areas.ts'
import { checkTime, expiryTime, words } from './conditions.ts'
import { Status, useBoard } from './ConditionsPanel.tsx'
import { Share } from './Details.tsx'
import '../../styles/seats.css'

const states = ['open', 'limited', 'full', 'closed', 'unknown'] as const

export default function SeatFinder({ choose, ask, initial }: {
  initial?: SeatFilters
  choose: (area: Area, filters: SeatFilters) => void
  ask: (area?: string) => void
}) {
  const { reports, error, live, pending, refresh } = useBoard()
  const [roof, setRoof] = useState(() => initial?.roof ?? startingRoof(location.hash))
  const [filter, setFilter] = useState<SeatFilters['filter']>(initial?.filter ?? 'all')
  const [sync, setSync] = useState<'idle' | 'busy' | 'done'>('idle')
  const { state, reported, filtered, checked, selected, matches, only, best, busy, full,
    closed, blocked, other, path, question } = seatOptions(areas, reports, { roof, filter })
  const view = (area: Area) => choose(area, { roof, filter: selected })
  const suggestion = error ? 'Info belum tersedia'
    : pending ? 'Mengecek kondisi…'
    : !matches.length ? 'Kondisi sudah berubah'
    : selected !== 'all' ? matches.length + ' area · ' + words[selected]
    : !checked ? 'Belum dicek oleh staf'
    : best ? best.name + ' masih longgar'
    : full === filtered.length ? 'Semua pilihan penuh'
    : closed === filtered.length ? 'Semua pilihan tutup'
    : full + closed === filtered.length ? 'Penuh atau tutup'
    : busy ? 'Pilihan tempat terbatas' : 'Sebagian belum dicek'
  const info = error ? 'Coba muat ulang atau tanya staf.'
    : pending ? 'Menunggu laporan staf.'
    : checked ? checked + ' dari ' + filtered.length + ' area dicek · Berlaku 10 menit.'
    : live ? 'Tanya staf atau tunggu di sini. Info baru muncul otomatis.'
    : 'Pilih area untuk menanyakan ketersediaan tempat.'

  useEffect(() => {
    if (sync !== 'done') return
    const timer = window.setTimeout(() => setSync('idle'), 2200)
    return () => window.clearTimeout(timer)
  }, [sync])

  return <div className="condition-panel">
    <div className="check-line" data-state={best && selected === 'all' && !error && !pending ? 'open' : undefined}>
      <div><strong>{suggestion}</strong><p role="status">{sync === 'busy' ? 'Mengecek kondisi tempat…' : sync === 'done' && !error
        ? checked ? 'Kondisi terbaru sudah dimuat.' : 'Belum ada info baru dari staf.' : info}</p></div>
      {refresh && <button type="button" className="round" aria-label="Muat ulang kondisi" title="Muat ulang kondisi"
        disabled={sync === 'busy' || pending} onClick={async () => {
          setSync('busy')
          await refresh()
          setSync('done')
        }}><IconRefresh aria-hidden="true" /></button>}
    </div>
    {reported ? <div className="seat-filters">
      <select aria-label="Jenis tempat" value={roof} onChange={e => {
        setRoof(roofs[e.target.selectedIndex]!)
        setFilter('all')
      }}>
        {roofs.map(r => <option key={r} value={r}>{r === 'Semua' ? 'Semua area' : r}</option>)}
      </select>
      <select aria-label="Saring kondisi" value={selected} onChange={e => setFilter(e.target.value as typeof filter)}>
        <option value="all">Semua kondisi</option>
        {states.map(s => <option key={s} value={s} disabled={!filtered.some(a => state(a) === s)}>{words[s]}</option>)}
      </select>
    </div> : <div className="filters" role="group" aria-label="Jenis tempat">
      {roofs.map(r => <button key={r} aria-pressed={r === roof} onClick={() => { setRoof(r); setFilter('all') }}>{r}</button>)}
    </div>}
    <div className={'condition-list' + (reported ? '' : ' compare')} aria-live="polite">
      {matches.length === 0 && <button className="seat-reset" onClick={() => setFilter('all')}>Lihat semua kondisi</button>}
      {matches.map(a => <button type="button" key={a.id} onClick={() => view(a)}>
        <img src={a.thumb} decoding="async" alt="" width="84" height="60" />
        <span>{a.name}<small>{a.detail}</small></span>
        {reported > 0 && <span className="seat-reading">
          <Status id={a.id} />
          {state(a) !== 'unknown' && <small title={checkTime(reports[a.id])}>Hingga {expiryTime(reports[a.id])}</small>}
        </span>}
        <IconChevronRight aria-hidden="true" />
      </button>)}
    </div>
    {other && (blocked || !best || !matches.length) &&
      <button className="seat-alternative" onClick={() => view(other)}>{other.name} longgar <IconChevronRight aria-hidden="true" /></button>}
    <a className="seat-map" href={'#jelajah/' + (only?.id ?? 'denah')}>
      <IconBox size={18} aria-hidden="true" /> {only ? 'Lihat ' + only.name.toLowerCase() + ' dalam 3D' : 'Lihat denah 3D'}
    </a>
    {reported > 0 && <details className="condition-key">
      <summary>Arti status area</summary>
      <dl>{([
        ['open', 'Masih banyak tempat duduk.'], ['limited', 'Pilihan tempat duduk terbatas.'],
        ['full', 'Semua tempat duduk terisi.'], ['closed', 'Area sedang ditutup.'],
        ['unknown', 'Belum ada laporan yang berlaku.'],
      ] as const).map(([key, info]) => <div key={key}>
        <dt><span className="density" data-state={key}><i aria-hidden="true" />{words[key]}</span></dt>
        <dd>{info}</dd>
      </div>)}</dl>
    </details>}
    <div className="condition-question">
      <Share key={path} link={new URL('#kondisi' + (path ? '/' + path : ''), location.href).href}
        text={only ? 'Cek ' + only.name.toLowerCase() + ' di Antheng Jombang' : 'Cek kondisi tempat di Antheng Jombang'} />
      <button type="button" className="pill" onClick={() => ask(question)}>
        <IconMessageCircle aria-hidden="true" /> {blocked ? 'Tanya area lain' : 'Tanya tempat'}
      </button>
    </div>
  </div>
}
