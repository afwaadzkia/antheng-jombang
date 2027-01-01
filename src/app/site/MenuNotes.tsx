import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { IconArrowLeft, IconChevronRight, IconMinus, IconNotes, IconPlus } from '@tabler/icons-react'
import { catalog } from '../../content/demo/katalog-menu.ts'
import { budgetReport } from '../../domain/budget.ts'
import { Budget, Portions } from './Budget.tsx'
import { rupiah } from '../../domain/format.ts'
import { draftHash, individualCosts, limits, maxPortions, setPayers, splitCost, summarize, type Draft } from '../../domain/plan.ts'
import { Catalog } from '../../features/venue/Catalog.tsx'
import { Copy, Share } from './Details.tsx'
import { areas } from './areas.ts'
import '../../styles/notes.css'

type Item = typeof catalog[number]
export default function MenuNotes({ draft, update, review, setReview, plan }: {
  plan: (suggestion: boolean) => void
  draft: Draft
  update: Dispatch<SetStateAction<Draft>>
  review: boolean
  setReview: (review: boolean) => void
}) {
  const [assign, setAssign] = useState(!!draft.payers)
  const previousSplit = useRef<Draft['payers']>(undefined)
  const amounts = individualCosts(draft)
  const body = useRef<HTMLDivElement>(null)
  const previous = useRef(0)
  const { notes, plan: { people, area, limit } } = draft
  const { lines: list, total } = summarize(notes, people)
  const report = budgetReport(amounts, limit)
  const count = list.reduce((sum, [, n]) => sum + n, 0)
  const link = new URL(draftHash(draft), location.href).href
  const place = areas.find(a => a.id === area)
  const split = rupiah(Math.ceil(total / people)) + ' per orang'
  const shares = splitCost(total, people)
  const exact = shares.map(group => group.count + ' orang × ' + rupiah(group.price)).join(' + ')
  const message = [
    'Catatan ngopi di Antheng Jombang',
    ...(place ? ['Pilihan area · ' + place.name] : []),
    ...list.map(([item, n]) => n + ' × ' + item.name + ' (' + item.category + ') · ' + rupiah(n * item.price)),
    'Perkiraan total ' + rupiah(total),
    ...(draft.payers ? amounts.map((amount, i) => 'Orang ' + (i+1) + ' · ' + rupiah(amount))
      : people > 1 ? ['Patungan ' + people + ' orang · ' + (shares.length > 1 ? exact : split)] : []),
    'Bujet ' + rupiah(limit) + ' per orang · ' + report.label,
    ...(report.warning ? [report.warning] : []),
    'Harga bisa berubah. Catatan ini tidak dikirim ke kasir.',
  ].join('\n')

  function adjust(item: Item, by: number) {
    if ((notes.get(item) ?? 0) + by < 1) previousSplit.current = undefined
    update(current => {
      const next = new Map(current.notes)
      const n = (next.get(item) ?? 0) + by
      if (n < 1) next.delete(item)
      else next.set(item, Math.min(n, maxPortions))
      const changed = { ...current, notes: next }
      return n < 1 ? setPayers(changed, item, 0) : changed
    })
  }

  function open(next: boolean) {
    const sheet = body.current!.closest('dialog')!
    if (next) previous.current = sheet.scrollTop
    setReview(next)
    requestAnimationFrame(() => {
      sheet.scrollTop = next ? 0 : previous.current
      sheet.querySelector<HTMLElement>(next ? '.notes-back' : '.notes-open')?.focus({ preventScroll: true })
    })
  }

  function controls(item: Item) {
    const n = notes.get(item) ?? 0
    return <span className="notes-step">
      {!!n && <>
        <button onClick={() => adjust(item, -1)} aria-label={'Kurangi ' + item.name}><IconMinus /></button>
        <b>{n}</b>
      </>}
      <button disabled={n >= maxPortions} onClick={() => adjust(item, 1)} aria-label={'Tambah ' + item.name}><IconPlus /></button>
    </span>
  }

  return <div ref={body} className="notes">
    <div hidden={review}>
      <div className="notes-hint">Ketuk + untuk patungan.
        <button className="inline-action" onClick={() => plan(true)}>Cari sesuai bujet <IconChevronRight aria-hidden="true" /></button>
      </div>
      <Catalog action={controls} />
      {count > 0 && <div className="notes-dock">
        <button className="notes-open" onClick={() => open(true)}>
          <IconNotes /><span>Patungan ({count})</span><strong aria-live="polite">{rupiah(total)}</strong><IconChevronRight />
        </button>
      </div>}
    </div>
    {review && <div className="sheet-content">
      <div className="notes-navigation">
        <button className="notes-back" onClick={() => open(false)}><IconArrowLeft /> Tambah menu</button>
        {count > 0 && <button className="notes-back" onClick={() => plan(false)}>Ngopi bareng <IconChevronRight /></button>}
      </div>
      <p className="note">Catatan ini tidak dikirim ke kasir. Harga bisa berubah.</p>
      {count > 0 ? <>
        <ul className="price-list" aria-label="Pilihan menu">
          {list.map(([item, n]) => <li key={item.category + '-' + item.name}>
            <span>{item.name}<small>{rupiah(item.price)} per porsi</small></span>
            <strong>{rupiah(item.price * n)}</strong>
            {controls(item)}
          </li>)}
        </ul>
        <div className="notes-total"><span>Perkiraan total</span><strong aria-live="polite"><span className="price-change" key={total}>{rupiah(total)}</span></strong></div>
        <div className="notes-split">
          <label>Jumlah orang
            <select value={people} onChange={e => {
              previousSplit.current = undefined
              setAssign(false)
              update({ notes, plan: { ...draft.plan, people: Number(e.target.value), pick: 0 } })
            }}>
              {Array.from({ length: 20 }, (_, n) => <option key={n} value={n+1}>{n+1} orang</option>)}
            </select>
          </label>
          <label>Bujet per orang
            <select value={limit} onChange={e => update({ ...draft, plan: { ...draft.plan, limit: Number(e.target.value), pick: 0 } })}>
              {limits.map(value => <option key={value} value={value}>{rupiah(value)}</option>)}
            </select>
          </label>
        </div>
        <div className="receipt-budget">
          {people > 1 && !draft.payers && <strong aria-live="polite">{shares.length > 1 ? exact : split}</strong>}
          <Budget report={report} />
          {report.balance < 0 && <button className="notes-back" onClick={() => plan(true)}>Cari opsi hemat <IconChevronRight /></button>}
        </div>
        {people > 1 && <>
          <div className="split-choice" role="group" aria-label="Cara patungan">
            <button aria-pressed={!assign} onClick={() => {
              if (!assign) return
              previousSplit.current = draft.payers
              setAssign(false)
              update({ notes, plan: draft.plan })
            }}>Bagi rata{report.over > 0 && report.balance >= 0 && <small>{shares.length > 1 && 'Maks. '}{rupiah(Math.ceil(total / people))}</small>}</button>
            <button aria-pressed={assign} onClick={() => {
              if (assign) return
              setAssign(true)
              if (previousSplit.current) update({ ...draft, payers: previousSplit.current })
            }}>Sesuai menu</button>
          </div>
          {assign && <div className="split-custom">
            <p className="note">Pilih nomor teman yang ikut bayar tiap menu. Ubah jumlah orang untuk mengatur ulang.</p>
            {list.map(([item, n]) => {
              const mask = draft.payers?.get(item) ?? 0
              return <div key={item.category + item.name} className="split-item" role="group" aria-label={'Pembayar ' + item.name}>
                <strong>{n} × {item.name}</strong>
                <div><button aria-pressed={!mask} onClick={() => update(setPayers(draft, item, 0))}>Semua</button>
                  {amounts.map((_, i) => <button key={i} aria-pressed={!!(mask & (1 << i))}
                    aria-label={'Orang ' + (i+1) + ' untuk ' + item.name}
                    onClick={() => update(setPayers(draft, item, mask ^ (1 << i)))}>{i+1}</button>)}
                </div>
              </div>
            })}
            <Portions amounts={amounts} report={report} />
          </div>}
        </>}
        <div className="inquiry"><div className="button-row">
          <Copy key={message} label="Salin catatan" value={message} />
          <Share key={link} link={link} text={'Patungan ' + people + ' orang di Antheng Jombang · ' + rupiah(total)} />
        </div></div>
      </> : <p>Belum ada pilihan. Tekan + di menu untuk menambahkannya.</p>}
    </div>}
  </div>
}
