import { useCallback, useEffect, useRef, useState } from 'react'
import { expireReports, parseBoard } from '../../domain/live.ts'
import { validSeconds } from './conditions.ts'
import { areas } from './areas.ts'

const ids = areas.map(a => a.id)
type Data = ReturnType<typeof parseBoard>
const empty = { versions: {}, reports: {}, now: 0, received: 0 } satisfies Data & { received: number }

export function useLiveBoard(enabled = true) {
  const [board, setBoard] = useState<Data & { received: number }>(empty)
  const [error, setError] = useState(false)
  const refresh = useRef<() => Promise<void>>(async () => {})
  const apply = useCallback((result: unknown) => {
    const next = parseBoard(result, ids)
    const received = performance.now()
    setError(false)
    setBoard(prev => {
      // Tanggapan polling lama bisa tiba setelah admin menyimpan perubahan.
      if (ids.some(id => next.versions[id]! < (prev.versions[id] ?? 0))) return prev
      if (next.now < prev.now && ids.every(id => next.versions[id] === prev.versions[id])) return prev
      return ids.every(id => prev.versions[id] === next.versions[id]
        && prev.reports[id]?.status === next.reports[id]?.status
        && prev.reports[id]?.checkedAt === next.reports[id]?.checkedAt) ? prev : { ...next, received }
    })
  }, [])

  // Jangan menunggu respons berikutnya jika jaringan tersendat di batas 10 menit.
  useEffect(() => {
    if (!enabled) return
    const deadlines = Object.values(board.reports).flatMap(report =>
      report?.checkedAt ? [Date.parse(report.checkedAt) + (validSeconds - board.now) * 1000] : [])
    if (!deadlines.length) return
    const first = Math.min(...deadlines)
    const timer = window.setTimeout(() => {
      const elapsed = Math.max(first, performance.now() - board.received)
      const seconds = Math.floor(elapsed / 1000)
      setBoard(prev => prev === board ? {
        ...expireReports(board, elapsed), now: board.now + seconds, received: board.received + seconds * 1000,
      } : prev)
    }, Math.max(0, first - (performance.now() - board.received)))
    return () => window.clearTimeout(timer)
  }, [board, enabled])

  useEffect(() => {
    if (!enabled) return
    let timer = 0
    let request: AbortController | undefined
    let failures = 0
    function stop() {
      window.clearTimeout(timer)
      request?.abort()
      request = undefined
    }
    async function read() {
      stop()
      if (document.hidden) return
      const controller = request = new AbortController()
      const deadline = window.setTimeout(() => controller.abort(), 6500)
      try {
        const response = await fetch('/api/kondisi.php', {
          cache: 'no-store', credentials: 'omit', signal: controller.signal,
        })
        if (!response.ok) throw new Error()
        const json: unknown = await response.json()
        if (controller === request) { apply(json); failures = 0 }
      } catch {
        if (controller === request) {
          setError(true)
          setBoard(empty)
          failures = Math.min(3, failures + 1)
        }
      } finally {
        window.clearTimeout(deadline)
        if (controller === request) timer = window.setTimeout(read, 3000 * 2 ** failures)
      }
    }
    function offline() {
      stop()
      setError(true)
      setBoard(empty)
    }
    refresh.current = read
    document.addEventListener('visibilitychange', read)
    window.addEventListener('offline', offline)
    window.addEventListener('online', read)
    function restore(event: PageTransitionEvent) { if (event.persisted) void read() }
    window.addEventListener('pageshow', restore)
    void read()
    return () => {
      stop()
      refresh.current = async () => {}
      document.removeEventListener('visibilitychange', read)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', read)
      window.removeEventListener('pageshow', restore)
    }
  }, [enabled, apply])
  return { board, error, apply, refresh: () => refresh.current() }
}
