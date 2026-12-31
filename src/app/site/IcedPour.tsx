import { useEffect, useRef } from 'react'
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
    const stop = (leaving = false) => {
      if (stopped) return
      stopped = true
      cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
      seen.disconnect()
      motion.removeEventListener('change', finish)
      document.removeEventListener('visibilitychange', finish)
      if (!leaving) revealStill()
      canvas.hidden = true
      canvas.width = scratch.width = 0
      clip.onended = clip.onerror = null
      clip.pause()
      clip.removeAttribute('src')
      clip.load()
    }
    const finish = () => stop()
    const w = canvas.width = Math.min(560, Math.round(canvas.parentElement.clientWidth * Math.min(2, devicePixelRatio)))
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
        const rgb = buffer.getImageData(0, 0, w, h)
        const mask = buffer.getImageData(w, 0, w, h).data
        const pixels = rgb.data
        for (let i = 0; i < pixels.length; i += 4) {
          const a = mask[i]!
          pixels[i + 3] = a < 7 ? 0 : a > 248 ? 255 : a
        }
        ctx.putImageData(rgb, 0, 0)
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
    clip.src = film
    void clip.play().then(paint).catch(finish)
    timeout = window.setTimeout(finish, 8500)
    return () => stop(true)
  }, [revealStill])
  return <>
    <video ref={video} muted playsInline disablePictureInPicture tabIndex={-1} aria-hidden="true" />
    <canvas className="iced-pour" ref={ref} hidden aria-hidden="true" />
  </>
}
