// Satu permintaan untuk pembuka, denah dan jelajah. Modul ini tidak mengimpor Three.js.
import model from '../../assets/site/antheng-sela.glb?url'

let shared: Promise<ArrayBuffer> | undefined

async function bytes(url: string, signal: AbortSignal, background: boolean) {
  const response = await fetch(url, { signal, priority: background ? 'low' : 'auto' })
  if (!response.ok) throw new Error('Berkas denah tidak tersedia')
  return response.arrayBuffer()
}

export async function loadModel(asset: string, background = false) {
  const timer = new AbortController()
  const deadline = window.setTimeout(() => timer.abort(), background ? 16000 : 35000)
  const url = new URL(asset, document.baseURI).href
  try {
    if (import.meta.env.PROD && typeof DecompressionStream !== 'undefined') {
      try {
        const packed = await bytes(url + '.gz', timer.signal, background)
        // Beberapa peladen menangani gzip tanpa bantuan peramban.
        const raw = new Uint8Array(packed)[0] === 0x1f
          ? await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
          : packed
        const header = new DataView(raw)
        if (header.getUint32(0, true) === 0x46546c67 && header.getUint32(8, true) === raw.byteLength) return raw
      } catch {
        timer.signal.throwIfAborted()
      }
      if (background) throw new Error('Tunda pengambilan model asli')
    }
    const raw = await bytes(url, timer.signal, false)
    if (raw.byteLength < 12 || new DataView(raw).getUint32(0, true) !== 0x46546c67) {
      throw new Error('Berkas denah tidak valid')
    }
    return raw
  } finally {
    window.clearTimeout(deadline)
  }
}

function read(background: boolean) {
  return shared ??= loadModel(model, background).catch(error => {
    shared = undefined
    throw error
  })
}

let warming = false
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
