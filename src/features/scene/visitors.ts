import {
  type Camera, Color, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial,
  type Mesh, type Object3D, type Scene, Sphere, Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import people from '../../assets/site/pengunjung.glb?url'
import cashier from '../../assets/site/petugas.glb?url'
import { counterWalk } from './gait.ts'
import { holdCoffee, sipMotion, walkingJoints, walkingPose, walkingRig } from './gestures.ts'
import { type Crowd, queueFor } from './crowd.ts'
import { loadModel } from './model-data.ts'
import type { Profile } from './profile.ts'
import { coffee, contact, laptop, phone } from './props.ts'
import { createBag, meshesOf } from './resources.ts'

const data = new Map<string, Promise<ArrayBuffer>>()
function read(url: string) {
  let result = data.get(url)
  if (!result) {
    result = loadModel(url).catch(error => {
      data.delete(url)
      throw error
    })
    data.set(url, result)
  }
  return result
}
const poses = {
  // Titik putar leher dalam koordinat lokal, kemiringan kepala, dan arah pandang.
  anders: [0, 1.06, .12, .13, .055],
  nora: [.015, 1.03, .015, -.035, .16],
  owen: [0, 1.055, .30, -.09, .105],
  mei: [.02, 1.29, .025, -.035, .18],
  quinn: [.02, 1.47, .02, .105, .15],
  morgan: [-.05, 1.46, .03, .06, .26],
} as const
type Person = keyof typeof poses
type Item = Person | 'laptop' | 'coffee' | 'contact' | 'phone' | 'drink'

// Gunakan satu jam untuk semua figur. Fase mengikuti posisi agar tamu tidak bergerak serempak.
function animate(name: Person, material: MeshStandardMaterial, clock: {value: number}, rig: ReturnType<typeof walkingRig>) {
  const [x,y,z,tilt,turn] = poses[name]
  const seated = name === 'anders' || name === 'nora' || name === 'owen'
  const gesture = {
    anders: `
      float hand = smoothstep(.27, .47, position.z) * smoothstep(.57, .70, position.y);
      float pause = smoothstep(-.88,-.16,sin(.82*t));
      float typing = pause*sin(14.0*t + 1.57*sign(position.x) + position.x*32.0);
      float keyboard = instanceMatrix[1].y < .95 ? .79 : .853;
      transformed.y = mix(transformed.y, keyboard + (position.y - .781)*.46 + .008*typing, hand);
      transformed.x += hand * .012*sin(2.6*t)*pause;
    `,
    nora: `
      float hand = smoothstep(.16, .33, position.x) * smoothstep(.65, .91, position.y);
      float high = step(1.02, instanceMatrix[1].y);
      float lower = mix(.09,.034,high)*(1.0+sin(phase));
      float forearm = smoothstep(.09,.25,position.z) * smoothstep(.17,.32,position.x);
      if (sipOffset >= .0) {
        float influence = smoothstep(.15,.285,position.x) * smoothstep(.55,.74,position.y);
        float bend = smoothstep(.028,.27,position.z);
        vec3 held = grip(position - vec3(.268,.977,.314), sip, uSeconds);
        vec3 elbowOffset = vec3(-.098*sip, .035*high + .036*sip, .027*sip);
        transformed = mix(transformed, mix(position + elbowOffset,held,bend), influence);
      } else {
        transformed.y += .068*high*forearm*smoothstep(.56,.75,position.y);
        transformed.y += hand * (.031*sin(2.7*t) - lower);
        transformed.x += hand * (.029*cos(1.6*t) - lower*.42);
      }
    `,
    owen: `
      float sleeve = smoothstep(.37, .46, position.y) * (1.0 - smoothstep(.80, .94, position.y));
      float arm = smoothstep(.31, .52, position.z) * sleeve * _fabric.b;
      float high = step(.96, instanceMatrix[1].y);
      float fingers = .865 + .32 * (position.y - .49);
      transformed.y = mix(transformed.y, mix(position.y+.155, fingers, high) + .01*cos(2.2*t), arm);
      transformed.x += arm * .014*sin(2.7*t);
    `,
    mei: `
      float arm = smoothstep(.10, .23, position.z) * (1.0 - smoothstep(.98, 1.2, position.y));
      float tap = smoothstep(.0,.82,sin(t*.91));
      transformed.z += arm * (.067 + .036*tap);
      transformed.y += arm * (.13 + .012*sin(8.3*t)*tap);
      transformed.x += arm * (.038*sin(t*1.42));
      transformed.x += smoothstep(.72,1.32,position.y)*.022*sin(t*.83);
    `,
    morgan: walkingPose,
    quinn: `
      if (instanceMatrix[1].y < 1.04) {
        // Leher dan siku pembeli yang menunjukkan layar ponsel ke kasir.
        float arm = smoothstep(.245,.29,position.x) * (1.0-smoothstep(1.04,1.17,position.y));
        vec2 elbow = vec2(1.105, .062);
        vec2 bent = mat2(.19,-.982,.982,.19)*(position.yz-elbow)+elbow;
        transformed.yz = mix(transformed.yz, bent, arm);
      } else {
        transformed.z += .017*sin(1.2*t)*smoothstep(.75,1.29,position.y);
      }
    `,
  }[name]
  material.customProgramCacheKey = () => 'antheng-' + name
  material.onBeforeCompile = shader => {
    shader.uniforms.uSeconds = clock
    if (name === 'morgan') Object.assign(shader.uniforms, rig.uniforms)
    shader.vertexShader = `
      ${name === 'nora' ? sipMotion : name === 'morgan' ? walkingJoints : ''}
      uniform float uSeconds;
      attribute vec4 _fabric;
      varying float fabric;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      fabric = _fabric.r;
      float phase = ${name === 'morgan' ? '1.0' : 'dot(instanceMatrix[3].xz, vec2(1.71, 3.29))'};
      float t = uSeconds + phase;
      float nod = sin(t*2.3) * smoothstep(.15, .8, sin(t*.95));
      float pitch = ${tilt} + .066*nod;
      float yaw = ${turn} * sin(t*.83 + .55*sin(t*1.63));
      ${name === 'mei' ? 'pitch += .26*smoothstep(.0,.82,sin(t*.91)); yaw += .20*sin(t*.44);' : ''}
      ${name === 'anders' ? 'pitch += .14*smoothstep(.2,.9,sin(t*.82));' : ''}
      ${name === 'nora' ? 'float sip = drink(uSeconds); yaw *= 1.0-sip; pitch = mix(pitch,-.046,sip);' : ''}
      vec3 neck = vec3(${x}, ${y}, ${z});
      vec3 head = position - neck;
      head.yz = mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*head.yz;
      head.xz = mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*head.xz;
      transformed = mix(position, head+neck, smoothstep(-.038, .048, position.y-neck.y));
      transformed.y += .005*sin(1.72*t)*smoothstep(neck.y-.42, neck.y, position.y);
      ${gesture}
      ${seated ? 'transformed.y -= (1.0 - smoothstep(.0,.40,position.y)) * max(.0, instanceMatrix[3].y + .48) * step(instanceMatrix[3].y, -.38);' : ''}
    `)
    shader.fragmentShader = 'varying float fabric;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `
        float luminance = dot(diffuseColor.rgb, vec3(.21, .71, .08));
        diffuseColor.rgb = mix(diffuseColor.rgb, (.095 + 1.35*luminance)*vColor.rgb, fabric*.94);
      `,
    )
  }
}

const colors = [0x39505b, 0xe7ddc9, 0x984e37, 0x50684f, 0x8a9188, 0xe6ad69, 0x45404a, 0x6488a1]


// Pilih titik yang berhadapan di meja yang sama. Koordinat hanya untuk
// mencari kursi pada model, bukan data jumlah tamu atau ketersediaan kursi.
const centers: Record<string, [number,number][]> = {
  teras: [[-1.31,-5.95],[1.17,-9.32],[3.65,-5.95],[6.13,-9.32],[8.61,-5.95],[3.65,-2.45],[11.09,-9.32],[6.13,-2.45]],
  halaman: [[-9.22,-16.06],[-6.74,-19.94],[-1.78,-16.06],[1.78,-19.94],[6.74,-16.06],[-4.26,-23.02],[4.26,-12.98],[9.22,-19.94],[-4.26,-16.06],[-9.22,-19.94],[4.26,-23.02],[-6.74,-12.98]],
  'teras-belakang': [[-11.43,-26.43],[-8.95,-30.04],[-6.47,-26.43],[-3.99,-30.04],[.97,-26.43],[5.93,-30.04],[3.45,-26.43],[8.41,-26.43]],
  selasar: [[-14.06,-21.38],[-17.43,-24.62],[-14.06,-25.23],[-17.43,-27.1],[-14.06,-19.15],[-17.43,-29.58],[-17.43,-17.18],[-14.06,-14.62]],
  indoor: [[-22.75,-24.50],[-22.75,-26.15],[-22.75,-27.79],[-20.15,-19.61],[-22.75,-25.33],[-22.75,-26.97],[-24.2,-17.24],[-20.15,-14.86]],
}

export async function addVisitors(scene: Scene, model: Object3D, profile: Profile, role: 'staff' | 'guests') {
  const staff = role === 'staff'
  const chairs: {position: Vector3; height: number}[] = []
  if (!staff) model.updateMatrixWorld(true)
  if (!staff) model.traverse(node => {
    if (!/^(Chair_|Kursi_kobalt|Dingklik_galvanis|Bangku_sandar)/.test(node.name)) return
    const height = node.name.startsWith('Chair_Bench') ? .365
      : node.name.startsWith('Dingklik') || node.name.startsWith('Bangku') || node.name.startsWith('Kursi') ? .45 : .415
    // Baca juga posisi setiap kursi logam yang sudah digabung oleh batchFurniture.
    if (node instanceof InstancedMesh) {
      const matrix = new Matrix4()
      for (let i = 0; i < node.count; i++) {
        node.getMatrixAt(i, matrix)
        const position = new Vector3().setFromMatrixPosition(matrix.premultiply(node.matrixWorld))
        chairs.push({ position, height })
      }
    } else chairs.push({ position: new Vector3().setFromMatrixPosition(node.matrixWorld), height })
  })
  const compact = profile === 'compact'
  const buffer = await read(staff ? cashier : people)
  const { scene: figures } = await new GLTFLoader().parseAsync(buffer, '')
  const bag = createBag()
  bag.addTree(figures)
  const clock = {value: 0}
  const rig = walkingRig()
  const parts = new Map<Item, Mesh>()
  for (const mesh of meshesOf(figures)) {
    const name = mesh.name as Person
    if (!(name in poses) || !(mesh.material instanceof MeshStandardMaterial)) continue
    animate(name, mesh.material, clock, rig)
    parts.set(name, mesh)
  }
  if (!staff) {
    parts.set('laptop', laptop())
    parts.set('coffee', coffee())
    parts.set('phone', phone())
    const drink = coffee()
    holdCoffee(drink.material, clock)
    parts.set('drink', drink)
  }
  parts.set('contact', contact())
  const batches = new Map<Item, InstancedMesh>()
  const offsets = new Map<Item, InstancedBufferAttribute>()
  for (const [name, part] of parts) {
    if (!(name in poses)) bag.addTree(part)
    const capacity = staff || name === 'morgan' ? 1 : chairs.length + 8
    if (name === 'nora' || name === 'drink') {
      const offset = new InstancedBufferAttribute(new Float32Array(capacity), 1)
      part.geometry.setAttribute('sipOffset', offset)
      offsets.set(name, offset)
    }
    const batch = bag.add(new InstancedMesh(part.geometry, part.material, capacity))
    batch.count = 0
    batch.name = 'Antheng ' + name
    batches.set(name, batch)
  }

  const actors: Sphere[] = []
  const frustum = new Frustum()
  const projection = new Matrix4()
  function put(name: Item, x: number, y: number, z: number, turn = 0, size = 1, color = 0xffffff, sip = -1) {
    const batch = batches.get(name)!
    const m = new Matrix4().makeRotationY(turn)
    m.scale(new Vector3(size, size, size))
    m.setPosition(x, y, z)
    batch.setMatrixAt(batch.count, m)
    offsets.get(name)?.setX(batch.count, sip)
    if (name in poses) {
      batch.setColorAt(batch.count, new Color(color))
      actors.push(new Sphere(new Vector3(x, y + 1.1, z), .78))
    }
    batch.count++
  }
  function stand(name: Person, x: number, z: number, turn: number, size: number, color: number) {
    put(name, x, .006, z, turn, size, color)
    put('contact', x, .012, z)
  }
  let footShadow = 0
  let fullLine = false
  let moving: Sphere | undefined
  const strideMatrix = new Matrix4()
  const scale = new Vector3(.96,.96,.96)
  function pose(time: number | null) {
    clock.value = time ?? 0
    if (!moving) return
    const { x, z, turn, distance, pace } = counterWalk(time, fullLine)
    rig.step(distance, pace)
    moving.center.set(x,1.1,z)
    const person = batches.get('morgan')!, shadow = batches.get('contact')!
    strideMatrix.makeRotationY(turn).scale(scale).setPosition(x,.006,z)
    person.setMatrixAt(0, strideMatrix)
    person.instanceMatrix.needsUpdate = true
    shadow.setMatrixAt(footShadow, strideMatrix.setPosition(x,.012,z))
    shadow.instanceMatrix.needsUpdate = true
  }
  function place(states: Crowd) {
    actors.length = 0
    moving = undefined
    for (const batch of batches.values()) batch.count = 0
    const queue = queueFor(states)
    if (staff) {
      // Petugas adalah bagian tetap dari model kasir, terpisah dari laporan kepadatan.
      stand('mei', -16.56, -4.65, 1.5, 1.06, 0xc49466)
    } else if (queue) {
      stand('quinn', -14.93, -4.27, -1.62, 1.01, 0x477084)
      put('phone', -14.93, .006, -4.27, -1.62, 1.01)
      fullLine = queue === 'full'
      if (fullLine) stand('quinn', -14.59, -5.32, -.33, 1.06, 0x984f31)
      footShadow = batches.get('contact')!.count
      const waiting = counterWalk(null, fullLine)
      stand('morgan', waiting.x, waiting.z, waiting.turn, .96, 0xdd9956)
      moving = actors.at(-1)
      put('coffee', -15.51, 1.024, waiting.z)
    }
    const occupied = new Set<Vector3>()
    for (const [index, [id, group]] of Object.entries(centers).entries()) {
      if (staff || !states[id]) continue
      const full = states[id] === 'full'
      const count = Math.ceil(group.length * (full ? 1 : .62) * (compact ? .7 : 1))
      for (const [i,[x,z]] of group.slice(0,count).entries()) {
        const nearby = chairs.filter(({position:p}) => Math.hypot(p.x-x,p.z-z) < .94 && !occupied.has(p))
        const acrossX = id !== 'selasar' && (id !== 'indoor' || z < -22)
        for (const side of [-1,1]) {
          const seats = nearby.filter(({position:p}) => (acrossX ? p.x-x : p.z-z) * side > .4)
          seats.sort(({position:a},{position:b}) => acrossX ? a.z-b.z : a.x-b.x)
          const first = i%2 && seats.length > 1 ? 1 : 0
          const take = full && !compact && i % 3 === 0 ? seats : seats.slice(first, first + 1)
          if (id === 'indoor' && ((i === 4 && side === 1) || (i === 2 && side === 1) || (i === 0 && side === -1))) continue
          if (id === 'selasar' && i === 0 && side === 1) continue
          for (const [j,seat] of take.entries()) {
            const p = seat.position
            occupied.add(p)
            const style = index + 3*i + (side === 1 ? 2 : 0) + j
            const work = (id === 'indoor' && ((i === 0 && side === 1) || (i === 2 && side === -1))) ||
              (id === 'selasar' && i === 0 && side === -1)
            const person = work ? 'anders' : (i + j + index + (side === 1 ? 1 : 0))%2 ? 'owen' : 'nora'
            const turn = (acrossX ? -side * Math.PI/2 : side === 1 ? Math.PI : 0) + (work ? 0 : .09 * (style%3 - 1))
            const height = person === 'nora' ? .42 : person === 'owen' ? .462 : .45
            const size = work ? (id === 'selasar' ? .9 : 1) : Math.max(.90, Math.min(1.04, seat.height / height))
            const base = p.y + seat.height - size * height
            const sip = person === 'nora' && (i%3 === 0 || (id === 'indoor' && (i === 1 || i === 4)))
              ? (i === 0 || i === 4 ? .3 : (i * 2.4 + index * .91) % 10.8) + j*2 : -1
            put(person, p.x, base, p.z, turn, size, colors[style%colors.length]!, sip)
            if (sip >= 0) put('drink', p.x, base, p.z, turn, size, 0xffffff, sip)
            put('contact', p.x, p.y + .018, p.z)
            if (work) {
              const y = p.y + (id === 'selasar' ? .73 : .825)
              const dx = Math.sin(turn), dz = Math.cos(turn)
              put('laptop', p.x + .5*dx, y, p.z + .5*dz, turn + (id === 'indoor' && side === 1 ? .17 : 0))
              put('coffee', p.x + .54*dx - .25*dz, y, p.z + .54*dz + .25*dx)
            }
          }
        }
      }
    }
    for (const offset of offsets.values()) offset.needsUpdate = true
    for (const [name, batch] of batches) {
      batch.visible = batch.count > 0
      if (!batch.visible) continue
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
      batch.computeBoundingSphere()
      if (name === 'morgan' || name === 'contact') batch.boundingSphere!.radius += 6
      if (name === 'drink') batch.boundingSphere!.radius += 1.5
      if (!batch.parent) scene.add(batch)
    }
  }

  return {
    pose,
    place,
    inView(camera: Camera) {
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      const radius = compact ? 7 : 11
      return actors.some(actor => actor.center.distanceToSquared(camera.position) < radius * radius && frustum.intersectsSphere(actor))
    },
    dispose() {
      for (const batch of batches.values()) batch.removeFromParent()
      bag.release()
    },
  }
}
