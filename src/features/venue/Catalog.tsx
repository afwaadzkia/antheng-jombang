import { useState, type ReactNode } from 'react'
import { catalog, categories, menuReadAt } from '../../content/demo/katalog-menu.ts'
import { rupiah } from '../../domain/format.ts'
import { Icon } from './Icon.tsx'

const ALL = 'Semua'
const PER_PAGE = 7
export const checked = new Date(menuReadAt).toLocaleDateString('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' })

export function Catalog({ action }: { action?: (item: typeof catalog[number]) => ReactNode } = {}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(ALL)
  const [page, setPage] = useState(0)
  const terms = query.trim().toLowerCase().split(/\s+/)
  const items = catalog.filter((item) => {
    const text = `${item.category} ${item.name}`.toLowerCase()
    return (category === ALL || category === item.category) && terms.every((word) => text.includes(word))
  })
  const start = page * PER_PAGE
  const end = Math.min(items.length, start + PER_PAGE)

  const showPage = (index: number) => {
    setPage(index)
    document.getElementById('hasil-menu')?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className="menu__list">
      <label className="search">
        <span className="sr-only">Cari nama menu atau kategori</span>
        <Icon name="search" size={22} />
        <input type="search" id="cari-menu" value={query} placeholder="Cari makanan atau minuman" autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(0)
          }} />
      </label>
      <div className="filters" role="group" aria-label="Kategori menu">
        {[ALL, ...categories].map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => {
            setCategory(c)
            setPage(0)
          }}>{c}</button>
        ))}
      </div>
      {items.length ? (
        <>
          <ul className="price-list" id="hasil-menu" aria-label="Hasil pencarian menu">
            {items.slice(start, end).map(item => (
              <li key={`${item.category}-${item.name}`}>
                <span>{item.name}<small>{item.category}</small></span>
                <strong>{rupiah(item.price)}</strong>
                {action?.(item)}
              </li>
            ))}
          </ul>
          <div className="pages">
            <span role="status">{start + 1}–{end} dari {items.length} menu</span>
            {items.length > PER_PAGE && (
              <>
                <button type="button" aria-label="Menu sebelumnya" disabled={page === 0} onClick={() => showPage(page - 1)}>
                  <Icon name="arrow-left" />
                </button>
                <button type="button" aria-label="Menu berikutnya" disabled={end === items.length} onClick={() => showPage(page + 1)}>
                  <Icon name="arrow-right" />
                </button>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="menu__empty">
          <p role="status">Menu itu belum ketemu. Coba nama atau kategori lain.</p>
          <button className="button" type="button" onClick={() => {
            setQuery('')
            setCategory(ALL)
            setPage(0)
            document.getElementById('cari-menu')?.focus()
          }}>Lihat semua menu</button>
        </div>
      )}
      <p className="menu__note">Daftar menu per {checked}. Cek harga dan ketersediaan di kasir.</p>
    </div>
  )
}
