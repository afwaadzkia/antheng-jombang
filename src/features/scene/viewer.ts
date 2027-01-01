import type { Crowd } from './crowd.ts'
import { createCrowd } from './actors.ts'
import { deviceProfile, yieldToInput } from './profile.ts'
import { download } from './model-data.ts'
import { createBag, materialsOf, meshesOf } from './resources.ts'
import { createViewport } from './resolution.ts'
import type { prepareDetail } from './detail.ts'
import { createHorizon, createPanorama } from './panorama.ts'
import { illuminateRoom } from './indoor.ts'
import {
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  type Object3D,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { type Box, type Vec3, clamp01, coverBox, descent, modelBox, poseAt, ramp, stopIds, stopPoses } from '../tour/path.ts'
import { type CameraPose, dragAngles, verticalFov } from '../tour/look.ts'
import { buildLines, PROPS } from './lines.ts'
import type { CatalogCamera, SceneManifest } from './manifest.ts'

/** Lapisan khusus bidang pilih. Kamera hanya melihat lapisan 0. */
const HIT_LAYER = 2
const ROOF_LIFT = 6
const MOVE_MS = 280
const INTRO_MS = 4200
const DRAG_PX = 6
const REPEAT_MS = 350
const PAPER = new Color('#dfdbd3')
const CONCRETE = new Color('#dfdbd3')
const SKY = new Color('#c2ccd7')
const HIGHLIGHT = new Color('#fad266')
/** Bahan turunan web lebih gelap dari render. Pengali ini dihitung dari piksel yang sama pada poster. GLB tidak diubah. */
const TUNING: Record<string, [number, number, number]> = { concrete: [3.2, 3.5, 3.8], wood: [1.5, 1.5, 1.9] }
/** Lensa sangat panjang dari jauh, hampir sama dengan proyeksi ortografis maket. */
const FAR_FOV = 3
const DOOR_DISTANCE = 9

export type SceneFailure = 'webgl' | 'download' | 'model'

export class SceneError extends Error {
  readonly reason: SceneFailure
  constructor(reason: SceneFailure, cause?: unknown) {
    super(`Tampilan 3D: ${reason}`, { cause })
    this.name = 'SceneError'
    this.reason = reason
  }
}

export interface ViewerReady {
  /** Area yang simpulnya tidak lengkap. Tetap bisa dipilih lewat daftar. */
  disabledAreas: string[]
  hasRoof: boolean
}

export type PinPlacer = (world: readonly [number, number, number]) => { left: number; top: number } | null

export interface ViewerOptions {
  host: HTMLElement
  centered?: boolean
  /** Saat kanvas meliputi seluruh beranda, bingkai awal tetap sejajar dengan kolom denah. */
  anchor?: HTMLElement
  detail?: typeof prepareDetail
  horizonUrl?: string
  panoramas?: Readonly<Record<number, string>>
  stills?: readonly string[]
  manifest: SceneManifest
  camera: CatalogCamera
  reducedMotion: () => boolean
  onPick: (areaId: string) => void
  pickZone?: (origin: Vec3, direction: Vec3) => string | null
  /** Dipanggil setelah tiap gambar. Hasil penempatan dalam piksel terhadap kanvas. */
  onFrame: (place: PinPlacer) => void
  onIntroEnd: () => void
  onLost: () => void
}

export interface Viewer {
  setCrowd(states: Crowd): void
  ready: Promise<ViewerReady>
  select(areaId: string | null): void
  setRoofOpen(open: boolean): void
  reset(): void
  turn(degrees: number): void
  zoom(factor: number): void
  /** 0 maket, 1 pintu, dan seterusnya mengikuti perhentian tur. */
  setProgress(progress: number, focus: number, customPose?: CameraPose): void
  /** Tunda gambar ulang tekstur ketika maket tidak tampak atau menjadi latar album. */
  holdDetails(hold: boolean): void
  /** Memeriksa titik layar tanpa memilih. */
  areaAt(clientX: number, clientY: number): string | null
  dispose(): void
}

interface AreaNodes {
  areaId: string
  hits: Mesh[]
  tinted: { material: MeshStandardMaterial; emissive: Color; intensity: number }[]
  glow: Mesh[]
}

const facing = (yaw: number, pitch: number, out = new Vector3()): Vector3 => {
  const [y, p] = [MathUtils.degToRad(yaw), MathUtils.degToRad(pitch)]
  return out.set(Math.cos(y) * Math.cos(p), Math.sin(p), Math.sin(y) * Math.cos(p))
}
const angles = (direction: Vector3) => ({
  yaw: MathUtils.radToDeg(Math.atan2(direction.z, direction.x)),
  pitch: MathUtils.radToDeg(Math.asin(MathUtils.clamp(direction.y / direction.length(), -1, 1))),
})
const mixLog = (a: number, b: number, t: number): number => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * t)

