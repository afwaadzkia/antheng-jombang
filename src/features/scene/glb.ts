// Pantau jeda tanpa data, sehingga koneksi pelan yang masih mengirim blok
// tidak diputus. Setiap percobaan memiliki sinyal sendiri.
async function bytes(url: string, background: boolean, idleMs: number) {
  const controller = new AbortController()
  const { signal } = controller
  let last = performance.now()
  function check() {
    const left = idleMs - (performance.now() - last)
    if (left <= 0) controller.abort()
    else timer = setTimeout(check, Math.ceil(left))
  }
  let timer = setTimeout(check, idleMs)
  try {
    const response = await fetch(url, { signal, priority: background ? 'low' : 'auto' })
    if (!response.ok) throw new Error('Berkas 3D tidak tersedia')
    last = performance.now()
    if (!response.body || typeof TransformStream === 'undefined') return await response.arrayBuffer()
    const progress = new TransformStream<Uint8Array, Uint8Array>({
      transform(block, stream) {
        last = performance.now()
        stream.enqueue(block)
      },
    })
    return await new Response(response.body.pipeThrough(progress, { signal })).arrayBuffer()
  } finally {
    clearTimeout(timer)
  }
}

function validate(raw: ArrayBuffer) {
  const header = new DataView(raw)
  if (raw.byteLength < 20 || header.getUint32(0, true) !== 0x46546c67 ||
    header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== raw.byteLength ||
    header.getUint32(16, true) !== 0x4e4f534a) throw new Error('Berkas 3D tidak valid')
  return raw
}

export async function fetchGlb(url: string, packed: boolean, background: boolean, idleMs = 5000) {
  if (packed && typeof DecompressionStream !== 'undefined') {
    try {
      const data = await bytes(url + '.gz', background, idleMs)
      // Sebagian peladen membuka gzip sebelum berkas diterima.
      if (new Uint8Array(data)[0] !== 0x1f) return validate(data)
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
      return validate(await new Response(stream).arrayBuffer())
    } catch (error) {
      if (background) throw error
    }
  }
  return validate(await bytes(url, background, idleMs * 2))
}
