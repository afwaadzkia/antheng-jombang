import { useRef, type Dispatch, type SetStateAction } from 'react'
import { IconArrowLeft, IconChevronRight, IconMinus, IconNotes, IconPlus } from '@tabler/icons-react'
import { catalog } from '../../content/demo/katalog-menu.ts'
import { rupiah } from '../../domain/format.ts'
import { draftHash, maxPortions, splitCost, summarize, type Draft } from '../../domain/plan.ts'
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
  const body = useRef<HTMLDivElement>(null)
  const previous = useRef(0)
  const { notes, plan: { people, area, limit } } = draft
  const { lines: list, total } = summarize(notes, people)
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
    ...(people > 1 ? ['Patungan ' + people + ' orang · ' + (shares.length > 1 ? exact : split)] : []),
    'Harga bisa berubah. Catatan ini tidak dikirim ke kasir.',
  ].join('\n')

  function adjust(item: Item, by: number) {
    update(current => {
      const next = new Map(current.notes)
      const n = (next.get(item) ?? 0) + by
      if (n < 1) next.delete(item)
      else next.set(item, Math.min(n, maxPortions))
      return { ...current, notes: next }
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
          <label>Patungan
            <select value={people} onChange={e => update({ ...draft, plan: { ...draft.plan, people: Number(e.target.value), pick: 0 } })}>
              {Array.from({ length: 20 }, (_, n) => <option key={n} value={n+1}>{n+1} orang</option>)}
            </select>
          </label>
          {people > 1 && <span aria-live="polite">{shares.length > 1 ? 'Maks. ' : ''}{split}</span>}
        </div>
        {shares.length > 1 && <p className="note" aria-live="polite">Agar pas, {exact}.</p>}
        {area && total > people * limit && <p className="note notes-over" role="status">Melebihi bujet {rupiah(total - people * limit)}.</p>}
        <div className="inquiry"><div className="button-row">
          <Copy key={message} label="Salin catatan" value={message} />
          <Share key={link} link={link} text={'Patungan ' + people + ' orang di Antheng Jombang · ' + rupiah(total)} />
        </div></div>
      </> : <p>Belum ada pilihan. Tekan + di menu untuk menambahkannya.</p>}
    </div>}
  </div>
}
