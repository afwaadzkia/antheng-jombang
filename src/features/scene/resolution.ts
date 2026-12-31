import type { WebGLRenderer } from 'three'

/**
 * Target Full HD pada kedua orientasi. Semua bingkai memakai rasio yang sama
 * hingga ukuran layar berubah. Batas atas setara 4K agar MSAA muat di GPU.
 */
export function displayScale(width: number, height: number, dpr: number, maxSide: number) {
  if (!(width > 0 && height > 0)) return 1
  const long = Math.max(width, height)
  const short = Math.min(width, height)
  const target = Math.max(dpr, 1920 / long, 1080 / short)
  const ceiling = Math.min(maxSide / long, Math.sqrt((3840 * 2160) / (width * height)))
  return Math.min(ceiling, Math.ceil(target * 1e6) / 1e6)
}

export function createViewport(renderer: WebGLRenderer) {
  const gl = renderer.getContext()
  const maxSide = Math.min(renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
  let w = 0, h = 0, scale = 0
  const size = (width: number, height: number, dpr = window.devicePixelRatio || 1) => {
    const next = displayScale(width, height, dpr, maxSide)
    if (width === w && height === h && next === scale) return
    // setDrawingBufferSize menyetel ketiga nilai sekaligus sehingga kanvas
    // tidak sempat digambar di resolusi CSS selama transisi atau rotasi layar.
    renderer.setDrawingBufferSize(width, height, next)
    w = width
    h = height
    scale = next
  }
  return size
}
