import type { Crowd } from '../scene/crowd.ts'
import { createCrowd } from '../scene/actors.ts'
import { deviceProfile, yieldToInput } from '../scene/profile.ts'
import { prepareDetail } from '../scene/detail.ts'
import { createViewport } from '../scene/resolution.ts'
import { createHorizon } from '../scene/panorama.ts'
import { illuminateRoom } from '../scene/indoor.ts'
import horizonUrl from '../../assets/site/hd/Latar6144.webp'
import { download } from '../scene/model-data.ts'
import manifest from '../../../public-demo/scene.json' with { type: 'json' }
import {
  Box3, Color, DirectionalLight, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial,
  NeutralToneMapping, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene,
  Vector3, WebGLRenderer, type Object3D,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createBag, materialsOf, meshesOf } from '../scene/resources.ts'
import type { StopId } from '../tour/path.ts'
import { floorY, move, nearestStation, spreadPins, stations } from './navigation.ts'
import { createBackdrop } from './backdrop.ts'

export interface TourEngine {
  setCrowd: (states: Crowd) => void
  go: (id: StopId) => void
  viewMap: (map: boolean) => void
  stick: (side: number, forward: number) => void
  zoom: (factor: number) => void
  dispose: () => void
}
interface Events {
  ready: () => void
  error: (error: unknown) => void
  position: (id: StopId) => void
  marker: (id: StopId, left: number, top: number, visible: boolean) => void
}

const clamp = MathUtils.clamp
const keys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE'])

