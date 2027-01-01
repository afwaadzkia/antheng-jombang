// Satu permintaan untuk pembuka, denah dan jelajah. Modul ini tidak mengimpor Three.js.
import model from '../../assets/site/antheng-sela.glb?url'
import { fetchGlb } from './glb.ts'

let shared: Promise<ArrayBuffer> | undefined

export function loadModel(asset: string, background = false) {
  return fetchGlb(new URL(asset, document.baseURI).href, import.meta.env.PROD, background)
}

function read(background: boolean) {
  return shared ??= loadModel(model, background).catch(error => {
    shared = undefined
    throw error
  })
}

let warming = false
// Pengunjung sudah meminta Jelajah. Mulai bersama modul Three.js.
export function prepareWalk() {
  void read(false).catch(() => {})
}

export function prepareModel() {
  const connection = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string}}).connection
  if (shared || !import.meta.env.PROD || !navigator.onLine || document.hidden ||
    connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '') ||
    typeof DecompressionStream === 'undefined') return
  warming = true
  void read(true).catch(() => {}).finally(() => { warming = false })
}

export async function download(signal: AbortSignal) {
  signal.throwIfAborted()
  const retry = warming
  const data = await read(false).catch(error => {
    signal.throwIfAborted()
    if (!retry) throw error
    return read(false)
  })
  signal.throwIfAborted()
  return data
}