export function createViewer(options: ViewerOptions): Viewer {
  const { host, manifest, camera: preset, onPick } = options
  const abort = new AbortController()
  const bag = createBag()
  let disposed = false
  let frame = 0
  let holding = false
  let pendingDetails = false
  let resume = 0
  let motion: { from: number; length: number; step: (t: number) => void; end: () => void } | null = null

  const profile = deviceProfile()
  const mobile = profile !== 'desktop'
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ antialias: profile !== 'compact', alpha: options.centered, powerPreference: 'high-performance' })
  } catch (cause) {
    const failure = Promise.reject(new SceneError('webgl', cause))
    const nothing = () => {}
    return {
      ready: failure,
      setCrowd: nothing,
      select: nothing,
      setRoofOpen: nothing,
      reset: nothing,
      turn: nothing,
      zoom: nothing,
      setProgress: nothing,
      holdDetails: nothing,
      areaAt: () => null,
      dispose: nothing,
    }
  }

  const canvas = renderer.domElement
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', options.centered ? 'Ilustrasi 3D Antheng Jombang' : 'Diorama 3D warung, ilustrasi. Pilih area lewat penanda atau daftar.')
  const small = matchMedia('(max-width: 639px), (pointer: coarse)').matches
  const resizeBuffer = createViewport(renderer, profile)
  if (!options.detail) renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2))
  renderer.toneMapping = NeutralToneMapping
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  // Adegan diam. Bayangan cukup digambar ulang saat atap berubah.
  renderer.shadowMap.autoUpdate = false
  host.append(canvas)

  const scene = new Scene()
  const visitors = createCrowd(scene, profile, requestDetails, abort.signal, host)
  const horizon = options.horizonUrl ? createHorizon(scene, options.horizonUrl, requestDetails) : null
  const panoramaView = options.panoramas && createPanorama(invalidate)
  const backdrop = CONCRETE.clone()
  scene.add(new HemisphereLight('#f3f5f9', '#d5cfc6', 2.15))
  const sun = new DirectionalLight('#fff4e6', 2.3)
  sun.castShadow = true
  scene.add(sun, sun.target)

  // Lapisan sketsa hanya hidup selama pembuka denah.
  const sketch = new Scene()
  const clay = bag.add(new MeshBasicMaterial({ color: '#ebe8e1' }))
  const ink = bag.add(new LineBasicMaterial({ color: '#33473f', transparent: true, opacity: 0 }))
  const sweep = new Plane(new Vector3(1, 0, 0), 0)
  const rest = new Plane(new Vector3(-1, 0, 0), 0)
  let intro: { colour: number; height: number } | null = null
  /** Pohon dan kendaraan. Tidak punya garis denah, jadi menunggu warnanya. */
  let props: Object3D[] = []

  const model = new OrthographicCamera()
  model.near = 0.1
  model.far = 320
  model.up.set(...preset.up)
  const walk = new PerspectiveCamera()
  walk.rotation.order = 'YXZ'
  const home = { position: new Vector3(...preset.position), target: new Vector3(...preset.target) }

  const controls = new OrbitControls(model, canvas)
  controls.enableDamping = false
  controls.minZoom = 0.8
  controls.maxZoom = 5
  controls.minPolarAngle = MathUtils.degToRad(5)
  // Paling rendah 15 derajat di atas lantai, jadi kamera tidak pernah masuk ke bawah tapak.
  controls.maxPolarAngle = MathUtils.degToRad(75)
  // Gulir halaman tetap jalan saat jari menyapu tegak di atas kanvas.
  canvas.style.touchAction = 'pan-y'

  const bounds = new Box3()
  const areas: AreaNodes[] = []
  let root: Object3D | null = null
  let ground: Mesh | null = null
  let roof: Object3D | null = null
  const roofHome = new Vector3()
  let roofOpen = true
  let selected: string | null = null
  let loaded = false
  let progress = 0
  let routePose: CameraPose | undefined
  let focus = 0.5
  let size = { width: 0, height: 0 }
  let frameBox: Box = { left: 0, top: 0, width: 1, height: 1 }

  const inWalk = () => descent(progress) > 0
  // Geser mendatar mengubah arah pandang tanpa mengambil alih guliran vertikal.
  let glance: { angle: number; at: number } | null = null
  let drag: { id: number; x: number; y: number; angle: number } | null = null
  const glanceAngle = () => glance
    ? glance.angle * (1 - MathUtils.smoothstep(Math.abs(progress - glance.at), 0, .42))
    : 0

  /** Kamera turun dari maket ke pintu. Di layar tegak, perlihatkan juga sisi ruangan. */
  const heading = new Vector3()
  const axis = new Vector3(0, 1, 0)
  const pivot = new Vector3()
  function placeWalker() {
    const { width, height } = size
    const e = descent(progress)
    const cover = coverBox(width, height, focus)
    const widen = 1 + .55 * ramp(1 - width / height, 0, .5)
    const lensFor = (fov: number) => 2 * Math.atan(Math.tan(MathUtils.degToRad(fov) / 2) * height / cover.height * widen)
    const shift = { x: (cover.left + cover.width / 2 - width / 2) / widen, y: 0 }
    if (progress >= 1) {
      const pose = routePose ?? poseAt(progress)
      walk.position.set(...pose.position)
      // Hilangkan pemotongan sisi foto saat beralih ke kamera 360° di posisi yang sama.
      const panorama = routePose?.panorama ?? 0
      const id = stopIds[progress - 1]
      const angle = visitors.activeAt(id) ? panorama : 0
      const yaw = id === 'indoor' ? -32 : id === 'selasar' ? 27 : id === 'kasir' ? -5 :
        id === 'teras-belakang' ? -27 : id === 'halaman' || id === 'teras' ? -20 : 0
      const pitch = id === 'indoor' ? -14 : id === 'selasar' ? -7 : id === 'kasir' ? -5 : 0
      facing(pose.yaw + angle*yaw, pose.pitch + angle*pitch, heading)
      shift.x *= 1 - panorama
      walk.fov = MathUtils.lerp(MathUtils.radToDeg(lensFor(pose.fov)), verticalFov(width, height), panorama)
      walk.near = 0.05
      walk.far = 220
    } else {
      const door = stopPoses.pintu
      const start = angles(pivot.copy(controls.target).sub(model.position))
      // Berputar lewat sisi terdekat ke arah pintu.
      const end = start.yaw + MathUtils.euclideanModulo(door.yaw - start.yaw + 180, 360) - 180
      facing(MathUtils.lerp(start.yaw, end, e), MathUtils.lerp(start.pitch, door.pitch, e), heading)
      const lens = mixLog(MathUtils.degToRad(FAR_FOV), lensFor(door.fov), e)
      const viewStart = (model.top - model.bottom) / model.zoom
      const viewEnd = 2 * DOOR_DISTANCE * Math.tan(lensFor(door.fov) / 2)
      const distance = mixLog(viewStart, viewEnd, e) / (2 * Math.tan(lens / 2))
      const goal = new Vector3(...door.position).addScaledVector(facing(door.yaw, door.pitch), DOOR_DISTANCE)
      walk.position.copy(controls.target).lerp(goal, e).addScaledVector(heading, -distance)
      walk.fov = MathUtils.radToDeg(lens)
      walk.near = Math.max(0.05, distance - 90)
      walk.far = distance + 220
      const offset = { x: frameBox.left + frameBox.width / 2 - width / 2, y: frameBox.top + frameBox.height / 2 - height / 2 }
      shift.x = MathUtils.lerp(offset.x, shift.x, e)
      shift.y = MathUtils.lerp(offset.y, 0, e)
    }
    if (glance) heading.applyAxisAngle(axis, -MathUtils.degToRad(glanceAngle()))
    walk.lookAt(pivot.copy(walk.position).add(heading))
    walk.aspect = width / height
    walk.setViewOffset(width, height, -shift.x, -shift.y, width, height)
    walk.updateProjectionMatrix()
    walk.updateMatrixWorld()
  }

  function placeRoof() {
    if (!roof || motion) return
    const e = descent(progress)
    if (!inWalk()) {
      if (roof.visible === roofOpen) renderer.shadowMap.needsUpdate = true
      roof.visible = !roofOpen
      roof.position.copy(roofHome)
      return
    }
    // Atap turun kembali sebelum kamera sejajar mata.
    const drop = ramp(e, 0.25, 0.7)
    const visible = !roofOpen || drop > 0
    const height = roofHome.y + (roofOpen ? (1 - drop) * 16 : 0)
    // Saat atap bergerak, hitung ulang bayangan ponsel hanya di ujung transisi.
    if (visible !== roof.visible || (height !== roof.position.y && (!mobile || height === roofHome.y))) {
      renderer.shadowMap.needsUpdate = true
    }
    roof.visible = visible
    roof.position.y = height
  }

  const point3 = new Vector3()
  function draw(now: number) {
    frame = 0
    if (disposed) return
    if (motion) {
      const t = Math.min(1, (now - motion.from) / motion.length)
      motion.step(t)
      if (t < 1) invalidate()
      else {
        const { end } = motion
        motion = null
        end()
      }
    }
    if (!loaded || document.hidden || !size.width) return
    pendingDetails = false
    placeRoof()
    const camera = inWalk() ? walk : model
    if (inWalk()) placeWalker()
    horizon?.update(walk, progress >= .78)
    backdrop.copy(CONCRETE).lerp(SKY, ramp(descent(progress), 0.35, 0.8))
    if (intro) backdrop.copy(PAPER).lerp(CONCRETE, intro.colour)
    renderer.setClearColor(backdrop, options.centered ? ramp(descent(progress), 0, 0.22) : 1)
    renderer.clear()
    if (intro && root && ground) {
      renderer.clippingPlanes = [sweep]
      renderer.render(scene, camera)
      renderer.clippingPlanes = [rest]
      ground.visible = false
      for (const prop of props) prop.visible = false
      scene.overrideMaterial = clay
      renderer.render(scene, camera)
      renderer.render(sketch, camera)
      scene.overrideMaterial = null
      ground.visible = true
      for (const prop of props) prop.visible = true
      renderer.clippingPlanes = []
    } else {
      // Panorama foto yang kosong akan menutupi pengunjung. Pertahankan ruang 3D saat ada aktivitas.
      const image = routePose?.panorama !== undefined && !visitors.activeAt(stopIds[progress - 1])
        ? options.panoramas?.[progress] : undefined
      const front = image && options.stills?.[progress - 1]
      const surround = panoramaView?.at(image, walk, front ? { url: front, pose: poseAt(progress) } : undefined)
      visitors.tick(now, inWalk() && !holding && !surround && !options.reducedMotion() ? walk : null)
      renderer.render(surround ?? scene, camera)
    }
    if (options.pickZone && inWalk()) return
    options.onFrame((world) => {
      point3.set(...world).project(camera)
      if (Math.abs(point3.x) > 1 || Math.abs(point3.y) > 1 || point3.z > 1) return null
      return { left: ((point3.x + 1) / 2) * size.width, top: ((1 - point3.y) / 2) * size.height }
    })
  }
  function invalidate() {
    if (!frame && !disposed) frame = requestAnimationFrame(draw)
  }

  // Beberapa tekstur bisa selesai bersamaan. Pertahankan bingkai terakhir
  // selama transisi, lalu cukup satu kali gambar saat pengunjung kembali.
  function requestDetails() {
    if (holding || resume) pendingDetails = true
    else invalidate()
  }

  const easeOut = (t: number) => 1 - (1 - t) ** 3
  function animate(step: (t: number) => void, end: () => void = () => {}, length = MOVE_MS, ease = easeOut) {
    finishMotion()
    if (options.reducedMotion()) {
      step(1)
      end()
      invalidate()
      return
    }
    motion = { from: performance.now(), length, step: (t) => step(ease(t)), end }
    invalidate()
  }
  function finishMotion() {
    if (!motion) return
    const { step, end } = motion
    motion = null
    step(1)
    end()
  }

  function fit() {
    const bounds = host.getBoundingClientRect()
    const { width, height } = bounds
    if (!width || !height) return
    size = { width, height }
    if (options.detail) resizeBuffer(width, height)
    else renderer.setSize(width, height, false)
    // Kanvas memenuhi layar, tetapi maket menempati kotak yang sama dengan posternya.
    const anchor = options.anchor?.getBoundingClientRect() ?? bounds
    const w = Math.min(anchor.width, anchor.height * preset.width / preset.height)
    const h = w * preset.height / preset.width
    frameBox = options.centered
      ? {
          width: w, height: h,
          left: anchor.left - bounds.left + (anchor.width - w) / 2,
          top: anchor.top - bounds.top + (anchor.height - h) / 2,
        }
      : modelBox(width, height, true)
    const unit = preset.width / frameBox.width
    const [cx, cy] = [frameBox.left + frameBox.width / 2, frameBox.top + frameBox.height / 2]
    model.left = -cx * unit
    model.right = (width - cx) * unit
    model.top = cy * unit
    model.bottom = -(height - cy) * unit
    model.updateProjectionMatrix()
    invalidate()
  }

  function goHome() {
    model.position.copy(home.position)
    controls.target.copy(home.target)
    model.zoom = 1
    model.updateProjectionMatrix()
    controls.update()
  }

  const drift = new Vector3()
  function onCameraChange() {
    if (loaded) {
      // Titik pandang dijaga di dalam tapak supaya diorama tidak hilang dari bingkai.
      drift.copy(controls.target)
      bounds.clampPoint(controls.target, controls.target)
      drift.sub(controls.target)
      model.position.sub(drift)
    }
    invalidate()
  }

  const ray = new Raycaster()
  const point = new Vector2()
  function areaAt(clientX: number, clientY: number): string | null {
    const rect = canvas.getBoundingClientRect()
    if (!loaded || inWalk() || intro || !rect.width || !rect.height) return null
    point.set((2 * (clientX - rect.left)) / rect.width - 1, 1 - (2 * (clientY - rect.top)) / rect.height)
    if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return null
    model.updateMatrixWorld()
    ray.setFromCamera(point, model)
    if (options.pickZone) {
      ray.layers.set(0)
      if (roof?.visible && ray.intersectObject(roof, true).length) return null
      return options.pickZone(ray.ray.origin.toArray(), ray.ray.direction.toArray())
    }
    ray.layers.set(HIT_LAYER)
    const hit = ray.intersectObjects(areas.flatMap((a) => a.hits), false)[0]
    if (!hit) return null
    if (roof?.visible) {
      ray.layers.set(0)
      const cover = ray.intersectObject(roof, true)[0]
      if (cover && cover.distance < hit.distance) return null
    }
    return areas.find((a) => a.hits.includes(hit.object as Mesh))?.areaId ?? null
  }

  // Satu ketukan bersih menghasilkan satu pilihan. Seret, cubit, batal dan ketuk ganda diabaikan.
  const pointers = new Set<number>()
  let press: { id: number; x: number; y: number } | null = null
  let pickedAt = -Infinity
  const events = new AbortController()
  const on = <K extends keyof HTMLElementEventMap>(type: K, handler: (event: HTMLElementEventMap[K]) => void) =>
    canvas.addEventListener(type, handler, { signal: events.signal })
  on('pointerdown', (e) => {
    pointers.add(e.pointerId)
    press = pointers.size === 1 && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null
    drag = press && progress >= .9 && !routePose && options.centered
      ? { ...press, angle: glanceAngle() } : null
    if (drag) canvas.setPointerCapture(e.pointerId)
    finishMotion()
  })
  on('pointermove', (e) => {
    if (drag?.id === e.pointerId) {
      const dx = e.clientX - drag.x
      if (press && Math.abs(e.clientY - drag.y) > Math.max(DRAG_PX, Math.abs(dx))) drag = null
      else if (!press || Math.abs(dx) > DRAG_PX) {
        const yaw = dragAngles(dx, 0, size.width, size.height).yaw
        glance = { at: progress, angle: MathUtils.clamp(drag.angle + yaw, -110, 110) }
        invalidate()
      }
    }
    if (options.pickZone && !inWalk() && e.pointerType === 'mouse') {
      canvas.style.cursor = e.buttons ? 'grabbing' : areaAt(e.clientX, e.clientY) ? 'pointer' : ''
    }
    if (press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_PX) press = null
  })
  const cancelPointer = (e: PointerEvent) => {
    pointers.delete(e.pointerId)
    if (drag?.id === e.pointerId) drag = null
    press = null
  }
  on('pointercancel', cancelPointer)
  on('lostpointercapture', cancelPointer)
  on('pointerup', (e) => {
    pointers.delete(e.pointerId)
    if (drag?.id === e.pointerId) drag = null
    const clean = press?.id === e.pointerId
    press = null
    if (!clean || e.timeStamp - pickedAt < REPEAT_MS) return
    const areaId = areaAt(e.clientX, e.clientY)
    if (!areaId) return
    pickedAt = e.timeStamp
    onPick(areaId)
  })
  // Roda tetikus menggulir halaman. Perbesaran memakai Ctrl atau tombol.
  const passWheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation()
  }
  host.addEventListener('wheel', passWheel, { capture: true, signal: events.signal })
  const lost = (e: Event) => {
    e.preventDefault()
    if (!disposed) options.onLost()
  }
  canvas.addEventListener('webglcontextlost', lost, { signal: events.signal })
  document.addEventListener('visibilitychange', invalidate, { signal: events.signal })
  controls.addEventListener('change', onCameraChange)
  const resize = new ResizeObserver(fit)
  resize.observe(host)
  window.addEventListener('resize', fit, { passive: true, signal: events.signal })
  if (options.anchor) resize.observe(options.anchor)

  function paintSelection() {
    for (const area of areas) {
      const active = area.areaId === selected && !inWalk()
      for (const glow of area.glow) glow.visible = active
      for (const { material, emissive, intensity } of area.tinted) {
        material.emissive.copy(emissive)
        material.emissiveIntensity = intensity
        if (active && emissive.getHex() === 0) {
          material.emissive.copy(HIGHLIGHT)
          material.emissiveIntensity = 0.16
        }
      }
    }
    invalidate()
  }

  function applyRoof(open: boolean) {
    if (!roof) return
    const target = roof
    const from = target.visible ? target.position.y : roofHome.y + ROOF_LIFT
    const goal = roofHome.y + (open ? ROOF_LIFT : 0)
    animate(
      (t) => {
        target.visible = true
        target.position.y = from + (goal - from) * t
      },
      () => {
        target.visible = !open
        target.position.copy(roofHome)
        renderer.shadowMap.needsUpdate = true
      },
    )
  }

  /** Denah rata, dinding naik, lalu warna menyapu dari sisi pintu. */
  function playIntro(content: Object3D) {
    if (mobile || options.reducedMotion() || inWalk()) {
      options.onIntroEnd()
      return
    }
    props = []
    content.traverse((o) => {
      if (PROPS.test(o.name)) props.push(o)
    })
    const lines = new LineSegments(bag.add(buildLines(content)), ink)
    lines.frustumCulled = false
    sketch.add(lines)
    const across = new Vector3(0.75, 0, 0.66).normalize()
    const corners = [bounds.min.x, bounds.max.x].flatMap((x) => [bounds.min.z, bounds.max.z].map((z) => across.dot(point3.set(x, 0, z))))
    const [low, high] = [Math.min(...corners) - 1, Math.max(...corners) + 1]
    const end = angles(new Vector3().copy(home.target).sub(home.position))
    const reach = home.position.distanceTo(home.target)
    intro = { colour: 0, height: 0 }
    animate(
      (t) => {
        const rise = MathUtils.smootherstep(t, 0.22, 0.62)
        const colour = MathUtils.smootherstep(t, 0.5, 1)
        intro = { colour, height: rise }
        ink.opacity = 0.75 * ramp(t, 0, 0.12)
        const flat = Math.max(0.004, rise)
        content.scale.y = flat
        lines.scale.y = flat
        facing(MathUtils.lerp(90, end.yaw, rise), MathUtils.lerp(-89.6, end.pitch, rise), heading)
        model.position.copy(home.target).addScaledVector(heading, -reach)
        model.lookAt(home.target)
        const edge = high - (high - low) * colour
        sweep.normal.copy(across)
        sweep.constant = -edge
        rest.normal.copy(across).negate()
        rest.constant = edge
      },
      () => {
        intro = null
        content.scale.y = 1
        sketch.remove(lines)
        controls.enabled = !inWalk()
        goHome()
        renderer.shadowMap.needsUpdate = true
        paintSelection()
        options.onIntroEnd()
      },
      options.centered ? 1600 : INTRO_MS,
      (t) => t,
    )
    controls.enabled = false
  }

  async function load(): Promise<ViewerReady> {
    let buffer: ArrayBuffer
    try {
      buffer = await download(abort.signal)
    } catch (cause) {
      throw new SceneError('download', cause)
    }
    if (mobile) await yieldToInput(abort.signal)
    let gltf
    try {
      gltf = await new GLTFLoader().parseAsync(buffer, '')
    } catch (cause) {
      throw new SceneError('model', cause)
    }
    bag.addTree(gltf.scene)
    // Model yang selesai setelah penampil ditutup langsung dilepas.
    if (disposed) {
      bag.release()
      throw new DOMException('Penampil sudah ditutup', 'AbortError')
    }

    if (mobile) await yieldToInput(abort.signal)
    const counts = new Map<string, number>()
    for (const { name } of (gltf.parser.json.nodes ?? []) as { name?: string }[])
      if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
    const once = (name: string): Object3D | null => (counts.get(name) === 1 ? (gltf.scene.getObjectByName(name) ?? null) : null)

    const tuned = new Set<Material>()
    for (const material of meshesOf(gltf.scene).flatMap(materialsOf)) {
      const factor = TUNING[material.name]
      if (!factor || tuned.has(material) || !(material instanceof MeshStandardMaterial)) continue
      tuned.add(material)
      material.color.multiply(new Color(...factor))
    }

    const batch = options.detail?.(gltf.scene, renderer, bag, abort.signal)
    if (disposed) {
      bag.release()
      throw new DOMException('Penampil sudah ditutup', 'AbortError')
    }

    const disabledAreas: string[] = []
    for (const mesh of meshesOf(gltf.scene)) {
      mesh.castShadow = !materialsOf(mesh).some((m) => m.transparent)
      mesh.receiveShadow = true
    }
    gltf.scene.updateMatrixWorld(true)

    for (const { areaId, groupNode, hitNode } of manifest.areas) {
      const group = once(groupNode)
      const hit = once(hitNode)
      hit?.traverse((o) => o.layers.set(HIT_LAYER))
      if (!group || !hit) {
        disabledAreas.push(areaId)
        continue
      }
      const copies = new Map<Material, Material>()
      const tinted: AreaNodes['tinted'] = []
      const own = (material: Material): Material => {
        const known = copies.get(material)
        if (known) return known
        const copy = bag.add(material.clone())
        copy.onBeforeCompile = material.onBeforeCompile
        copies.set(material, copy)
        if (copy instanceof MeshStandardMaterial)
          tinted.push({ material: copy, emissive: copy.emissive.clone(), intensity: copy.emissiveIntensity })
        return copy
      }
      for (const mesh of meshesOf(group)) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material)

      const hits = meshesOf(hit)
      const paint = bag.add(new MeshBasicMaterial({ color: HIGHLIGHT, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }))
      const glow = hits.map((mesh) => {
        mesh.castShadow = false
        mesh.receiveShadow = false
        const plate = new Mesh(mesh.geometry, paint)
        plate.matrixAutoUpdate = false
        plate.matrix.copy(mesh.matrixWorld)
        plate.matrix.elements[13] = (plate.matrix.elements[13] ?? 0) + 0.03
        plate.matrixWorldNeedsUpdate = true
        plate.visible = false
        scene.add(plate)
        return plate
      })
      areas.push({ areaId, hits, tinted, glow })
    }

    roof = once(manifest.roofNode)
    if (roof) {
      roofHome.copy(roof.position)
      roof.visible = false
    }

    root = gltf.scene
    illuminateRoom(root)
    scene.add(root)
    bounds.setFromObject(root)
    const center = bounds.getCenter(new Vector3())
    const radius = bounds.getSize(new Vector3()).length() / 2
    sun.target.position.copy(center)
    sun.position.copy(center).add(new Vector3(0.62, 1.15, 0.72).normalize().multiplyScalar(radius * 1.4))
    Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 1, far: radius * 3 })
    sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize, profile === 'compact' ? 1024 : small ? 2048 : 4096))
    sun.shadow.normalBias = 0.06
    sun.shadow.radius = 2

    ground = new Mesh(bag.add(new PlaneGeometry(radius * 8, radius * 8)), bag.add(new ShadowMaterial({ opacity: 0.2 })))
    ground.rotation.x = -Math.PI / 2
    ground.position.set(center.x, bounds.min.y - 0.02, center.z)
    ground.receiveShadow = true
    scene.add(ground)

    if (mobile) {
      await yieldToInput(abort.signal)
      batch?.(requestDetails)
      await yieldToInput(abort.signal)
      // Selama GPU menyiapkan pencahayaan, poster dan navigasi tetap tersedia.
      await renderer.compileAsync(scene, model)
      await yieldToInput(abort.signal)
    }
    loaded = true
    renderer.shadowMap.needsUpdate = true
    goHome()
    fit()
    playIntro(root)
    if (!mobile) batch?.(requestDetails)
    visitors.attach(root)
    paintSelection()
    // Lepas poster setelah kesempatan menggambar bingkai interaktif pertama.
    if (mobile) {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      abort.signal.throwIfAborted()
    }
    return { disabledAreas, hasRoof: roof !== null }
  }

  goHome()
  fit()
  const ready = load()

  return {
    ready,
    setCrowd: visitors.update,
    areaAt,
    holdDetails(hold) {
      if (holding === hold || disposed) return
      holding = hold
      window.clearTimeout(resume)
      resume = 0
      if (!hold) {
        resume = window.setTimeout(() => {
          resume = 0
          if (pendingDetails) invalidate()
        }, 180)
      }
    },
    select(areaId) {
      if (areaId === selected) return
      selected = areaId
      paintSelection()
    },
    setRoofOpen(open) {
      if (open === roofOpen) return
      roofOpen = open
      applyRoof(open)
    },
    reset() {
      finishMotion()
      if (!roofOpen && roof) {
        roofOpen = true
        roof.visible = false
        renderer.shadowMap.needsUpdate = true
      }
      goHome()
      invalidate()
    },
    turn(degrees) {
      finishMotion()
      const start = model.position.clone().sub(controls.target)
      animate((t) => {
        model.position.copy(start).applyAxisAngle(axis, MathUtils.degToRad(degrees) * t).add(controls.target)
        controls.update()
      })
    },
    zoom(factor) {
      finishMotion()
      const start = model.zoom
      const goal = MathUtils.clamp(start * factor, controls.minZoom, controls.maxZoom)
      animate((t) => {
        model.zoom = start + (goal - start) * t
        model.updateProjectionMatrix()
        controls.update()
      })
    },
    setProgress(next, nextFocus, customPose) {
      const was = inWalk()
      if (next === progress && nextFocus === focus && routePose === customPose) return
      routePose = customPose
      progress = Math.max(0, next)
      if (customPose || progress < .9) drag = null
      if (customPose || (glance && Math.abs(progress - glance.at) >= .42)) glance = null
      focus = clamp01(nextFocus)
      if (inWalk() && motion) finishMotion()
      if (was !== inWalk()) {
        canvas.style.cursor = ''
        controls.enabled = !inWalk()
        paintSelection()
      }
      invalidate()
    },
    dispose() {
      if (disposed) return
      disposed = true
      window.clearTimeout(resume)
      abort.abort()
      cancelAnimationFrame(frame)
      motion = null
      resize.disconnect()
      events.abort()
      controls.removeEventListener('change', onCameraChange)
      visitors.dispose()
      horizon?.dispose()
      panoramaView?.dispose()
      controls.dispose()
      sun.dispose()
      bag.release()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
