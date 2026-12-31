import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@app-entry'
import { prepareModel } from './features/scene/model-data.ts'

const root = document.getElementById('root')
if (!root) throw new Error('Elemen #root tidak ditemukan')

if (!location.hash || location.hash === '#beranda') prepareModel()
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