export function createWalk(host: HTMLElement, initial: StopId, mapFirst: boolean, events: Events): TourEngine {
  const profile = deviceProfile()
  const renderer = new WebGLRenderer({
    antialias: profile !== 'compact', stencil: profile === 'compact', powerPreference: 'high-performance',
  })
  const abort = new AbortController()
  const options = { signal: abort.signal }
  const bag = createBag()
  const canvas = renderer.domElement
  canvas.setAttribute('aria-label', 'Pemandangan 3D. Seret untuk melihat sekeliling.')
  canvas.setAttribute('role', 'img')
  const resizeBuffer = createViewport(renderer, profile)
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = PCFShadowMap
  host.append(canvas)

  const scene = new Scene()
  const visitors = createCrowd(scene, profile, redraw, abort.signal, host)
  const backdrop = profile === 'compact' ? createBackdrop(renderer, scene, visitors.group) : undefined
  const sky = new Color('#bbd5e4')
  const paper = new Color('#efe8da')
  const sun = new DirectionalLight('#fff4e6', 2.3)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize, profile === 'compact' ? 1024 : profile === 'mobile' ? 2048 : 4096))
  sun.shadow.normalBias = .032
  sun.shadow.bias = -.00029
  const ambient = new HemisphereLight('#f3f5f9', '#d5cfc6', 2.15)
  scene.add(ambient, sun, sun.target)
  const base = new Mesh(bag.add(new PlaneGeometry(180, 180)), bag.add(new MeshStandardMaterial({ color: '#e2e4e4' })))
  base.rotation.x = -Math.PI / 2
  base.position.set(-6, -.77, -13)
  base.receiveShadow = true
  scene.add(base)

  const eye = new PerspectiveCamera(66, 1, .038, 185)
  const map = new OrthographicCamera(-30, 30, 30, -30, .1, 240)
  const orbit = new OrbitControls(map, canvas)
  orbit.enablePan = false
  orbit.minPolarAngle = .08
  orbit.maxPolarAngle = 1.3
  orbit.minZoom = .68
  orbit.maxZoom = 4.5
  orbit.enabled = mapFirst
  canvas.style.touchAction = 'none'
  let width = 0, height = 0, frame = 0, last = 0
  let roof: Object3D | undefined
  let ready = false
  let overhead = mapFirst
  let current = initial
  const pose = { ...stations.find((s) => s.id === initial)!.pose }
  const marker = new Vector3()
  let stride = 0, strafe = 0, fov = 66
  const down = new Set<string>()
  const fingers = new Map<number, { x: number; y: number }>()

  const horizon = createHorizon(scene, horizonUrl, refreshScene)
  function refreshScene() {
    backdrop?.invalidate()
    redraw()
  }
  function redraw() {
    if (!frame && ready && !abort.signal.aborted && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function draw(time: number) {
    frame = 0
    const elapsed = Math.min(.05, Math.max(0, (time - last) / 1000))
    last = time
    const key = (code: string) => Number(down.has(code))
    if (!overhead) {
      const forward = stride + key('KeyW') + key('ArrowUp') - key('KeyS') - key('ArrowDown')
      const side = strafe + key('KeyD') - key('KeyA')
      const speed = elapsed * 2.65 / Math.max(1, Math.hypot(forward, side))
      pose.yaw += (key('ArrowRight') - key('ArrowLeft')) * elapsed * 95
      pose.pitch = clamp(pose.pitch + (key('KeyE') - key('KeyQ')) * elapsed * 60, -73, 73)
      if (forward || side) {
        move(pose, forward * speed, side * speed)
        const near = nearestStation(pose.x, pose.z)
        if (near !== current) {
          current = near
          events.position(near)
        }
      }
      eye.position.set(pose.x, floorY(pose.x, pose.z) + 1.55, pose.z)
      eye.rotation.set(MathUtils.degToRad(pose.pitch), MathUtils.degToRad(-pose.yaw - 90), 0, 'YXZ')
      if (down.size || stride || strafe) redraw()
    }
    horizon.update(eye, !overhead)
    const animating = visitors.tick(time, overhead ? null : eye)
    if (!animating || !backdrop?.render(eye, time)) renderer.render(scene, overhead ? map : eye)
    if (overhead) {
      const projected = stations.map(({ id, pose: p }) => {
        marker.set(p.x, floorY(p.x, p.z) + .65, p.z).project(map)
        return { id, x: (1 + marker.x) * width / 2, y: (1 - marker.y) * height / 2,
          visible: Math.abs(marker.x) < .96 && Math.abs(marker.y) < .96 }
      })
      spreadPins(projected, width, height)
      for (const p of projected) events.marker(p.id, p.x, p.y, p.visible)
    }
  }

  function fit() {
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return
    resizeBuffer(width, height)
    backdrop?.invalidate()
    eye.aspect = width / height
    eye.fov = clamp(fov + (eye.aspect < .9 ? 13 : 0), 40, 95)
    eye.updateProjectionMatrix()
    const half = Math.max(25.5, 30 / eye.aspect)
    map.top = half
    map.bottom = -half
    map.left = -half * eye.aspect
    map.right = -map.left
    map.updateProjectionMatrix()
    redraw()
  }

  function clearInput() {
    fingers.clear()
    down.clear()
    stride = strafe = 0
  }
  function viewMap(value: boolean) {
    clearInput()
    overhead = value
    orbit.enabled = value
    if (roof) roof.visible = !value
    if (value) {
      orbit.target.set(-6.25, .35, -13)
      map.position.set(17, 49, -48)
      map.zoom = 1
      map.updateProjectionMatrix()
      orbit.update()
    }
    scene.background = value ? paper : sky
    renderer.shadowMap.needsUpdate = true
    refreshScene()
  }
  function go(id: StopId) {
    clearInput()
    current = id
    Object.assign(pose, stations.find((s) => s.id === id)!.pose)
    fov = 66
    fit()
    if (overhead) viewMap(false)
    events.position(id)
    redraw()
  }
  function zoom(factor: number) {
    if (overhead) {
      map.zoom = clamp(map.zoom * factor, orbit.minZoom, orbit.maxZoom)
      map.updateProjectionMatrix()
    } else {
      fov = clamp(fov / factor, 40, 82)
      eye.fov = clamp(fov + (eye.aspect < .9 ? 13 : 0), 40, 95)
      eye.updateProjectionMatrix()
    }
    redraw()
  }

  orbit.addEventListener('change', redraw)
  window.addEventListener('resize', fit, { ...options, passive: true })
  const observer = new ResizeObserver(fit)
  observer.observe(host)
  window.addEventListener('keydown', (e) => {
    if (!ready || overhead || e.metaKey || e.ctrlKey || e.altKey || !keys.has(e.code)) return
    e.preventDefault()
    down.add(e.code)
    redraw()
  }, options)
  window.addEventListener('keyup', (e) => down.delete(e.code), options)
  window.addEventListener('blur', clearInput, options)
  document.addEventListener('visibilitychange', () => { clearInput(); redraw() }, options)
  canvas.addEventListener('pointerdown', (e) => {
    if (overhead || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }, options)
  const distance = () => {
    const [a,b] = [...fingers.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  canvas.addEventListener('pointermove', (e) => {
    const finger = fingers.get(e.pointerId)
    if (!finger || overhead) return
    const before = distance()
    if (fingers.size === 1) {
      const scale = eye.fov / Math.min(650, height)
      pose.yaw -= (e.clientX - finger.x) * scale
      pose.pitch = clamp(pose.pitch + (e.clientY - finger.y) * scale, -73, 73)
      redraw()
    }
    finger.x = e.clientX
    finger.y = e.clientY
    if (fingers.size === 2 && before > 4) zoom(distance() / before)
  }, options)
  for (const name of ['pointerup', 'lostpointercapture', 'pointercancel'] as const)
    canvas.addEventListener(name, (e) => fingers.delete(e.pointerId), options)
  canvas.addEventListener('wheel', (e) => {
    if (!overhead && !e.ctrlKey) {
      e.preventDefault()
      zoom(Math.exp(-clamp(e.deltaY, -140, 140) * .0014))
    }
  }, { ...options, passive: false })
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    events.error(new Error('Koneksi WebGL terputus'))
  }, options)

  async function load() {
    const data = await download(abort.signal)
    if (profile !== 'desktop') await yieldToInput(abort.signal)
    const { scene: model } = await new GLTFLoader().parseAsync(data, '')
    bag.addTree(model)
    if (abort.signal.aborted) {
      bag.release()
      return
    }
    if (profile !== 'desktop') await yieldToInput(abort.signal)
    // Hanya sembunyikan bidang ketuk denah. LANDMARK_CASHIER memuat seluruh konter.
    for (const { hit_node } of manifest.areas) {
      const hit = model.getObjectByName(hit_node)
      if (hit) hit.visible = false
    }
    roof = model.getObjectByName('ROOF_MAIN')
    const tuned = new Set<MeshStandardMaterial>()
    for (const mesh of meshesOf(model)) {
      mesh.receiveShadow = true
      mesh.castShadow = !materialsOf(mesh).some((m) => m.transparent)
      for (const m of materialsOf(mesh)) {
        if (!(m instanceof MeshStandardMaterial) || tuned.has(m)) continue
        tuned.add(m)
        if (m.name === 'concrete') m.color.multiply(new Color(2.9, 3.2, 3.4))
        if (m.name === 'wood') m.color.multiply(new Color(1.55, 1.5, 1.7))
        if (m.map) m.map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4)
      }
    }
    const batch = prepareDetail(model, renderer, bag, abort.signal)
    if (abort.signal.aborted) { bag.release(); return }
    const center = new Box3().setFromObject(model).getCenter(new Vector3())
    if (profile !== 'desktop') await yieldToInput(abort.signal)
    batch(refreshScene)
    sun.target.position.copy(center)
    sun.position.copy(center).add(new Vector3(22, 39, 12))
    Object.assign(sun.shadow.camera, { left: -29, right: 29, top: 29, bottom: -29, near: 2, far: 92 })
    sun.shadow.camera.updateProjectionMatrix()
    illuminateRoom(model)
    scene.add(model)
    if (profile !== 'desktop') {
      await yieldToInput(abort.signal)
      await renderer.compileAsync(scene, mapFirst ? map : eye)
      await yieldToInput(abort.signal)
    }
    ready = true
    visitors.attach(model)
    fit()
    viewMap(mapFirst)
    events.ready()
  }
  void load().catch((e: unknown) => { if (!abort.signal.aborted) events.error(e) })

  return {
    go, viewMap, zoom,
    setCrowd: visitors.update,
    stick(side, forward) { strafe = side; stride = forward; redraw() },
    dispose() {
      abort.abort()
      ready = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      orbit.removeEventListener('change', redraw)
      visitors.dispose()
      backdrop?.dispose()
      horizon.dispose()
      orbit.dispose()
      sun.dispose()
      bag.release()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
