import { useEffect, useState } from 'react'
import SiteApp from './SiteApp.tsx'
import { useSectionReveal } from './use-section-reveal.ts'
import { areas } from './site/areas.ts'
import { Band, Board, Status } from './site/ConditionsPanel.tsx'
import { checkTime, readings, words, type Reading } from './site/conditions.ts'
import type { AreaStatus } from '../domain/types.ts'
import { isAreaStatus } from '../domain/selectors.ts'
import { systemClock } from '../domain/clock.ts'

const key = 'antheng-kondisi-panggung-1'
const ribbon = 'Data uji · Tidak memesan tempat di warung'
const scenario: Record<string, AreaStatus> = {
  'teras': 'limited', 'halaman': 'open', 'teras-belakang': 'limited', 'selasar': 'open', 'indoor': 'full',
}
const seed = (now: number) => areas.map(({ id }, i) => ({
  id, status: scenario[id]!, at: new Date(now - (1+i%3)*60000).toISOString(),
}))

// Penyimpanan untuk peragaan di satu perangkat. Tidak ada akun, riwayat pelanggan,
// data pemesanan atau pengiriman laporan keluar dari profil peramban.
function connect() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(key, 1)
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore('area', { keyPath: 'id' })
      for (const row of seed(systemClock.now())) store.put(row)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function transaction(db: IDBDatabase, changes?: Reading[]) {
  return new Promise<Reading[]>((resolve, reject) => {
    const tx = db.transaction('area', changes ? 'readwrite' : 'readonly')
    const area = tx.objectStore('area')
    for (const item of changes ?? []) area.put(item)
    const request = area.getAll()
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = tx.onerror = () => reject(tx.error)
  })
}

export default function ShowcaseApp() {
  const [rows, setRows] = useState<Reading[]>([])
  const [store, setStore] = useState<{ db: IDBDatabase; channel?: BroadcastChannel } | null>(null)
  const [error, setError] = useState(false)
  const [staff, setStaff] = useState(location.hash === '#pantau')
  const staffPanel = useSectionReveal(staff)
  const [notice, setNotice] = useState('')
  const [now, setNow] = useState(systemClock.now)
  const reports = readings(rows, now)
  useEffect(() => {
    let alive = true
    let database: IDBDatabase | undefined
    let channel: BroadcastChannel | undefined
    const sync = () => setStaff(location.hash === '#pantau')
    const reload = async () => {
      if (document.hidden || !database) return
      try {
        const fresh = await transaction(database)
        if (alive) { setRows(fresh); setNow(systemClock.now()); setError(false) }
      } catch {
        if (alive) { setRows([]); setError(true) }
      }
    }
    connect().then(db => {
      if (!alive) { db.close(); return }
      database = db
      try { channel = new BroadcastChannel(key); channel.onmessage = reload } catch { /* baca ulang berkala */ }
      setStore({ db, channel })
      void reload()
    }).catch(() => { if (alive) setError(true) })
    const timer = window.setInterval(reload, 3000)
    window.addEventListener('hashchange', sync)
    document.addEventListener('visibilitychange', reload)
    return () => {
      alive = false
      window.clearInterval(timer)
      channel?.close()
      database?.close()
      window.removeEventListener('hashchange', sync)
      document.removeEventListener('visibilitychange', reload)
    }
  }, [])

  async function record(changes: Reading[], message: string) {
    if (!store) return
    try {
      const updated = await transaction(store.db, changes)
      setNow(systemClock.now()); setRows(updated); setError(false); setNotice(message)
      store.channel?.postMessage('refresh')
    } catch { setError(true); setRows([]); setNotice('Laporan belum tersimpan. Coba lagi.') }
  }

  return <Board.Provider value={{ reports, ribbon, error }}>
    {staff ? <main className="observer">
      <Band />
      <div className="frame" ref={staffPanel}>
        <p className="staff-label">Panel staf Antheng Jombang</p>
        <h1>Kondisi area</h1>
        <p>Cek tiap area, lalu pilih kondisinya. Kalau masih sama, tekan lagi untuk memperbarui waktu. Laporan berlaku 10 menit di peramban ini.</p>
        <nav><a className="pill" href="#beranda" target="_blank" rel="noopener">Buka halaman pengunjung</a>
          <button className="inline-action" disabled={!store} onClick={() => record(seed(systemClock.now()), 'Kondisi awal sudah dimuat.')}>Muat ulang skenario</button></nav>
        <p className="observer-notice" role="status">{error ? 'Laporan belum bisa disimpan di peramban ini.' : notice}</p>
        {areas.map(a => <div key={a.id} className="observer-area" data-appear>
          <img src={a.image} width="98" height="74" alt="" />
          <div><h2>{a.name}</h2><small>{checkTime(reports[a.id])}</small></div>
          <Status id={a.id} />
          <div className="filters" role="group" aria-label={a.name}>
            {Object.keys(words).filter(isAreaStatus).map(state =>
              <button key={state} disabled={!store} aria-pressed={reports[a.id]?.status === state}
                onClick={() => record([{ id:a.id, status:state, at:new Date(systemClock.now()).toISOString() }],
                  a.name + ' sekarang ' + words[state].toLowerCase() + '.')}>{words[state]}</button>)}
          </div>
        </div>)}
      </div>
    </main> : <SiteApp />}
  </Board.Provider>
}
