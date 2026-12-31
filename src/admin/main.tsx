import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  IconArrowUpRight, IconCheck, IconEye, IconEyeOff, IconLogout, IconKey, IconX,
} from '@tabler/icons-react'
import { areas } from '../app/site/areas.ts'
import { expiryTime, nextCheck, validSeconds, words } from '../app/site/conditions.ts'
import { useLiveBoard } from '../app/site/use-live-board.ts'
import type { EffectiveStatus } from '../domain/types.ts'
import logo from '../assets/site/ringan/logo.png'
import './style.css'

interface Session {
  signed: boolean
  rotate: boolean
  csrf: string
}
type Action = 'login' | 'logout' | 'password' | 'set'
const options = ['open', 'limited', 'full', 'closed'] as const

class PanelError extends Error {
  readonly code: number
  constructor(code: number, message: string) {
    super(message)
    this.code = code
  }
}

async function request(action?: Action, data?: object, csrf = '') {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 12000)
  try {
    const r = await fetch('/api/admin.php', {
      method: action ? 'POST' : 'GET',
      cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
      headers: action ? { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf } : undefined,
      body: action ? JSON.stringify({ action, ...data }) : undefined,
    })
    const result = await r.json()
    if (!r.ok) throw new PanelError(r.status, result.error || 'Periksa koneksi dan coba lagi.')
    return result
  } finally {
    window.clearTimeout(timeout)
  }
}

