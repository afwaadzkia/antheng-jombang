import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'

const dir = fileURLToPath(new URL('../dist/', import.meta.url))
const files = readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter(file => file.isFile())
  .map(file => relative(dir, join(file.parentPath, file.name)).replaceAll('\\', '/'))
const read = file => readFileSync(join(dir, file), 'utf8')

for (const file of files) {
  assert.match(file, /^(index\.html|assets\/[\w-]+\.(png|webp|glb(?:\.gz)?|js|css|woff2?))$/)
  if (!/\.(html|js|css)$/.test(file)) continue
  assert.doesNotMatch(read(file), /simulasi|staf-|indexedDB|BroadcastChannel|hold_until|katalog\.json|contoh|[a-z]:[\\/]Users[\\/]/i, file)
}
const html = read('index.html')
assert.doesNotMatch(html, /(?:src|href)="\/|noindex|<!--app:/)
const entry = html.match(/src="\.\/(assets\/[^"]+\.js)"/)?.[1]
assert.ok(entry, 'Skrip beranda tidak ditemukan')
assert.doesNotMatch(read(entry), /WebGLRenderer/)
assert.match(read(entry), /Buku menu/)
assert.ok(files.some(file => /logo-.*\.png$/.test(file)), 'Logo belum tersedia')
const models = files.filter(file => file.endsWith('.glb'))
assert.equal(models.length, 1)
assert.ok(statSync(join(dir, models[0])).size <= 3_000_000)
assert.deepEqual(gunzipSync(readFileSync(join(dir, models[0] + '.gz'))), readFileSync(join(dir, models[0])))
console.log('Build pengunjung lulus pemeriksaan, ' + files.length + ' berkas di dist/')
