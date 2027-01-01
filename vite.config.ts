import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

const text = {
  title: 'Warkop Antheng Jombang | Cek Kondisi Sebelum Berangkat',
  description: 'Lagi ramai? Cek laporan staf untuk lima area Warkop Antheng Jombang sebelum berangkat. Lihat tempatnya dalam 3D dan hitung patungan bersama teman.',
  noscript:
      '<h1>Antheng Jombang</h1><p>Aktifkan JavaScript untuk mengecek kondisi lima area sebelum berangkat.</p><p>Jl. Mayjend Sungkono No. 59, Sengon, Jombang.</p><p><a href="https://anthengwarkop.vercel.app/menu.html">Daftar menu</a></p>',
  head: '<link rel="preload" as="font" type="font/woff2" href="/src/assets/fonts/ooohbaby.woff2" crossorigin /><meta property="og:type" content="website" /><meta property="og:locale" content="id_ID" /><meta property="og:title" content="Antheng Jombang" />',
}

function documentText(showcase: boolean): Plugin {
  return {
    name: 'antheng-document-text',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace('<!--app:robots-->', !showcase ? '' : '<meta name="robots" content="noindex, nofollow" />')
          .replace(/<link\s+rel="icon"[^>]+>/, '<link rel="icon" href="/src/assets/site/ringan/logo.png" />')
          .replace('<!--app:title-->', text.title)
          .replace('<!--app:description-->', text.description)
          .replace('<!--app:head-->', text.head + '<meta property="og:description" content="' + text.description + '" />')
          .replace('<!--app:noscript-->', text.noscript),
    },
  }
}

// CDN tidak selalu memampatkan GLB. Pertahankan berkas asli sebagai cadangan.
const packedScene: Plugin = {
  name: 'packed-scene',
  apply: 'build',
  generateBundle(_, files) {
    for (const entry of Object.values(files)) {
      if (entry.type !== 'asset' || !entry.fileName.endsWith('.glb')) continue
      this.emitFile({
        type: 'asset', fileName: entry.fileName + '.gz',
        source: gzipSync(entry.source, { level: 9 }),
      })
    }
  },
}

export default defineConfig(({ mode }) => {
  const showcase = mode === 'panggung'
  const live = mode === 'live'
  const entry = showcase ? 'ShowcaseApp' : live ? 'LiveApp' : 'SiteApp'
  return {
    base: './',
    // Satu halaman tanpa router. Berkas yang hilang harus dijawab 404, bukan index.html.
    appType: 'mpa',
    publicDir: false,
    resolve: {
      alias: { '@app-entry': here('./src/app/' + entry + '.tsx') },
    },
    plugins: [react(), documentText(showcase), packedScene],
    build: {
      outDir: showcase ? 'dist-panggung' : live ? 'dist-live' : 'dist',
      emptyOutDir: true,
      chunkSizeWarningLimit: 800,
      // Nama chunk bersama Three.js mengikuti pola aset rilis pengunjung.
      rolldownOptions: {
        input: live ? [here('./index.html'), here('./admin/index.html')] : undefined,
        output: { chunkFileNames: chunk => 'assets/' + chunk.name.replace(/[^a-zA-Z0-9_-]/g, '-') + '-[hash].js' },
      },
    },
    // Tanpa ini Vite dev memuat ulang halaman saat Three.js pertama kali diminta.
    optimizeDeps: { include: ['three', 'three/addons/controls/OrbitControls.js', 'three/addons/loaders/GLTFLoader.js'] },
    server: { host: 'localhost', strictPort: true },
    preview: { host: 'localhost', strictPort: true },
  }
})
