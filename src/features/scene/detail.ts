import { deviceProfile } from './profile.ts'
import {
  Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, RepeatWrapping, Vector3,
  SRGBColorSpace, TextureLoader, Texture, DataTexture, type Object3D, type WebGLRenderer,
} from 'three'
import { materialsOf, meshesOf } from './resources.ts'
import { loadCanopy, supportsCanopy } from './canopy.ts'
import contactUrl from '../../assets/site/ringan/Lantai2048.webp'
import timber from '../../assets/site/ringan/kayu-Diffuse.webp'
import grain from '../../assets/site/ringan/kayu-nor_gl.webp'
import varnish from '../../assets/site/ringan/kayu-Rough.webp'
import concrete from '../../assets/site/ringan/semen-Diffuse.webp'
import pores from '../../assets/site/ringan/semen-nor_gl.webp'
import polish from '../../assets/site/ringan/semen-Rough.webp'
import gravel from '../../assets/site/ringan/kerikil-Diffuse.webp'
import stones from '../../assets/site/hd/kerikil-nor_gl.webp'
import dust from '../../assets/site/ringan/kerikil-Rough.webp'
import cvo from '../../assets/site/ringan/cvo-0.webp'
import cvoMetalRough from '../../assets/site/ringan/cvo-1.webp'
import cvoNormal from '../../assets/site/ringan/cvo-2.webp'

type Bag = { add<T extends { dispose(): void }>(resource: T): T }
type Finish = {
  maps: readonly [string, string, string]
  tint: [number, number, number]
  relief: number
  roughness: number
}
const wood = [timber, grain, varnish] as const
const surfaces: Record<string, Finish> = {
  wood: { maps: wood, tint: [1.5, 1.52, 1.72], relief: .48, roughness: .82 },
  Sela_Veneer: { maps: wood, tint: [1.48, .95, .82], relief: .42, roughness: .74 },
  Sela_Plywood: { maps: wood, tint: [1.62, 1.58, 1.55], relief: .42, roughness: .78 },
  concrete: { maps: [concrete, pores, polish], tint: [3.76, 7.25, 14.0], relief: .33, roughness: .82 },
  pebble: { maps: [gravel, stones, dust], tint: [.78, .82, .92], relief: .88, roughness: 1.32 },
  HD_CVO: { maps: [cvo, cvoNormal, cvoMetalRough], tint: [1.4, 1.4, 1.4], relief: .85, roughness: 1 },
}

/** Masing-masing tekstur sekali per konteks. Bila peta tambahan tidak tersedia,
 * material bawaan tetap bisa digunakan. Tekstur glTF memakai koordinat UV atas. */
export function prepareDetail(
  root: Object3D, renderer: WebGLRenderer, bag: Bag, signal: AbortSignal,
) {
  // Pisahkan lantai sebelum material per area disalin. UV harus diukur saat
  // model masih tegak, sebelum animasi pembuka mengubah tinggi dinding.
  prepareFloors(root, bag)
  return (refresh: () => void) => {
    batchFurniture(root, bag)
    attachMaps(root, renderer, bag, signal, refresh)
  }
}

