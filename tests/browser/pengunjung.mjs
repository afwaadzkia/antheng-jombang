// Jalankan sesudah npm run build:live. Seluruh permintaan kondisi dilayani di loopback.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { preview } from 'vite'

const chrome = process.env.CHROME_BIN || (process.platform === 'win32'
  ? join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe') : 'google-chrome')
const test = readFileSync(new URL('./skenario.js', import.meta.url), 'utf8')
const page = readFileSync('dist-live/index.html', 'utf8').replace('</body>', () => '<script type="module">' + test + '</script></body>')
const server = await preview({
  configFile: false,
  build: { outDir: 'dist-live' },
  preview: { host: '127.0.0.1', port: 0, open: false },
  plugins: [{
    name: 'uji-pengunjung',
    configurePreviewServer(instance) {
      instance.middlewares.use((req, res, next) => {
        if (req.url === '/') {
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.setHeader('Content-Security-Policy', "connect-src 'self'")
          return res.end(page)
        }
        if (req.url !== '/api/kondisi.php') return next()
        const now = Math.floor(Date.now() / 1000)
        const ids = ['teras', 'halaman', 'teras-belakang', 'selasar', 'indoor']
        const states = ['limited', 'full', 'open', 'full', 'open']
        const areas = ids.map((id, i) => ({ id, status: states[i], version: 1, at: now }))
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ now, areas }))
      })
    },
  }],
})
const profile = mkdtempSync(join(tmpdir(), 'antheng-uji-'))
try {
  const url = server.resolvedUrls.local[0] + '#kondisi/beratap'
  const { stdout } = await promisify(execFile)(chrome, [
    '--headless', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-gpu', '--force-prefers-reduced-motion', '--window-size=390,844',
    '--user-data-dir=' + profile, '--virtual-time-budget=12000', '--dump-dom', url,
  ], { timeout: 45000, windowsHide: true, maxBuffer: 4000000 })
  const result = stdout.match(/data-hasil="([^"]+)"/)?.[1]
  assert.equal(result, 'lulus', result || 'Skenario peramban belum selesai')
  console.log('Lulus. Filter beratap, kondisi, Tanya tempat, patungan per menu dan bagi rata.')
} finally {
  await server.close()
  if (dirname(profile) === resolve(tmpdir()) && profile.startsWith(join(tmpdir(), 'antheng-uji-'))) {
    rmSync(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 300 })
  }
}
