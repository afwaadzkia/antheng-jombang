import { divIcon, map, marker, tileLayer } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { sengon } from '../../content/site.ts'

export type MapStatus = 'loading' | 'ready' | 'error'

export function createStreetMap(host: HTMLElement, status: (value: MapStatus) => void) {
  const animated = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const view = map(host, {
    center: sengon, zoom: sengon.zoom, minZoom: 3, maxZoom: 19,
    attributionControl: false, zoomControl: false, scrollWheelZoom: false,
    zoomAnimation: animated, fadeAnimation: animated, inertia: animated,
  })

  // Kredit dan kontrol ditampilkan di luar kanvas agar tetap terbaca saat peta digeser.
  const streets = tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, updateWhenIdle: true,
  })
  let loaded = 0
  streets.on('loading', () => { loaded = 0 })
  streets.on('tileload', () => {
    if (++loaded === 1) status('ready')
  })
  streets.on('load', () => {
    if (!loaded) status('error')
  })
  streets.addTo(view)

  const pin = marker(sengon, {
    icon: divIcon({
      className: 'sengon-pin',
      html: '<span>Antheng Jombang</span><i></i>',
      iconSize: [146, 62], iconAnchor: [73, 51],
    }),
    title: 'Perbesar lokasi Antheng Jombang',
    autoPanOnFocus: false,
  }).addTo(view)
  const focusPin = () => view.setView(sengon, Math.max(view.getZoom(), 18), { animate: animated })
  pin.on('click', focusPin)
  pin.on('keydown', ({ originalEvent }) => {
    if (originalEvent.key === 'Enter' || originalEvent.key === ' ') {
      originalEvent.preventDefault()
      focusPin()
    }
  })

  const resize = new ResizeObserver(() => view.invalidateSize({ animate: false }))
  resize.observe(host)
  return {
    zoom: (amount: number) => view.setZoom(view.getZoom() + amount, { animate: animated }),
    reset: () => view.setView(sengon, sengon.zoom, { animate: animated }),
    destroy() {
      resize.disconnect()
      streets.off('loading').off('tileload').off('load')
      view.remove()
    },
  }
}
