import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'

const live = process.argv[2] === 'live'
const dir = fileURLToPath(new URL(live ? '../dist-live/' : '../dist/', import.meta.url))
const files = readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter(file => file.isFile())
  .map(file => relative(dir, join(file.parentPath, file.name)).replaceAll('\\', '/'))
const read = file => readFileSync(join(dir, file), 'utf8')
const pours = new Set(['', 'matcha-', 'stroberi-'].flatMap(flavour =>
  ['es', 'hemat'].map(quality => 'tuang-' + flavour + quality)))

for (const file of files) {
  if (live && file === 'admin/index.html') {
    assert.match(read(file), /noindex/)
    continue
  }
  const pour = file.match(/^assets\/(tuang-[\w-]+)-[\w-]{8}\.mp4$/)?.[1]
  if (pour) {
    assert.ok(pours.delete(pour), 'Klip tidak dikenal atau ganda ' + file)
    const clip = readFileSync(join(dir, file))
    assert.ok(clip.length <= (pour.endsWith('-hemat') ? 220_000 : 450_000), file)
    const header = clip.indexOf('moov')
    assert.ok(header > 0 && header < clip.indexOf('mdat'), 'MP4 harus dapat diputar lebih awal')
    continue
  }
  assert.match(file, /^(index\.html|assets\/[\w-]+\.(png|webp|glb(?:\.gz)?|js|css|woff2?))$/)
  if (!/\.(html|js|css)$/.test(file)) continue
  // Jangan sertakan data panggung atau jalur keramaian buatan di situs pengunjung.
  assert.doesNotMatch(read(file), /simulasi|data uji|preview-people|staf-|indexedDB|BroadcastChannel|hold_until|katalog\.json|contoh|[a-z]:[\\/]Users[\\/]/i, file)
}
assert.deepEqual([...pours], [], 'Setiap racikan harus memiliki versi biasa dan hemat')
const html = read('index.html')
assert.doesNotMatch(html, /(?:src|href)="\/|noindex|<!--app:/)
const entry = html.match(/src="\.\/(assets\/[^"]+\.js)"/)?.[1]
assert.ok(entry, 'Skrip beranda tidak ditemukan')
assert.doesNotMatch(read(entry), /WebGLRenderer/)
assert.match(read(entry), /Buku menu/)
if (live) {
  assert.ok(files.includes('admin/index.html'))
  assert.doesNotMatch(read(entry), /api\/admin\.php/)
  assert.ok(files.some(f => f.endsWith('.js') && read(f).includes('/api/kondisi.php')))
}
assert.ok(files.some(file => /logo-.*\.png$/.test(file)), 'Logo belum tersedia')
const models = files.filter(file => file.endsWith('.glb'))
assert.equal(models.length, 4)
for (const [name, limit] of [['antheng-sela', 3_000_000], ['petugas', 185_000], ['duduk', 350_000], ['pengunjung', 550_000]]) {
  const model = models.find(file => file.startsWith('assets/' + name + '-'))
  assert.ok(model, name)
  assert.ok(statSync(join(dir, model)).size <= limit)
  const compressed = readFileSync(join(dir, model + '.gz'))
  if (name === 'petugas') assert.ok(compressed.length <= 130_000)
  if (name === 'duduk') assert.ok(compressed.length <= 240_000)
  if (name === 'pengunjung') assert.ok(compressed.length <= 370_000)
  assert.deepEqual(gunzipSync(compressed), readFileSync(join(dir, model)))
}
console.log('Build pengunjung lulus pemeriksaan, ' + files.length + ' berkas di ' + (live ? 'dist-live/' : 'dist/'))
