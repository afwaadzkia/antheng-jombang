import { type Material, Mesh, type Object3D, Texture } from 'three'

export const meshesOf = (root: Object3D): Mesh[] => {
  const found: Mesh[] = []
  root.traverse((o) => {
    if (o instanceof Mesh) found.push(o)
  })
  return found
}

export const materialsOf = (mesh: Mesh): Material[] => (Array.isArray(mesh.material) ? mesh.material : [mesh.material])

/** Semua yang dibuat penampil dicatat di sini, lalu dilepas sekali. */
export function createBag() {
  const items = new Set<{ dispose(): void }>()
  const bitmaps = new Set<ImageBitmap>()
  return {
    add<T extends { dispose(): void }>(item: T): T {
      items.add(item)
      if (item instanceof Texture && item.image instanceof ImageBitmap) bitmaps.add(item.image)
      return item
    },
    addTree(root: Object3D) {
      for (const mesh of meshesOf(root)) {
        this.add(mesh.geometry)
        for (const material of materialsOf(mesh)) {
          this.add(material)
          for (const value of Object.values(material)) if (value instanceof Texture) this.add(value)
        }
      }
    },
    release() {
      for (const item of items) item.dispose()
      for (const bitmap of bitmaps) bitmap.close()
      items.clear()
      bitmaps.clear()
    },
  }
}

async function receive(url: string, signal: AbortSignal, onProgress: (ratio: number | null) => void): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  const total = response.headers.has('content-encoding') ? 0 : Number(response.headers.get('content-length')) || 0
  if (!response.body) return response.arrayBuffer()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let loaded = 0
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    loaded += value.length
    onProgress(total ? Math.min(1, loaded / total) : null)
  }
  return new Blob(chunks).arrayBuffer()
}

// Kedua penampil membaca GLB yang sama ketika berganti dari denah ke jelajah.
// Simpan hanya buffer lengkap terakhir. Masing-masing renderer mengelola objek GPU sendiri.
let recent: { url: string; data: ArrayBuffer } | undefined
export async function download(url: string, signal: AbortSignal, onProgress: (ratio: number | null) => void) {
  const src = new URL(url, document.baseURI).href
  if (recent?.url === src) {
    onProgress(1)
    return recent.data
  }
  let data: ArrayBuffer | undefined
  if (import.meta.env.PROD && typeof DecompressionStream !== 'undefined' && /\/antheng-sela-[^/]+\.glb$/.test(src)) {
    try {
      const bytes = await receive(src + '.gz', signal, onProgress)
      // Beberapa peladen sudah mengirim Content-Encoding: gzip.
      const compressed = new Uint8Array(bytes)[0] === 0x1f
      const stream = compressed && new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      const raw = stream ? await new Response(stream).arrayBuffer() : bytes
      const header = new DataView(raw)
      if (header.getUint32(0, true) === 0x46546c67 && header.getUint32(8, true) === raw.byteLength) data = raw
    } catch (error) {
      if (signal.aborted) throw error
    }
  }
  if (!data) data = await receive(src, signal, onProgress)
  signal.throwIfAborted()
  recent = { url: src, data }
  return data
}
