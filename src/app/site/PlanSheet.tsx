import { useState } from 'react'
import {
  IconArrowRight, IconArrowsShuffle, IconBox, IconChevronLeft, IconChevronRight, IconMinus, IconPlus,
} from '@tabler/icons-react'
import {
  draftHash, individualCosts, limits, planHash, preferences, suggestedArea, suggestions, summarize,
  type Draft, type Plan,
} from '../../domain/plan.ts'
import { budgetReport } from '../../domain/budget.ts'
import { Budget, Portions } from './Budget.tsx'
import { rupiah } from '../../domain/format.ts'
import { areas } from './areas.ts'
import { Status, useBoard } from './ConditionsPanel.tsx'
import { checkTime, rankedAreas } from './conditions.ts'
import { Share } from './Details.tsx'
import '../../styles/plan.css'

type Props = {
  plan: Plan
  change: (next: Plan) => void
  edit: (draft: Draft) => void
  saved?: Draft
  items?: Draft
  reviewing: boolean
  toggle: () => void
  ask: (area?: string) => void
  even: boolean
  switchSplit: () => void
  invalid: boolean
}

export default function PlanSheet({ plan, change, edit, saved, items, reviewing, toggle, ask, invalid, even, switchSplit }: Props) {
  const notes = items?.notes
  const active = even && items ? { plan: items.plan, notes: items.notes } : items
  const amounts = active ? individualCosts(active) : undefined
  const report = amounts && budgetReport(amounts, plan.limit)
  const [replace, setReplace] = useState('')
  const { reports, error, pending } = useBoard()
  const state = (id: string) => reports[id]?.status ?? 'unknown'
  const preferred = suggestedArea(rankedAreas(areas, reports).map(a => a.id), state)
  const area = areas.find(a => a.id === (plan.area || preferred)) ?? areas[0]!
  const index = areas.indexOf(area)
  const status = state(area.id)
  const blocked = status === 'closed' || status === 'full'
  const alternative = areas.find(a => a.id === preferred && a.id !== area.id && state(a.id) === 'open')
  const { people, taste, limit } = plan
  const options = notes ? [] : suggestions(plan)
  const choice = notes ? summarize(notes, people) : options[plan.pick]!
  const current = { ...plan, area: area.id }
  const link = new URL(notes ? draftHash({ ...active, plan: current, notes }) : planHash(current), location.href).href
  const text = 'Ngopi di Antheng Jombang, ' + area.name.toLowerCase() + ' · ' + people + ' orang. Perkiraan total ' + rupiah(choice.total) + '. ' +
    (report?.warning ? report.warning + '. ' : '') + 'Cek rincian dan kondisi area di sini.'
  const overwrite = saved && !reviewing
  const editing = () => edit({ ...active, plan: current, notes: notes ?? new Map(choice.lines) })
  const selectArea = (step: number) => change({ ...plan, area: areas[(index + step + areas.length) % areas.length]!.id })
  // Setelah mulai menyusun menu, perubahan laporan tidak boleh memindahkan pilihan pengunjung.
  const input = (next: Partial<Plan>) => change({ ...plan, area: area.id, ...next, pick: 0 })
  return <div className="gather">
    {invalid && <p role="alert" className="plan-warning">Tautannya tidak lengkap. Kamu bisa menyusun rencana baru di sini.</p>}
    <div className="plan-view" data-split={!!items?.payers}>
      <img key={area.id} src={area.small} width="640" height="480" alt={area.alt} />
      <div className="plan-caption" aria-live="polite" aria-atomic="true">
        <Status id={area.id} />
        <h3>{area.name}</h3>
        <p>{area.detail}</p>
      </div>
      <a href={'#jelajah/' + area.id} aria-label={'Lihat ' + area.name + ' dalam 3D'}><IconBox aria-hidden="true" /> Lihat 3D</a>
      <div className="plan-arrows">
        <button aria-label="Area sebelumnya" onClick={() => selectArea(-1)}><IconChevronLeft /></button>
        <button aria-label="Area berikutnya" onClick={() => selectArea(1)}><IconChevronRight /></button>
      </div>
    </div>
    <div className="plan-status" aria-live="polite">
      <span>{pending ? 'Mengecek kondisi…' : error ? 'Laporan tidak tersedia' : !preferred ? 'Semua area penuh atau tutup' : status === 'unknown' ? 'Cek untuk ' + people + ' orang' : checkTime(reports[area.id])}</span>
      {alternative && status !== 'open'
        ? <button onClick={() => change({ ...plan, area: alternative.id })}>{alternative.name} longgar <IconArrowRight aria-hidden="true" /></button>
        : <button onClick={() => ask(blocked ? undefined : area.name)}>{blocked ? 'Tanya area lain' : 'Tanya tempat'} <IconArrowRight aria-hidden="true" /></button>}
    </div>
    <div className="plan-body">
      {overwrite && <button className="plan-return" onClick={() => { setReplace(''); toggle() }}>
        <IconChevronLeft aria-hidden="true" /> Catatanmu · {rupiah(summarize(saved.notes, saved.plan.people).total)}
      </button>}
      {notes ? <>
        <div className="plan-heading">
          <h3>{reviewing ? 'Catatanmu' : 'Catatan teman'}</h3>
          {reviewing && <button onClick={toggle}>Cari saran <IconArrowRight aria-hidden="true" /></button>}
        </div>
        <p className="plan-party">{people} orang · Bujet {rupiah(limit)} per orang</p>
        {report && <Budget report={report} />}
      </> : <>
        <div className="plan-inputs">
          <div>
            <span id="party-label">Berapa orang?</span>
            <div className="party" role="group" aria-labelledby="party-label">
              <button aria-label="Kurangi orang" disabled={people === 1} onClick={() => input({ people: people - 1 })}><IconMinus /></button>
              <output aria-label="Jumlah orang">{people}</output>
              <button aria-label="Tambah orang" disabled={people === 20} onClick={() => input({ people: people + 1 })}><IconPlus /></button>
            </div>
          </div>
          <label>Bujet per orang
            <select value={limit} onChange={e => input({ limit: Number(e.target.value) })}>
              {limits.map(value => <option key={value} value={value}>{rupiah(value)}</option>)}
            </select>
          </label>
        </div>
        <div className="plan-tastes" role="group" aria-label="Pilihan minuman">
          {preferences.map(pref => <button key={pref} aria-pressed={taste === pref} onClick={() => input({ taste: pref })}>
            {pref === 'campur' ? people > 1 ? 'Campur' : 'Bebas' : pref === 'kopi' ? 'Kopi' : 'Nonkopi'}
          </button>)}
        </div>
        <div className="plan-heading">
          <h3>Saran menu</h3>
          <button onClick={() => change({ ...plan, area: area.id, pick: (plan.pick + 1) % options.length })}>
            <IconArrowsShuffle aria-hidden="true" /> Ganti menu
          </button>
        </div>
      </>}
      <div aria-live="polite" aria-atomic="true">
        <ul className="plan-lines">
          {choice.lines.map(([item, n]) => <li key={item.category + '-' + item.name}>
            <span>{n} × {item.name}
              {amounts && active?.payers && <small className="plan-payers">{active.payers.has(item)
                ? 'Orang ' + amounts.flatMap((_, i) => active.payers!.get(item)! & (1 << i) ? [i+1] : []).join(', ')
                : 'Bersama'}</small>}
            </span><span>{rupiah(n * item.price)}</span>
          </li>)}
        </ul>
      </div>
      {amounts && report && <>
        {items?.payers && <Portions amounts={amounts} report={report} />}
        {items?.payers && (even || (report.over > 0 && report.balance >= 0)) &&
          <button type="button" className="split-preview" onClick={switchSplit}>
            {even ? 'Kembali ke pembagian sesuai menu'
              : 'Bagi rata · ' + (choice.total % people ? 'maks. ' : '') + rupiah(choice.each) + ' per orang'}
          </button>}
      </>}
      <p className="plan-note">Harga perkiraan. Tempat dan menu belum dipesan.</p>
    </div>
    <div className="plan-bottom">
      <div className="plan-total" aria-live="polite" aria-atomic="true">
        {active?.payers ? <span><b>Sesuai menu</b> · {people} orang</span> :
          <span>{choice.total % people > 0 && 'Maks. '}<b key={choice.each} className="price-change">{rupiah(choice.each)}</b> / orang</span>}
        <span>Total {rupiah(choice.total)}</span>
      </div>
      {overwrite && replace === link ? <>
        <p role="alert" className="plan-confirm">Ganti catatan {rupiah(summarize(saved.notes, saved.plan.people).total)} dengan pilihan ini?</p>
        <div className="plan-actions">
          <button className="inline-action" onClick={() => setReplace('')}>Batal</button>
          <button className="pill" onClick={editing}>Ya, ganti</button>
        </div>
      </> : <div className="plan-actions">
        <Share key={link} link={link} text={text} />
        <button className="pill" onClick={() => overwrite ? setReplace(link) : editing()}>
          {overwrite ? 'Pakai pilihan ini' : reviewing ? 'Ubah patungan' : 'Atur patungan'} <IconArrowRight aria-hidden="true" />
        </button>
      </div>}
    </div>
  </div>
}
