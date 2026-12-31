import { deviceProfile } from './profile.ts'
import {
  BackSide, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, Scene, SphereGeometry,
  SRGBColorSpace, TextureLoader, type PerspectiveCamera, type Texture,
} from 'three'

import type { Pose } from '../tour/path.ts'

export type DetailView = { url: string; pose: Pose }

/**
 * Semua kamera equirectangular Blender menghadap +X, zenit +Z di Blender.
 * Sesudah konversi glTF, sisi kanan foto mengarah ke +Z. Kamera tur tetap
 * memegang posisi, sudut, pergeseran lensa dan kontrol sentuh yang sama.
 */
export function createPanorama(invalidate: () => void, radius = 32) {
  const profile = deviceProfile()
  const mobile = profile !== 'desktop'
  const room = new Scene()
  const geometry = new SphereGeometry(radius, mobile ? 80 : 160, mobile ? 48 : 96)
  const material = new MeshBasicMaterial({ side: BackSide, toneMapped: false, depthWrite: false })
  const screen = new Mesh(geometry, material)
  screen.scale.z = -1
  screen.renderOrder = -10
  room.add(screen)

  // Sudut depan juga dirender dengan lensa perspektif asli. Proyeksikan
  // kembali pada bidang kamera agar tulisan dan kisi tetap tajam saat menoleh.
  const frontMaterial = new MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })
  frontMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 edgeDist = min(vMapUv, vec2(1.0) - vMapUv);
      diffuseColor.a *= smoothstep(0.0, 0.09, min(edgeDist.x, edgeDist.y));`)
  }
  const front = new Mesh(new PlaneGeometry(1, 1), frontMaterial)
  front.visible = false
  room.add(front)
  const loader = new TextureLoader()
  let source: string | undefined
  let disposed = false
  let loaded: Texture | null = null

  function clear() {
    front.visible = false
    frontMaterial.map?.dispose()
    frontMaterial.map = null
    loaded?.dispose()
    material.map = loaded = null
  }

  return {
    at(url: string | undefined, camera: PerspectiveCamera, detail?: DetailView) {
      if (url && source !== url) {
        source = url
        clear()
        if (detail) {
          const { pose } = detail
          const depth = 8
          const height = depth * 2 * Math.tan(MathUtils.degToRad(pose.fov) / 2)
          front.rotation.set(MathUtils.degToRad(pose.pitch), MathUtils.degToRad(-pose.yaw - 90), 0, 'YXZ')
          front.scale.set(height * 4 / 3, height, 1)
          front.position.set(0, 0, -depth).applyEuler(front.rotation)
          loader.load(detail.url, texture => {
            if (disposed || source !== url) { texture.dispose(); return }
            texture.colorSpace = SRGBColorSpace
            texture.anisotropy = mobile ? 2 : 4
            frontMaterial.map = texture
            frontMaterial.needsUpdate = true
            front.visible = true
            invalidate()
          })
        }
        loader.load(url, (texture: Texture) => {
          if (disposed || source !== url) {
            texture.dispose()
            return
          }
          // Latar jauh 6144 × 3072 menghabiskan sekitar 96 MiB GPU dengan mipmap.
          // Sisakan panorama detail asli saat pengunjung membuka tampilan 360°.
          const maxWidth = profile === 'compact' ? 2048 : 3072
          const image = texture.image as HTMLImageElement
          if (mobile && radius > 32 && image.width > maxWidth) {
            const layer = document.createElement('canvas')
            layer.width = maxWidth
            layer.height = maxWidth / 2
            const ctx = layer.getContext('2d')
            if (ctx) {
              ctx.drawImage(image, 0, 0, layer.width, layer.height)
              texture.image = layer
            }
          }
          texture.colorSpace = SRGBColorSpace
          texture.wrapS = RepeatWrapping
          texture.anisotropy = mobile ? 2 : 4
          loaded = material.map = texture
          material.needsUpdate = true
          invalidate()
        }, undefined, () => {
          // Jika unduhan gagal, tur tetap berjalan memakai geometri GLB.
        })
      }
      if (!url || !loaded) return null
      room.position.copy(camera.position)
      return room
    },
    dispose() {
      disposed = true
      clear()
      front.geometry.dispose()
      frontMaterial.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}

/** Saat kamera bergerak, hanya lingkungan jauh yang mengikuti arah kamera.
 * Denah tetap bersih. Seluruh perabot dan bangunan dirender oleh WebGL. */
export function createHorizon(scene: Scene, url: string, invalidate: () => void) {
  const sky = createPanorama(invalidate, 96)
  let shell: Scene | null = null
  return {
    update(eye: PerspectiveCamera, active: boolean) {
      if (active) {
        const layer = sky.at(url, eye)
        if (layer && !shell) {
          shell = layer
          scene.add(shell)
        }
      }
      if (shell) shell.visible = active
    },
    dispose() {
      shell?.removeFromParent()
      sky.dispose()
    },
  }
}
