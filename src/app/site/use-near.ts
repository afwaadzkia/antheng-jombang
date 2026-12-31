import { useLayoutEffect, useState, type RefObject } from 'react'

interface NearOptions {
  initial?: boolean
  disabled?: boolean
  delay?: number
}

/** Mulai mengunduh ketika bagian ini hampir tampak. Tetap terpasang saat
 * pengunjung beralih bagian agar kamera dan posisi baca tidak direset. */
export function useNear(ref: RefObject<Element | null>, margin: number | string, options: NearOptions = {}) {
  const { initial = false, disabled = false, delay = 0 } = options
  const [near, setNear] = useState(initial || typeof IntersectionObserver === 'undefined')
  useLayoutEffect(() => {
    const element = ref.current
    if (near || !element || disabled) return
    let timer: number | undefined
    function begin() {
      observer.disconnect()
      setNear(true)
    }
    const observer = new IntersectionObserver(entries => {
      // Abaikan bagian yang hanya dilewati saat berpindah tautan atau menggulir cepat.
      window.clearTimeout(timer)
      if (!entries.at(-1)?.isIntersecting) return
      if (delay) timer = window.setTimeout(begin, delay)
      else begin()
    }, { rootMargin: typeof margin === 'number' ? margin + 'px 0px' : margin })
    observer.observe(element)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [ref, margin, near, disabled, delay])
  return near
}
