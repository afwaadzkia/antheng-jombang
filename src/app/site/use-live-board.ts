import { useCallback, useEffect, useRef, useState } from 'react'
import { parseBoard } from '../../domain/live.ts'
import { areas } from './areas.ts'

const ids = areas.map(a => a.id)
type Data = ReturnType<typeof parseBoard>
const empty: Data = { versions: {}, reports: {} }

export function useLiveBoard(enabled = true) {
  const [board, setBoard] = useState(empty)
  const [error, setError] = useState(false)
  const refresh = useRef<() => void>(() => {})
  const apply = useCallback((result: unknown) => {
    const next = parseBoard(result, ids)
    setError(false)
    setBoard(prev => {
      // Tanggapan polling lama bisa tiba setelah admin menyimpan perubahan.
      if (ids.some(id => next.versions[id]! < (prev.versions[id] ?? 0))) return prev
      return ids.every(id => prev.versions[id] === next.versions[id]
        && prev.reports[id]?.status === next.reports[id]?.status) ? prev : next
    })
  }, [])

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
    refresh.current = read
    document.addEventListener('visibilitychange', read)
    window.addEventListener('online', read)
    function restore(event: PageTransitionEvent) { if (event.persisted) void read() }
    window.addEventListener('pageshow', restore)
    void read()
    return () => {
      stop()
      refresh.current = () => {}
      document.removeEventListener('visibilitychange', read)
      window.removeEventListener('online', read)
      window.removeEventListener('pageshow', restore)
    }
  }, [enabled, apply])
  return { board, error, apply, refresh: () => refresh.current() }
}
