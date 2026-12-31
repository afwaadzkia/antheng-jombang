import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@app-entry'
import { prepareModel } from './features/scene/model-data.ts'
import { deviceProfile } from './features/scene/profile.ts'

const root = document.getElementById('root')
if (!root) throw new Error('Elemen #root tidak ditemukan')

const onHome = () => !location.hash || location.hash === '#beranda'
if (onHome()) {
  // Beri klip pembuka prioritas di HP. Guliran ke denah tetap bisa memulai unduhan lebih dulu.
  if (deviceProfile() === 'desktop') prepareModel()
  else window.setTimeout(() => {
    if (onHome() && !document.querySelector('dialog[open]')) prepareModel()
  }, 1600)
}
const greeting = document.getElementById('salam')
if (greeting) {
  const dismiss = () => {
    document.documentElement.classList.remove('intro')
    greeting.remove()
    window.removeEventListener('pointerdown', dismiss)
    window.removeEventListener('keydown', dismiss)
    window.removeEventListener('wheel', dismiss)
  }
  greeting.addEventListener('animationend', event => { if (event.target === greeting) dismiss() })
  window.addEventListener('pointerdown', dismiss, { passive: true })
  window.addEventListener('keydown', dismiss)
  window.addEventListener('wheel', dismiss, { passive: true })
  window.setTimeout(dismiss, 900)
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
