import { useEffect, useRef, useState } from 'react'
import { IconArrowUpRight, IconFocus2, IconMap, IconMinus, IconPhoto, IconPlus, IconRefresh } from '@tabler/icons-react'
import { useNear } from './use-near.ts'
import { osmUrl } from '../../content/site.ts'
import entrance from '../../assets/site/ringan/pintu.webp'
import { external } from './Details.tsx'
import type { createStreetMap, MapStatus } from './street-map.ts'
import '../../styles/location-map.css'

export default function LocationMap() {
  const host = useRef<HTMLDivElement>(null)
  const nearby = useNear(host, 180)
  const street = useRef<ReturnType<typeof createStreetMap> | null>(null)
  const [photo, setPhoto] = useState(true)
  const [requested, requestMap] = useState(false)
  const [status, setStatus] = useState<MapStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!requested) return
    const container = host.current!
    let active = true
    async function load() {
      try {
        const { createStreetMap } = await import('./street-map.ts')
        if (active) street.current = createStreetMap(container, setStatus)
      } catch {
        if (active) setStatus('error')
      }
    }
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      observer?.disconnect()
      void load()
    }, { rootMargin: '240px' }) : null
    if (observer) observer.observe(container)
    else void load()
    return () => {
      active = false
      observer?.disconnect()
      street.current?.destroy()
      street.current = null
    }
  }, [requested, attempt])

  return (
    <div className="location-map" data-appear="image">
      <div className="map-switch" role="group" aria-label="Tampilan lokasi">
        <button aria-pressed={!photo} onClick={() => { requestMap(true); setPhoto(false) }}><IconMap /> Peta</button>
        <button aria-pressed={photo} onClick={() => setPhoto(true)}><IconPhoto /> Pintu masuk</button>
      </div>
      <div className="street-view" inert={photo} aria-hidden={photo}>
        <div ref={host} className="street-canvas" role="region" inert={status !== 'ready'}
          aria-label="Peta lokasi Antheng Jombang" />
        {status !== 'ready' && (
          <div className="map-message" role="status">
            {status === 'loading' ? 'Memuat peta…' : <>
              <span>Peta belum bisa dimuat.</span>
              <button onClick={() => { setStatus('loading'); setAttempt(n => n + 1) }}>
                <IconRefresh /> Coba lagi
              </button>
            </>}
          </div>
        )}
        {status === 'ready' && (
          <div className="map-tools" role="group" aria-label="Kontrol peta">
            <button aria-label="Kembali ke lokasi Antheng Jombang" title="Kembali ke lokasi Antheng Jombang"
              onClick={() => street.current?.reset()}><IconFocus2 /></button>
            <button aria-label="Perbesar peta" onClick={() => street.current?.zoom(1)}><IconPlus /></button>
            <button aria-label="Perkecil peta" onClick={() => street.current?.zoom(-1)}><IconMinus /></button>
          </div>
        )}
        <a className="map-open" href={osmUrl} {...external}>Buka OpenStreetMap <IconArrowUpRight /></a>
        <a className="map-credit" href="https://www.openstreetmap.org/copyright" {...external}>© OpenStreetMap contributors</a>
      </div>
      {photo && nearby && <img src={entrance} decoding="async" width="960" height="720" alt="Ilustrasi pintu masuk serong di sebelah parkir motor" />}
    </div>
  )
}
