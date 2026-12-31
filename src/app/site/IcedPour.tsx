import { useEffect, useRef } from 'react'
import { deviceProfile } from '../../features/scene/profile.ts'
import lightFilm from '../../assets/site/ringan/tuang-hemat.mp4'
import film from '../../assets/site/ringan/tuang-es.mp4'

// Satu rekaman model 3D asli. Separuh kanan menyimpan alpha agar latar tetap transparan di iOS.
export default function IcedPour({ revealStill }: { revealStill: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const clip = video.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!clip || !canvas?.parentElement || motion.matches || document.hidden) return revealStill()
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return revealStill()
    clip.muted = true
    let stopped = false
    let frame = 0
    let last = -1
    let timeout = 0
    let opening = 0
    const stop = (leaving = false) => {
      if (stopped) return
      stopped = true
      cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
      window.clearTimeout(opening)
      seen.disconnect()
      motion.removeEventListener('change', finish)
      document.removeEventListener('visibilitychange', finish)
      document.removeEventListener('click', onAction, true)
      if (!leaving) revealStill()
      canvas.hidden = true
      canvas.width = scratch.width = 0
      clip.onended = clip.onerror = null
      clip.pause()
      clip.removeAttribute('src')
      clip.load()
    }
    const finish = () => stop()
    const onAction = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a,button')) finish()
    }
    const compact = deviceProfile() === 'compact'
    const w = canvas.width = Math.min(compact ? 350 : 560, Math.round(canvas.parentElement.clientWidth * Math.min(2, devicePixelRatio)))
    const h = canvas.height = Math.round(w * 816 / 560)
    if (!w) return revealStill()
    const scratch = document.createElement('canvas')
    scratch.width = w * 2
    scratch.height = h
    const buffer = scratch.getContext('2d', { willReadFrequently: true })
    if (!buffer) return revealStill()
    const paint = () => {
      if (stopped) return
      if (clip.ended || clip.error) return stop()
      if (clip.readyState >= 2 && last !== clip.currentTime) {
        last = clip.currentTime
        buffer.drawImage(clip, 0, 0, w * 2, h)
        // Satu pembacaan per bingkai. Kanvas tujuan memotong separuh kanan (masker).
        const packed = buffer.getImageData(0, 0, w * 2, h)
        const pixels = packed.data
        const stride = 4 * w
        for (let row = 0; row < pixels.length; row += 2 * stride) {
          for (let i = row; i < row + stride; i += 4) {
            const a = pixels[i + stride]!
            pixels[i + 3] = a < 7 ? 0 : a > 248 ? 255 : a
          }
        }
        ctx.putImageData(packed, 0, 0, 0, 0, w, h)
        if (canvas.hidden) {
          canvas.hidden = false
          // Muat gambar akhir saat video sedang diputar.
          revealStill()
        }
      }
      if (typeof clip.requestVideoFrameCallback === 'function') clip.requestVideoFrameCallback(paint)
      else frame = requestAnimationFrame(paint)
    }
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) stop()
    })
    seen.observe(canvas.parentElement)
    clip.onended = clip.onerror = finish
    motion.addEventListener('change', finish)
    document.addEventListener('visibilitychange', finish)
    document.addEventListener('click', onAction, true)
    clip.preload = 'auto'
    clip.src = compact ? lightFilm : film
    const mark = performance.getEntriesByName('antheng-open')[0]
    const wait = mark ? Math.max(0, mark.startTime + 560 - performance.now()) : 0
    opening = window.setTimeout(() => {
      if (!stopped) void clip.play().then(paint).catch(finish)
    }, wait)
    timeout = window.setTimeout(finish, 8500)
    return () => stop(true)
  }, [revealStill])
  return <>
    <video ref={video} muted playsInline disablePictureInPicture tabIndex={-1} aria-hidden="true" />
    <canvas className="iced-pour" ref={ref} hidden aria-hidden="true" />
  </>
}
