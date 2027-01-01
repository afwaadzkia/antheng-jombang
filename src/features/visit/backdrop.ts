import { Light, Matrix4, type Camera, type Group, type Scene, type WebGLRenderer } from 'three'
import { actorLayer } from '../scene/visitors.ts'

// Saat hanya pengunjung yang bergerak, salin warna DAN kedalaman bangunan.
// Meja dan dinding tetap bisa menutupi figur tanpa menggambar seluruh warung.
export function createBackdrop(renderer: WebGLRenderer, scene: Scene, actors: Group) {
  const context = renderer.getContext()
  if (!(context instanceof WebGL2RenderingContext)) return
  const gl = context
  if (gl.getParameter(gl.SAMPLES) ||
    gl.getParameter(gl.DEPTH_BITS) !== 24 || gl.getParameter(gl.STENCIL_BITS) !== 8) return

  const frame = gl.createFramebuffer()
  const color = gl.createRenderbuffer()
  const depth = gl.createRenderbuffer()
  const view = new Matrix4()
  const lens = new Matrix4()
  let width = 0, height = 0, since = -1
  let saved = false, disabled = false

  function allocate() {
    width = gl.drawingBufferWidth
    height = gl.drawingBufferHeight
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, frame)
    gl.bindRenderbuffer(gl.RENDERBUFFER, color)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, width, height)
    gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color)
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, width, height)
    gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, depth)
    disabled = gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE
    gl.bindRenderbuffer(gl.RENDERBUFFER, null)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
  }

  function copy(binding: number) {
    // Kembalikan binding kanvas sebelum Three.js melanjutkan render.
    gl.bindFramebuffer(binding, frame)
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height,
      gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(binding, null)
  }
  function invalidate() {
    saved = false
    since = -1
  }
  function dispose() {
    disabled = true
    gl.deleteRenderbuffer(color)
    gl.deleteRenderbuffer(depth)
    gl.deleteFramebuffer(frame)
  }
  return {
    invalidate,
    dispose,
    render(camera: Camera, time: number) {
      if (disabled || renderer.getRenderTarget() || gl.isContextLost()) return false
      camera.updateMatrixWorld()
      if (since < 0 || !view.equals(camera.matrixWorldInverse) || !lens.equals(camera.projectionMatrix)
        || renderer.shadowMap.needsUpdate) {
        saved = false
        since = time
        view.copy(camera.matrixWorldInverse)
        lens.copy(camera.projectionMatrix)
        return false
      }
      if (time - since < 120) return false
      if (width !== gl.drawingBufferWidth || height !== gl.drawingBufferHeight) {
        allocate()
        if (disabled) { dispose(); return false }
        saved = false
      }
      if (!saved) {
        scene.traverse(node => { if (node instanceof Light) node.layers.enable(actorLayer) })
        actors.visible = false
        try {
          renderer.render(scene, camera)
          copy(gl.DRAW_FRAMEBUFFER)
        } finally {
          actors.visible = true
        }
        // Periksa kecocokan format saat pertama kali menyimpan saja.
        if (gl.getError() !== gl.NO_ERROR) { dispose(); return false }
        saved = true
      } else {
        // Kanvas tanpa preserveDrawingBuffer dikosongkan peramban pada
        // operasi gambar pertama. Pastikan itu terjadi sebelum pemulihan.
        renderer.clear(true, true, false)
        copy(gl.READ_FRAMEBUFFER)
      }
      const mask = camera.layers.mask
      const background = scene.background
      const clear = renderer.autoClear
      try {
        camera.layers.set(actorLayer)
        renderer.autoClear = false
        scene.background = null
        renderer.render(scene, camera)
      } finally {
        scene.background = background
        renderer.autoClear = clear
        camera.layers.mask = mask
      }
      return true
    },
  }
}