function Password({ label, name, fresh = false }: { label: string; name: string; fresh?: boolean }) {
  const [visible, show] = useState(false)
  return <div className="field">
    <label htmlFor={name}>{label}</label>
    <div className="control">
      <input type={visible ? 'text' : 'password'} id={name} name={name}
        minLength={fresh ? 12 : undefined} maxLength={72} required
        autoComplete={fresh ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false} />
      <button type="button" onClick={() => show(!visible)}
        aria-label={(visible ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase()}>
        {visible ? <IconEyeOff /> : <IconEye />}
      </button>
    </div>
  </div>
}

function Deadline({ checkedAt, now, received }: { checkedAt: string; now: number; received: number }) {
  const [tick, setTick] = useState(() => performance.now())
  useEffect(() => {
    const timer = window.setInterval(() => setTick(performance.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  const seconds = Date.parse(checkedAt) / 1000 + validSeconds - now - Math.max(0, tick - received) / 1000
  return seconds <= 120 ? <strong role="status" style={{ color: '#9a3b12' }}> · Cek lagi, sisa {Math.max(1, Math.ceil(seconds / 60))} menit</strong> : null
}

function Admin() {
  const [session, setSession] = useState<Session | null>(null)
  const [changing, setChanging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, notify] = useState('')
  const change = !!session?.rotate || changing
  const editing = !!session?.signed && !change
  const live = useLiveBoard(editing)
  const { count, next } = nextCheck(areas, live.board.reports)

  useEffect(() => {
    request().then(setSession).catch(() => setError('Panel belum bisa dibuka. Periksa koneksi internet.'))
    const restore = (event: PageTransitionEvent) => { if (event.persisted) location.reload() }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => notify(''), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  async function send(action: Action, data?: object, message = '') {
    if (busy || !session) return
    setBusy(true)
    setError('')
    notify('')
    try {
      const result = await request(action, data, session.csrf)
      if (action === 'set') live.apply(result)
      else {
        setSession(result)
        setChanging(false)
        window.scrollTo(0, 0)
      }
      notify(message)
    } catch (err) {
      setError(err instanceof PanelError ? err.message : 'Belum ada konfirmasi dari server. Periksa koneksi dan status terbaru.')
      if (action === 'set') live.refresh()
      if (err instanceof PanelError && (err.code === 401 || err.code === 403)) {
        setChanging(false)
        setSession(null)
        try { setSession(await request()) } catch { /* tombol muat ulang tersedia */ }
      }
    } finally { setBusy(false) }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (!change) return void send('login', { password })
    const next = form.get('next')
    if (next !== form.get('repeat')) {
      setError('Kedua kata sandi baru harus sama.')
      return
    }
    void send('password', { password, next }, 'Kata sandi berhasil diganti.')
  }

  function update(id: string, name: string, status: EffectiveStatus) {
    const version = live.board.versions[id]
    if (version === undefined) return
    if (status === 'unknown' && !window.confirm('Kembalikan ' + name + ' ke “Belum dicek”?')) return
    void send('set', { id, status, version }, name + ' · ' + words[status])
  }
  function togglePassword() {
    setChanging(!changing)
    setError('')
    window.scrollTo(0, 0)
  }
  return <>
    <header><div className="wrap">
      <div className="identity"><img src={logo} alt="Antheng Jombang" /><span>Panel staf</span></div>
      <a href="/" target="_blank" rel="noopener">Lihat web <IconArrowUpRight /></a>
    </div></header>
    {!session ? <main className="wrap waiting">
      <p role="status">{error || 'Membuka panel…'}</p>
      {error && <button className="submit" onClick={() => location.reload()}>Muat ulang</button>}
    </main> : !editing ? <main className="login">
      <div className="view" />
      <form key={change ? 'change' : 'login'} onSubmit={submit}>
        <h1>{change ? 'Ganti kata sandi' : 'Masuk sebagai staf'}</h1>
        <p>{session.rotate ? 'Ganti sandi awal sebelum memperbarui kondisi. Gunakan minimal 12 karakter.'
          : change ? 'Gunakan minimal 12 karakter. Sesi lain akan berakhir.'
          : 'Kelola kondisi tempat duduk di Antheng Jombang.'}</p>
        <input type="hidden" name="username" autoComplete="username" value="admin" />
        <Password name="password" label={change ? 'Kata sandi saat ini' : 'Kata sandi'} />
        {change && <>
          <Password name="next" label="Kata sandi baru" fresh />
          <Password name="repeat" label="Ulangi kata sandi baru" fresh />
        </>}
        {error && <p className="problem" role="alert">{error}</p>}
        <button className="submit" disabled={busy}>{busy ? 'Memproses…' : change ? 'Simpan kata sandi' : 'Masuk'}</button>
        {change && <button type="button" disabled={busy} className="cancel"
          onClick={session.rotate ? () => void send('logout') : togglePassword}>{session.rotate ? 'Keluar' : 'Batal'}</button>}
      </form>
    </main> : <main className="wrap board">
      <h1>Kondisi area</h1>
      <p>Periksa tiap area, lalu ketuk kondisinya. Jika masih sama, ketuk lagi setelah dicek. Laporan berlaku 10 menit.</p>
      {live.error && <div className="problem" role="alert">Kondisi belum bisa dimuat. <button onClick={live.refresh}>Coba lagi</button></div>}
      {next && live.board.now > 0 && <div className="check-next">
        <span role="status">{count} dari {areas.length} area dicek</span>
        <button onClick={() => {
          const row = document.getElementById('cek-' + next.id)
          row?.scrollIntoView({ block: 'center' })
          row?.focus({ preventScroll: true })
        }}>{count === areas.length ? 'Cek ulang' : 'Cek'} {next.name} ↓</button>
      </div>}
      <div aria-busy={busy}>
        {areas.map(({ id, name, small }) => {
          const report = live.board.reports[id]
          const state = report?.status ?? 'unknown'
          const loading = live.board.versions[id] === undefined
          return <section key={id} aria-label={name} id={'cek-' + id} tabIndex={-1}>
            <div className="area">
              <img src={small} alt="" width="60" height="54" />
              <div>
                <h2>{name}</h2>
                <small>{loading ? live.error ? 'Koneksi terputus' : 'Memuat…' :
                  report ? 'Berlaku hingga ' + expiryTime(report) : 'Belum dicek'}
                  {report?.checkedAt && <Deadline checkedAt={report.checkedAt} now={live.board.now} received={live.board.received} />}</small>
              </div>
              {report && <button className="clear" disabled={busy} aria-label={'Batalkan laporan ' + name}
                onClick={() => update(id, name, 'unknown')}><IconX /></button>}
            </div>
            <div className="choices" role="group" aria-label={'Kondisi ' + name}>
              {options.map(key => <button key={key} data-state={key} aria-pressed={state === key}
                disabled={busy || loading} onClick={() => update(id, name, key)}>
                {state === key ? <IconCheck /> : <i />}{words[key]}
              </button>)}
            </div>
          </section>
        })}
      </div>
      <footer>
        <button disabled={busy} onClick={togglePassword}><IconKey />Ganti kata sandi</button>
        <button disabled={busy} onClick={() => void send('logout')}><IconLogout />Keluar</button>
      </footer>
      {error && <div className="toast problem" role="alert">{error}
        <button onClick={() => setError('')} aria-label="Tutup pesan"><IconX /></button></div>}
    </main>}
    {notice && <div className="toast" role="status"><IconCheck />{notice}</div>}
  </>
}

createRoot(document.getElementById('root')!).render(<Admin />)
