import { useEffect, useRef, useState } from 'react'
import { deviceProfile } from '../../features/scene/profile.ts'
import lightFilm from '../../assets/site/ringan/tuang-hemat.mp4'
import film from '../../assets/site/ringan/tuang-es.mp4'
import firstFrame from '../../assets/site/ringan/gelas-awal.webp'
import still from '../../assets/site/ringan/gelas-besar.webp'
import smallStill from '../../assets/site/ringan/gelas.webp'

const reduced = '(prefers-reduced-motion: reduce)'

// Video dan gambar akhir berasal dari kamera yang sama. Peramban mendekode
// langsung ke layar tanpa menyalin piksel dari video ke kanvas setiap bingkai.
export default function IcedPour() {
  const video = useRef<HTMLVideoElement>(null)
  const [waiting, setWaiting] = useState(() => !document.hidden && !matchMedia(reduced).matches)
  const [poster] = useState(() => matchMedia('(max-width: 800px)').matches ? smallStill : still)

  useEffect(() => {
    const clip = video.current
    const motion = matchMedia(reduced)
    if (!clip?.parentElement || motion.matches || document.hidden) {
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
    clip.addEventListener('loadeddata', () => {
      clip.dataset.playing = 'true'
      // Gambar akhir dimuat di balik klip sebelum dekoder dilepas.
      setWaiting(false)
    }, { ...options, once: true })
    const mark = performance.getEntriesByName('antheng-open')[0]
    const earliest = (mark?.startTime ?? 0) + 320
    const link = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection
    const limited = deviceProfile() === 'compact' || /2g|3g/.test(link?.effectiveType ?? '')
    // Siapkan bingkai pertama saat tata letak dan font sedang dirender. Tunggu
    // empat bingkai stabil, dengan tambahan waktu tunggu maksimal 800 ms.
    start = requestAnimationFrame(() => {
      clip.muted = true
      clip.preload = 'auto'
      clip.src = limited ? lightFilm : film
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
    timeout = window.setTimeout(finish, 7500)
    return stop
  }, [])

  return <div className="iced-pour">
    <img src={waiting ? firstFrame : poster} width="700" height="1020"
      fetchPriority={waiting ? 'high' : 'auto'} decoding="async" alt="Es kopi susu Antheng" />
    <video ref={video} muted playsInline disablePictureInPicture tabIndex={-1} aria-hidden="true" />
  </div>
}