// Denah tetap interaktif ketika jaringan lambat atau satu peta gagal.
// Material target sudah mencakup salinan untuk setiap kelompok pilihan.
function attachMaps(
  root: Object3D, renderer: WebGLRenderer, bag: Bag, signal: AbortSignal, refresh: () => void,
) {
  const loader = new TextureLoader()
  const mobile = deviceProfile() !== 'desktop'
  const anisotropy = Math.max(1, Math.min(mobile ? 2 : 8, renderer.capabilities.getMaxAnisotropy()))
  const pending = new Map<string, Promise<Texture | null>>()
  // Unduh secara paralel. Di HP, buka hanya satu WebP ukuran penuh pada
  // satu waktu, lalu lepaskan salinan di RAM setelah tekstur masuk ke GPU.
  let queue: Promise<unknown> = Promise.resolve()
  const request = (url: string, color: boolean, flipY = false) => {
    const cached = pending.get(url)
    if (cached) return cached
    async function prepare(blob?: Blob) {
      signal.throwIfAborted()
      const bitmap = blob ? await createImageBitmap(blob, {
        imageOrientation: flipY ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none',
      }).catch(() => null) : null
      if (signal.aborted) { bitmap?.close(); return null }
      const texture = bitmap ? new Texture(bitmap) : await loader.loadAsync(url)
      if (signal.aborted) { texture.dispose(); return null }
      texture.flipY = flipY
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.anisotropy = anisotropy
      if (color) texture.colorSpace = SRGBColorSpace
      bag.add(texture)
      if (mobile) {
        if (bitmap) {
          texture.needsUpdate = true
          texture.onUpdate = () => bitmap.close()
        }
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
        if (signal.aborted) return null
        renderer.initTexture(texture)
      }
      return texture
    }
    async function load() {
      if (!mobile) return prepare()
      let blob: Blob | undefined
      if (typeof createImageBitmap === 'function') {
        const response = await fetch(url, { signal })
        if (!response.ok) return null
        blob = await response.blob()
      }
      const upload = queue.then(() => prepare(blob))
      queue = upload.catch(() => null)
      return upload
    }
    const result = load().catch(() => null)
    pending.set(url, result)
    return result
  }
  const contact = request(contactUrl, false)
  void loadCanopy(request, bag, signal, mobile).then(decorate => {
    if (signal.aborted) return
    decorate(root)
    renderer.shadowMap.needsUpdate = true
    refresh()
  })
  // Tekstur netral menjaga program GPU tetap sama saat gambar asli tiba.
  function pixel(r = 255, g = 255, b = 255) {
    const tex = bag.add(new DataTexture(new Uint8Array([r, g, b, 255]), 1, 1))
    tex.needsUpdate = true
    return tex
  }
  const white = mobile ? pixel() : null
  const flat = mobile ? pixel(128, 128) : null
  const ao = mobile ? pixel() : null
  if (ao) ao.channel = 1
  const materials = new Set(meshesOf(root).flatMap(materialsOf))
  for (const material of materials) {
    if (!(material instanceof MeshStandardMaterial)) continue
    if (ao && material.userData.contactShadow) material.aoMap = ao
    if (material.userData.contactShadow) void contact.then(map => {
      if (!map || signal.aborted) return
      map.channel = 1
      material.aoMap = map
      material.aoMapIntensity = 1.18
      material.needsUpdate = true
      refresh()
    })
    if (material.map) material.map.anisotropy = anisotropy
    const finish = surfaces[material.name]
    if (!finish) continue
    // Warna asli, tekstur lantai dan tajuk tetap dipakai. Hindari peta relief dan
    // kekasaran tambahan untuk permukaan kecil di HP.
    const maps = mobile && material.name !== 'HD_CVO' ? [finish.maps[0]] : finish.maps
    if (mobile) {
      material.map ??= white
      if (material.name === 'HD_CVO') {
        material.normalMap ??= flat
        material.roughnessMap ??= white
        material.metalnessMap ??= white
      }
    }
    if (material.name === 'concrete') {
      // Samakan saturasi beton halus dengan hasil grading pada salinan Blender.
      material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
          #include <map_fragment>
          float luminanceHD = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb = mix(vec3(luminanceHD), diffuseColor.rgb, 0.18);`)
      }
    }
    void Promise.all(maps.map((url, i) => request(url, i === 0))).then(([diffuse, normal, rough]) => {
      if (signal.aborted || !diffuse) return
      material.color.setRGB(...finish.tint)
      material.map = diffuse
      material.normalMap = normal ?? null
      material.normalScale.set(finish.relief, -finish.relief)
      if (rough) {
        material.roughnessMap = rough
        material.roughness = finish.roughness
        if (material.name === 'HD_CVO') {
          material.metalness = .86
          material.metalnessMap = rough
        }
      }
      material.needsUpdate = true
      refresh()
    })
  }
}

// UV kedua pada permukaan lantai mengikuti kamera ortografis Blender di
// (-6, 13, 40) dengan cakupan 40 m. Sumbu Y Blender menjadi -Z pada glTF.
function prepareFloors(root: Object3D, bag: Bag) {
  root.updateMatrixWorld(true)
  const point = new Vector3()
  const floor = /^(Halaman$|Lantai_|Teras_depan|Paving_|Jalur_turun)/
  for (const mesh of meshesOf(root)) {
    if (!floor.test(mesh.name) && !floor.test(mesh.parent?.name ?? '')) continue
    const material = mesh.material
    if (!(material instanceof MeshStandardMaterial)) continue
    const shaded = bag.add(material.clone())
    shaded.onBeforeCompile = material.onBeforeCompile
    shaded.userData.contactShadow = true
    mesh.material = shaded
    const geometry = bag.add(mesh.geometry.clone())
    const position = geometry.getAttribute('position')
    const uv = new Float32Array(position.count * 2)
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
      uv[2 * i] = (point.x + 26) / 40
      uv[2 * i + 1] = (point.z + 33) / 40
    }
    geometry.setAttribute('uv1', new Float32BufferAttribute(uv, 2))
    mesh.geometry = geometry
  }
}

/** Kelompokkan bentuk yang identik per area sesudah membuat garis denah.
 * Pindahkan geometri dalam koordinat lokal agar efek naik dan buka atap tetap sama. */
function batchFurniture(root: Object3D, bag: Bag) {
  root.updateWorldMatrix(true, true)
  const mobile = deviceProfile() !== 'desktop'
  const buckets = new Map<string, { parent: Object3D; parts: Mesh[] }>()
  for (const part of meshesOf(root)) {
    if (!part.visible || part.children.length || Array.isArray(part.material) || part.material.transparent) continue
    let parent = part.parent
    while (parent && parent !== root && !/^(AREA_[AB]|Ruang_album|ROOF_MAIN|Pohon_halaman)$/.test(parent.name)) {
      parent = parent.parent
    }
    // Di HP, gabungkan juga bagian kendaraan dan bangunan di luar kelompok
    // kursi. Biarkan titik pemasangan daun dan bidang yang bisa dipilih tetap utuh.
    if (!parent || (parent === root && !mobile) || part.layers.mask !== 1 || supportsCanopy(part)) continue
    const key = [parent.uuid, part.geometry.uuid, part.material.uuid].join('/')
    const bucket = buckets.get(key)
    if (bucket) bucket.parts.push(part)
    else buckets.set(key, { parent, parts: [part] })
  }
  const matrix = new Matrix4()
  for (const { parent, parts } of buckets.values()) {
    if (parts.length < (mobile ? 2 : 3) || parts.some(o => o.matrixWorld.determinant() <= 0)) continue
    const first = parts[0]!
    const group = bag.add(new InstancedMesh(first.geometry, first.material, parts.length))
    const inverse = parent.matrixWorld.clone().invert()
    group.name = first.name + '_instances'
    group.castShadow = first.castShadow
    group.receiveShadow = first.receiveShadow
    parts.forEach((part, i) => {
      group.setMatrixAt(i, matrix.multiplyMatrices(inverse, part.matrixWorld))
      part.removeFromParent()
    })
    group.computeBoundingSphere()
    parent.add(group)
  }
}
