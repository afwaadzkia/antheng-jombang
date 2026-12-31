import { useEffect, useState } from 'react'
import { IconBox, IconChevronRight, IconMessageCircle, IconRefresh } from '@tabler/icons-react'
import type { EffectiveStatus } from '../../domain/types.ts'
import { areas, type Area } from './areas.ts'
import { checkTime, rankedAreas, words } from './conditions.ts'
import { Status, useBoard } from './ConditionsPanel.tsx'
import { Share } from './Details.tsx'
import '../../styles/seats.css'

const roofs = ['Semua', 'Terbuka', 'Beratap', 'Meja panjang'] as const
const states = ['open', 'limited', 'full', 'closed', 'unknown'] as const

export default function SeatFinder({ choose, ask }: {
  choose: (area: Area) => void
  ask: (area?: string) => void
}) {
  const { reports, error, live, pending, refresh } = useBoard()
  const [roof, setRoof] = useState<typeof roofs[number]>(() => location.hash === '#kondisi/beratap' ? 'Beratap' : location.hash === '#kondisi/panjang' ? 'Meja panjang' : 'Semua')
  const [filter, setFilter] = useState<EffectiveStatus | 'all'>('all')
  const [sync, setSync] = useState<'idle' | 'busy' | 'done'>('idle')
  const state = (area: Area) => reports[area.id]?.status ?? 'unknown'
  const sorted = rankedAreas(areas, reports)
  const reported = sorted.filter(a => state(a) !== 'unknown').length
  const filtered = sorted.filter(a => roof === 'Meja panjang'
    ? a.id === 'indoor' || a.id === 'teras'
    : roof === 'Semua' || (roof === 'Terbuka') === (a.id === 'halaman'))
  const selected = reported ? filter : 'all'
  const matches = filtered.filter(a => selected === 'all' || state(a) === selected)
  const other = sorted.find(a => state(a) === 'open' && !filtered.includes(a))
  const only = matches.length === 1 ? matches[0] : undefined
  const target = only?.name ?? (roof === 'Beratap' ? 'Area beratap' : undefined)
  const path = only?.id ?? (roof === 'Beratap' ? 'beratap' : roof === 'Meja panjang' ? 'panjang' : '')
  const question = only && (state(only) === 'full' || state(only) === 'closed') ? undefined : target
  const best = filtered.find(a => state(a) === 'open')
  const busy = filtered.filter(a => state(a) === 'limited').length
  const full = filtered.filter(a => state(a) === 'full').length
  const closed = filtered.filter(a => state(a) === 'closed').length
  const suggestion = selected !== 'all' ? matches.length + ' area · ' + words[selected]
    : best ? best.name + ' masih longgar'
    : full === filtered.length ? 'Semua pilihan penuh'
    : closed === filtered.length ? 'Semua pilihan tutup'
    : full + closed === filtered.length ? 'Penuh atau tutup'
    : busy ? 'Pilihan tempat terbatas'
    : roof === 'Meja panjang' ? 'Duduk bareng teman' : roof === 'Semua' ? '4 area beratap, 1 terbuka' : filtered.length + ' area ' + roof.toLowerCase()
  const info = error ? 'Laporan belum bisa dimuat. Kamu tetap bisa tanya staf.'
    : pending ? 'Memuat laporan staf…'
    : reported ? reported + ' dari 5 area dicek dalam 10 menit terakhir.'
    : live ? 'Belum ada kabar staf dalam 10 menit terakhir.'
    : 'Pilih area dan tanyakan kondisi terbaru ke warung.'

  useEffect(() => {
    if (sync !== 'done') return
    const timer = window.setTimeout(() => setSync('idle'), 2200)
    return () => window.clearTimeout(timer)
  }, [sync])

  return <div className="condition-panel">
    <div className="check-line">
      <div><strong>{suggestion}</strong><p role="status">{sync === 'busy' ? 'Memeriksa laporan…' : sync === 'done' && !error
        ? reported ? 'Laporan terbaru sudah dimuat.' : 'Belum ada laporan baru dari staf.' : info}</p></div>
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
      {matches.length === 0 && <button className="seat-reset" onClick={() => setFilter('all')}>Kondisi berubah. Lihat semua</button>}
      {matches.map(a => <button type="button" key={a.id} onClick={() => choose(a)}>
        <img src={a.thumb} decoding="async" alt="" width="84" height="60" />
        <span>{a.name}<small>{a.detail}</small>
          {state(a) !== 'unknown' && <small>{checkTime(reports[a.id])}</small>}</span>
        {reported > 0 && <Status id={a.id} />}<IconChevronRight aria-hidden="true" />
      </button>)}
    </div>
    {other && !filtered.some(a => state(a) === 'open') &&
      <button className="seat-alternative" onClick={() => choose(other)}>{other.name} longgar <IconChevronRight aria-hidden="true" /></button>}
    {!pending && !reported && live && <a className="preview-people" href={'#jelajah/suasana/' + (only?.id ?? (roof === 'Semua' ? 'indoor' : filtered[0]!.id))}>
      <IconBox size={18} aria-hidden="true" /> Simulasi suasana ramai
    </a>}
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
        <IconMessageCircle aria-hidden="true" /> Tanya tempat
      </button>
    </div>
  </div>
}
