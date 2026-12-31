import { useRef, type Dispatch, type SetStateAction } from 'react'
import { IconArrowLeft, IconChevronRight, IconMinus, IconNotes, IconPlus } from '@tabler/icons-react'
import { catalog } from '../../content/demo/katalog-menu.ts'
import { rupiah } from '../../domain/format.ts'
import { splitCost } from '../../domain/plan.ts'
import { Catalog } from '../../features/venue/Catalog.tsx'
import { Copy } from './Details.tsx'

type Item = typeof catalog[number]
export type Notes = ReadonlyMap<Item, number>

export function MenuNotes({ notes, update, review, setReview, people, setPeople, plan }: {
  people: number
  setPeople: (count: number) => void
  plan: () => void
  notes: Notes
  update: Dispatch<SetStateAction<Notes>>
  review: boolean
  setReview: (review: boolean) => void
}) {
  const body = useRef<HTMLDivElement>(null)
  const previous = useRef(0)
  const list = Array.from(notes)
  const count = list.reduce((sum, [, n]) => sum + n, 0)
  const total = list.reduce((sum, [item, n]) => sum + item.price * n, 0)
  const split = rupiah(Math.ceil(total / people)) + ' per orang'
  const shares = splitCost(total, people)
  const exact = shares.map(group => group.count + ' orang × ' + rupiah(group.price)).join(' + ')
  const message = [
    'Catatan ngopi di Antheng Jombang',
    ...list.map(([item, n]) => n + ' × ' + item.name + ' (' + item.category + ') · ' + rupiah(n * item.price)),
    'Perkiraan total ' + rupiah(total),
    ...(people > 1 ? ['Patungan ' + people + ' orang · ' + (shares.length > 1 ? exact : split)] : []),
    'Harga bisa berubah. Catatan ini tidak dikirim ke kasir.',
  ].join('\n')

  function adjust(item: Item, by: number) {
    update(current => {
      const next = new Map(current)
      const n = (next.get(item) ?? 0) + by
      if (n < 1) next.delete(item)
      else next.set(item, n)
      return next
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
      <button onClick={() => adjust(item, 1)} aria-label={'Tambah ' + item.name}><IconPlus /></button>
    </span>
  }

  return <div ref={body} className="notes">
    <div hidden={review}>
      <div className="notes-hint">Ketuk + untuk patungan.
        <button className="inline-action" onClick={plan}>Cari sesuai bujet <IconChevronRight aria-hidden="true" /></button>
      </div>
      <Catalog action={controls} />
      {count > 0 && <div className="notes-dock">
        <button className="notes-open" onClick={() => open(true)}>
          <IconNotes /><span>Patungan ({count})</span><strong aria-live="polite">{rupiah(total)}</strong><IconChevronRight />
        </button>
      </div>}
    </div>
    {review && <div className="sheet-content">
      <button className="notes-back" onClick={() => open(false)}><IconArrowLeft /> Kembali ke menu</button>
      <p className="note">Catatan ini tidak dikirim ke kasir. Harga bisa berubah.</p>
      {count > 0 ? <>
        <ul className="price-list" aria-label="Pilihan menu">
          {list.map(([item, n]) => <li key={item.category + '-' + item.name}>
            <span>{item.name}<small>{rupiah(item.price)} per porsi</small></span>
            <strong>{rupiah(item.price * n)}</strong>
            {controls(item)}
          </li>)}
        </ul>
        <div className="notes-total"><span>Perkiraan total</span><strong aria-live="polite">{rupiah(total)}</strong></div>
        <div className="notes-split">
          <label>Patungan
            <select value={people} onChange={e => setPeople(Number(e.target.value))}>
              {Array.from({ length: 20 }, (_, n) => <option key={n} value={n+1}>{n+1} orang</option>)}
            </select>
          </label>
          {people > 1 && <span aria-live="polite">{shares.length > 1 ? 'Maks. ' : ''}{split}</span>}
        </div>
        {shares.length > 1 && <p className="note" aria-live="polite">Agar pas, {exact}.</p>}
        <div className="inquiry"><div className="button-row"><Copy key={message} label="Salin catatan" value={message} /></div></div>
      </> : <p>Belum ada pilihan. Tekan + di menu untuk menambahkannya.</p>}
    </div>}
  </div>
}
