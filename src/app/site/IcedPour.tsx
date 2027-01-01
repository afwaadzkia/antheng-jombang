import { useEffect, useRef, useState } from 'react'
import { deviceProfile } from '../../features/scene/profile.ts'
import type { Drink } from './pour-menu.ts'

const reduced = '(prefers-reduced-motion: reduce)'
const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

// Video dan gambar akhir berasal dari kamera yang sama. Peramban mendekode
// langsung ke layar tanpa menyalin piksel dari video ke kanvas setiap bingkai.
export default function IcedPour({ recipe, replay }: { recipe: Drink; replay: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const [waiting, setWaiting] = useState(() => !document.hidden && (replay || (!matchMedia(reduced).matches && !saveData())))
  const [poster] = useState(() => matchMedia('(max-width: 800px)').matches ? recipe.smallStill : recipe.still)

  useEffect(() => {
    const clip = video.current
    const motion = matchMedia(reduced)
    if (!clip?.parentElement || document.hidden || (!replay && (motion.matches || saveData()))) {
      setWaiting(false)
      return
    }
    let stopped = false
    let start = 0
    let timeout = 0
    const events = new AbortController()
    const options = { signal: events.signal }
    const stop = () => {
      if (stopped) return
      stopped = true
      events.abort()
      cancelAnimationFrame(start)
      clearTimeout(timeout)
      observer.disconnect()
      delete clip.dataset.playing
      clip.pause()
      clip.removeAttribute('src')
      clip.load()
    }
    const finish = () => {
      if (stopped) return
      setWaiting(false)
      stop()
    }
    // Koneksi yang lambat saat memuat gelas kosong tidak memotong akhir tuangan.
    const armTimeout = () => {
      clearTimeout(timeout)
      timeout = window.setTimeout(finish, 7500)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) finish()
    })
    observer.observe(clip.parentElement)
    motion.addEventListener('change', finish, options)
    document.addEventListener('visibilitychange', finish, options)
    document.addEventListener('click', event => {
      if (event.target instanceof Element && event.target.closest('a,button')) finish()
    }, { ...options, capture: true })
    clip.addEventListener('ended', finish, options)
    clip.addEventListener('error', finish, options)
    clip.addEventListener('playing', armTimeout, options)
    clip.addEventListener('loadeddata', () => {
      clip.dataset.playing = 'true'
      // Gambar akhir dimuat di balik klip sebelum dekoder dilepas.
      setWaiting(false)
    }, { ...options, once: true })
    const mark = performance.getEntriesByName('antheng-open')[0]
    const earliest = (mark?.startTime ?? 0) + 320
    const link = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection
    const limited = saveData() || deviceProfile() === 'compact' || /2g|3g/.test(link?.effectiveType ?? '')
    // Siapkan bingkai pertama saat tata letak dan font sedang dirender. Tunggu
    // empat bingkai stabil, dengan tambahan waktu tunggu maksimal 800 ms.
    start = requestAnimationFrame(() => {
      clip.muted = true
      clip.preload = 'auto'
      clip.src = limited ? recipe.lightFilm : recipe.film
      let previous = 0, stable = 0
      const play = (now: number) => {
        stable = now - previous <= 65 ? stable + 1 : 0
        previous = now
        if (now < earliest || (stable < 4 && now < earliest + 800)) {
          start = requestAnimationFrame(play)
          return
        }
        void clip.play().catch(finish)
      }
      start = requestAnimationFrame(play)
    })
    armTimeout()
    return stop
  }, [recipe, replay])

  return <div className="iced-pour">
    <img src={waiting ? recipe.start : poster} width="700" height="1020"
      fetchPriority={waiting ? 'high' : 'auto'} decoding="async" alt={recipe.name} />
    <video ref={video} muted playsInline disablePictureInPicture tabIndex={-1} aria-hidden="true" />
  </div>
}
