import {
  type Camera, Color, Frustum, InstancedMesh, Matrix4, MeshStandardMaterial, type Mesh, type Object3D, type Scene, Sphere, Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import people from '../../assets/site/pengunjung.glb?url'
import { type Crowd, queueFor } from './crowd.ts'
import { loadModel } from './model-data.ts'
import type { Profile } from './profile.ts'
import { coffee, contact, laptop, phone } from './props.ts'
import { createBag, meshesOf } from './resources.ts'

let data: Promise<ArrayBuffer> | undefined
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
type Item = Person | 'laptop' | 'coffee' | 'contact' | 'phone'

// Gunakan satu jam untuk semua figur. Fase mengikuti posisi agar tamu tidak bergerak serempak.
function animate(name: Person, material: MeshStandardMaterial, clock: {value: number}) {
  const [x,y,z,tilt,turn] = poses[name]
  const seated = name === 'anders' || name === 'nora' || name === 'owen'
  const gesture = {
    anders: `
      float hand = smoothstep(.27, .47, position.z) * smoothstep(.57, .70, position.y);
      float typing = sin(17.0*t + 3.0*sign(position.x) + position.x*45.0);
      float keyboard = instanceMatrix[1].y < .95 ? .79 : .853;
      transformed.y = mix(transformed.y, keyboard + (position.y - .781)*.46 + .008*typing, hand);
      transformed.x += hand * .012*sin(2.6*t);
    `,
    nora: `
      float hand = smoothstep(.16, .33, position.x) * smoothstep(.65, .91, position.y);
      float high = step(1.02, instanceMatrix[1].y);
      float lower = mix(.09,.034,high)*(1.0+sin(phase));
      float forearm = smoothstep(.09,.25,position.z) * smoothstep(.17,.32,position.x);
      transformed.y += .068*high*forearm*smoothstep(.56,.75,position.y);
      transformed.y += hand * (.031*sin(2.7*t) - lower);
      transformed.x += hand * (.029*cos(1.6*t) - lower*.42);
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
      transformed.z += arm * (.058 + .022*sin(2.4*t));
      transformed.y += arm * (.094 + .015*cos(2.4*t));
    `,
    morgan: 'transformed.x += .016*sin(t)*smoothstep(.52,1.29,position.y);',
    quinn: `
      if (instanceMatrix[3].z > -5.0) {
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
    shader.vertexShader = `
      uniform float uSeconds;
      attribute vec4 _fabric;
      varying float fabric;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      fabric = _fabric.r;
      float phase = dot(instanceMatrix[3].xz, vec2(1.71, 3.29));
      float t = uSeconds + phase;
      float nod = sin(t*2.3) * smoothstep(-.5, .7, sin(t*.95));
      float pitch = ${tilt} + .066*nod;
      float yaw = ${turn} * sin(t*.93 + .55*sin(t*1.63));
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

export async function addVisitors(scene: Scene, model: Object3D, profile: Profile) {
  const chairs: {position: Vector3; height: number}[] = []
  model.updateMatrixWorld(true)
  model.traverse(node => {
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
  const buffer = await (data ??= loadModel(people).catch(error => {
    data = undefined
    throw error
  }))
  const { scene: figures } = await new GLTFLoader().parseAsync(buffer, '')
  const bag = createBag()
  bag.addTree(figures)
  const clock = {value: 0}
  const parts = new Map<Item, Mesh>()
  for (const mesh of meshesOf(figures)) {
    const name = mesh.name as Person
    if (!(name in poses) || !(mesh.material instanceof MeshStandardMaterial)) continue
    animate(name, mesh.material, clock)
    parts.set(name, mesh)
  }
  parts.set('laptop', laptop())
  parts.set('coffee', coffee())
  parts.set('phone', phone())
  parts.set('contact', contact())
  const batches = new Map<Item, InstancedMesh>()
  for (const [name, part] of parts) {
    if (!(name in poses)) bag.addTree(part)
    const batch = bag.add(new InstancedMesh(part.geometry, part.material, chairs.length + 8))
    batch.count = 0
    batch.name = 'Antheng ' + name
    batches.set(name, batch)
  }

  const actors: Sphere[] = []
  const frustum = new Frustum()
  const projection = new Matrix4()
  function put(name: Item, x: number, y: number, z: number, turn = 0, size = 1, color = 0xffffff) {
    const batch = batches.get(name)!
    const m = new Matrix4().makeRotationY(turn)
    m.scale(new Vector3(size, size, size))
    m.setPosition(x, y, z)
    batch.setMatrixAt(batch.count, m)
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
  function place(states: Crowd) {
    actors.length = 0
    for (const batch of batches.values()) batch.count = 0
    const queue = queueFor(states)
    if (queue) {
      // Dalam jalur tiang antre, dengan ruang untuk melintas ke tangga.
      stand('mei', -16.56, -4.65, 1.5, 1.06, 0xc49466)
      stand('quinn', -14.96, -4.39, -1.49, 1.01, 0x477084)
      put('phone', -14.96, .006, -4.39, -1.49, 1.01)
      stand('morgan', -14.63, -5.56, -.41, .94, 0xdd9956)
      if (queue === 'full') stand('quinn', -14.59, -6.62, -.17, 1.06, 0x884732)
      put('coffee', -15.51, 1.024, -4.98)
    }
    const occupied = new Set<Vector3>()
    for (const [index, [id, group]] of Object.entries(centers).entries()) {
      if (!states[id]) continue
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
            put(person, p.x, base, p.z, turn, size, colors[style%colors.length]!)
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
    for (const batch of batches.values()) {
      batch.visible = batch.count > 0
      if (!batch.visible) continue
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
      batch.computeBoundingSphere()
      if (!batch.parent) scene.add(batch)
    }
  }

  return {
    clock,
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
