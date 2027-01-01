import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  IconBrandInstagram, IconBrandWhatsapp, IconCheck, IconCopy, IconShare, IconX,
} from '@tabler/icons-react'
import { chatLink, instagram, whatsapp } from '../../content/site.ts'
import { Band } from './ConditionsPanel.tsx'
import { areas } from './areas.ts'

export const external = { target: '_blank', rel: 'noopener noreferrer' }

function openPhoto(node: HTMLDialogElement, origin: HTMLAnchorElement) {
  const image = node.querySelector('.place-photo')
  if (!image || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return
  const source = origin.getBoundingClientRect()
  const photo = image.getBoundingClientRect()
  const sheet = node.getBoundingClientRect()
  if (!source.width || !photo.width) return
  const angle = getComputedStyle(origin).getPropertyValue('--angle') || '0deg'
  const dx = source.left + source.width / 2 - photo.left - photo.width / 2
  const dy = source.top + source.height / 2 - photo.top - photo.height / 2
  const cut = Math.max(0, (photo.width - photo.height * origin.offsetWidth / origin.offsetHeight) / 2)
  const scale = origin.offsetWidth / (photo.width - 2 * cut)
  // Pertahankan proporsi gambar saat foto di album terbuka menjadi panel detail.
  node.style.transformOrigin = '50% ' + (photo.top - sheet.top + photo.height / 2) + 'px'
  return node.animate([{
    transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + angle + ') scale(' + scale + ')',
    clipPath: 'inset(' + (photo.top - sheet.top) + 'px ' + cut + 'px ' + (sheet.bottom - photo.bottom) +
      'px round ' + (origin.classList.contains('press-record') ? '50%' : '2px') + ')',
  }, {
    transform: 'none', clipPath: 'inset(0px 0px 0px round 22px)',
  }], { duration: 420, easing: 'cubic-bezier(.21,.78,.22,1)' })
}

export function Dialog({ title, children, close, type, origin, question }: {
  question?: { area?: string; count?: number }
  title: string
  origin?: HTMLAnchorElement
  children: ReactNode
  close: () => void
  type: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const resume = useRef<{ top: number; button: HTMLElement | null } | null>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    if (question) {
      node.scrollTop = 0
      node.querySelector<HTMLElement>('.sheet-head button')?.focus({ preventScroll: true })
    } else if (resume.current) {
      node.scrollTop = resume.current.top
      resume.current.button?.focus({ preventScroll: true })
      resume.current = null
    }
  }, [question])
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    const transition = origin && openPhoto(node, origin)
    return () => {
      transition?.cancel()
      node.close()
    }
  }, [origin])
  return (
    <dialog ref={ref} data-from-album={origin ? '' : undefined} className={'sheet sheet-' + (question ? 'contact' : type)} aria-labelledby="sheet-title"
      onClickCapture={event => {
        const button = (event.target as Element).closest<HTMLElement>('button')
        if (!question && button) resume.current = { top: event.currentTarget.scrollTop, button }
      }}
      onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === ref.current) close() }}>
      <div className="sheet-body">
        <div className="sheet-head">
          <Band />
          <h2 id="sheet-title">{question ? 'Tanya tempat' : title}</h2>
          <button className="round" aria-label="Tutup" title={question ? 'Kembali ke ' + title : undefined} onClick={close}><IconX /></button>
        </div>
        <div className="sheet-view" hidden={!!question}>{children}</div>
        {question && <Contact {...question} />}
      </div>
    </dialog>
  )
}

export function Copy({ value, label }: { value: string; label: string }) {
  const [result, setResult] = useState<'done' | 'fallback' | null>(null)
  const manual = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (result === 'fallback') manual.current?.select()
    if (result !== 'done') return
    const timer = window.setTimeout(() => setResult(null), 2500)
    return () => clearTimeout(timer)
  }, [result])
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setResult('done')
    } catch {
      setResult('fallback')
    }
  }
  return (
    <>
      <button className="inline-action" onClick={copy} aria-live="polite">
        {result === 'done' ? <><IconCheck /> Tersalin</> : <><IconCopy /> {label}</>}
      </button>
      {result === 'fallback' && (
        <label className="manual">Pilih teks di bawah, lalu salin
          <textarea ref={manual} readOnly value={value} onFocus={e => e.target.select()} />
        </label>
      )}
    </>
  )
}

export function Contact({ area, menu, count: initial = 2 }: { area?: string; menu?: string; count?: number }) {
  const [place, setPlace] = useState(area ?? '')
  const [count, setCount] = useState(String(initial))
  const [when, setWhen] = useState('hari ini')
  const category = menu && menu !== 'lengkap' ? ' ' + menu.toLowerCase() : ''
  const message = menu
    ? 'Halo, boleh minta daftar menu' + category + ' dan harganya di Antheng Jombang hari ini?'
    : 'Halo, ' + when + ' masih ada tempat untuk ' + count + ' orang di Antheng Jombang' + (place ? '? Kalau bisa, di ' + place.toLowerCase() + '.' : '?')
  const link = chatLink(whatsapp, message)
  return (
    <div className="sheet-content inquiry">
      {!menu && <>
        <label>Tempat duduk
          <select value={place} onChange={e => setPlace(e.target.value)}>
            <option value="">Area mana saja</option>
            <option>Area beratap</option>
            <option>Meja panjang</option>
            {areas.map(a => <option key={a.name}>{a.name}</option>)}
          </select>
        </label>
        <div className="inquiry-row">
          <label>Jumlah orang
            <select value={count} onChange={e => setCount(e.target.value)}>
              {Array.from({ length: 20 }, (_, i) => <option key={i} value={i+1}>{i+1} orang</option>)}
              <option value="lebih dari 20">Lebih dari 20</option>
            </select>
          </label>
          <label>Kapan datang?
            <select value={when} onChange={e => setWhen(e.target.value)}>
              <option value="hari ini">Hari ini</option>
              <option value="besok">Besok</option>
              <option value="akhir pekan ini">Akhir pekan ini</option>
            </select>
          </label>
        </div>
      </>}
      <p className="draft" aria-live="polite">{message}</p>
      <p className="note">{link
        ? 'Kirim pesan ini lewat WhatsApp untuk bertanya langsung.'
        : 'Salin pesan ini, lalu kirim lewat DM Instagram.'}</p>
      <div className="button-row">
        {link && <a className="pill" href={link} {...external}><IconBrandWhatsapp /> Buka WhatsApp</a>}
        <Copy key={message} label="Salin pesan" value={message} />
        {!link && <a className="pill outline" href={instagram} {...external}><IconBrandInstagram /> Buka Instagram</a>}
      </div>
    </div>
  )
}

export function Share({ link, text }: { link: string; text: string }) {
  const [fallback, setFallback] = useState(false)
  if (fallback || typeof navigator.share !== 'function') return <Copy label="Salin tautan" value={link} />
  async function send() {
    try {
      await navigator.share({ title: 'Ngopi di Antheng Jombang', text, url: link })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFallback(true)
    }
  }
  return <button className="inline-action" onClick={send}><IconShare aria-hidden="true" /> Bagikan</button>
}
