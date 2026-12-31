// Buat peta penghalang dari geometri GLB lokal. Tekstur tidak diperlukan.
import { readFileSync, writeFileSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Vector3 } from 'three'

const asset = new URL('../src/assets/site/antheng-sela.glb', import.meta.url)
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
const bytes = readFileSync(asset)
const { scene } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
scene.updateMatrixWorld()
const width = 390, height = 360, step = 0.1, x0 = -25.6, z0 = -31.2
const map = new Uint8Array(width * height)
const points = [new Vector3(), new Vector3(), new Vector3()]

// Proyeksi jejak segitiga ke kisi. Samping yang tegak juga harus menutup sel.
function mark(a, b, c) {
  const floor = (a.z + b.z + c.z) / 3 < -11 ? -.48 : 0
  if (Math.max(a.y, b.y, c.y) < floor + .26 || Math.min(a.y, b.y, c.y) > floor + 1.78) return
  const corners = [a, b, c]
  for (const p of corners) {
    p.x = (p.x - x0) / step
    p.z = (p.z - z0) / step
  }
  const near = Math.max(0, Math.floor(Math.min(a.z, b.z, c.z)))
  const far = Math.min(height - 1, Math.floor(Math.max(a.z, b.z, c.z)))
  for (let z = near; z <= far; z++) {
    let left = width, right = -1
    for (const [p, q] of [[a,b], [b,c], [c,a]]) {
      if (Math.min(p.z, q.z) > z + 1 || Math.max(p.z, q.z) < z) continue
      const xAt = (r) => p.x + (q.x - p.x) * Math.max(0, Math.min(1, (r - p.z) / (q.z - p.z)))
      const lo = p.z === q.z ? p.x : xAt(z)
      const hi = p.z === q.z ? q.x : xAt(z + 1)
      left = Math.min(left, Math.floor(lo), Math.floor(hi))
      right = Math.max(right, Math.floor(lo), Math.floor(hi))
    }
    for (let x = Math.max(0, left); x <= Math.min(width - 1, right); x++) map[z * width + x] = 1
  }
}
scene.traverse((m) => {
  if (!m.isMesh || /^(HIT_|Anak_tangga|Tepi_undak|Bordes_|Bibir_pondasi|Teras_depan|Pondasi_|Lantai_|Tanah|Jalur_turun|Parkir$)/.test(m.name)) return
  const { index, attributes } = m.geometry
  for (let i = 0; i < (index ?? attributes.position).count; i += 3) {
    points.forEach((p, k) => p.fromBufferAttribute(attributes.position, index ? index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld))
    mark(...points)
  }
})

// Sisakan jarak untuk tubuh pengunjung. Batasi akses ke zona tamu dan tangga.
const rows = []
for (let z = 0; z < height; z++) {
  const row = []
  let open = false
  for (let x = 0; x < width; x++) {
    const X = x0 + step * (x + .5), Z = z0 + step * (z + .5)
    let clear = X > -25 && X < 12.6 && Z > -30.65 && Z < 4.55 && !(X < -13.15 && Z > -9.85 && Z < 0)
    if (Z >= -11.25 && Z <= -10.88 && X > -12.2) clear = false
    for (let dz = -2; dz <= 2 && clear; dz++)
      for (let dx = -2; dx <= 2; dx++)
        if (dx*dx + dz*dz <= 4 && map[(z + dz) * width + x + dx]) clear = false
    if (clear !== open) row.push(x)
    open = clear
  }
  rows.push(row)
}
writeFileSync(new URL('../src/features/visit/grid.json', import.meta.url), JSON.stringify({ x0, z0, step, rows }) + '\n')
console.log('Kisi jalur tersimpan.', width, height)
