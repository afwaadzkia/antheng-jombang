import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  IconBrandInstagram, IconBrandWhatsapp, IconCheck, IconCopy, IconShare, IconX,
} from '@tabler/icons-react'
import { chatLink, instagram, whatsapp } from '../../content/site.ts'
import { Band } from './ConditionsPanel.tsx'
import { areas } from './areas.ts'

export const external = { target: '_blank', rel: 'noopener noreferrer' }

export function Dialog({ title, children, close, type }: {
  title: string
  children: ReactNode
  close: () => void
  type: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog ref={ref} className={'sheet sheet-' + type} aria-labelledby="sheet-title"
      onCancel={close} onClick={event => { if (event.target === ref.current) close() }}>
      <div className="sheet-body">
        <div className="sheet-head">
          <Band />
          <h2 id="sheet-title">{title}</h2>
          <button className="round" aria-label="Tutup" onClick={close}><IconX /></button>
        </div>
        {children}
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
