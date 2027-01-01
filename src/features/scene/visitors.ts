import {
  type Camera, Color, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial,
  type Mesh, type Object3D, Sphere, Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { centers, seating } from './seating.ts'
import { counterWalk } from './gait.ts'
import { holdCoffee, holdPhone, phoneMotion, sipMotion, walkingJoints, walkingPose, walkingRig } from './gestures.ts'
import { type Crowd, type Role, queueFor } from './crowd.ts'
import type { Profile } from './profile.ts'
import { coffee, contact, handset, laptop, phone } from './props.ts'
import { createBag, meshesOf } from './resources.ts'

export const actorLayer = 3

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
type Item = Person | 'laptop' | 'coffee' | 'contact' | 'phone' | 'handset' | 'drink'

// Gunakan satu jam untuk semua figur. Fase mengikuti posisi agar tamu tidak bergerak serempak.
function animate(name: Person, material: MeshStandardMaterial, clock: {value: number}, rig: ReturnType<typeof walkingRig>) {
  const [x,y,z,tilt,turn] = poses[name]
  const seated = name === 'anders' || name === 'nora' || name === 'owen'
  const interactive = name === 'anders' || name === 'nora'
  const gesture = {
    anders: `
      // Batas paha dan lengan pada model duduk ini berada di 0,632 dan 0,716 m.
      float arm = smoothstep(.64,.71,position.y)*smoothstep(.08,.15,abs(position.x));
      float hand = smoothstep(.27, .47, position.z) * arm;
      if (reading) {
        float side = sign(position.x);
        vec3 palm = position - vec3(.16*side, .79, .489);
        palm.x = palm.x*.63 + .042*side;
        palm.yz = mat2(.50,-.72,.78,.49)*palm.yz - vec2(.045,.005);
        float thumb = (1.0-smoothstep(.115,.155,abs(position.x))) * step(.0,side);
        palm.y += thumb*.024*swipe(actionTime);
        transformed = mix(transformed, phoneGrip(palm, actionTime), arm*smoothstep(.11,.435,position.z));
      } else {
        float lean = max(.0, .8 - keyHeight);
        transformed.z += lean*.51*smoothstep(.45,.98,position.y);
        transformed.y -= lean*.17*smoothstep(.49,1.06,position.y);
        transformed.y -= lean*.49*smoothstep(.0,.29,position.z)*arm*(1.0-hand);
        transformed.y = mix(transformed.y, keyHeight + (position.y - .781)*.46, hand);
        if (chatting) {
          float wave = hand*speaking*step(.0,position.x);
          transformed.y += wave*(.097+.045*sin(t*3.9));
          transformed.x += wave*.062*cos(t*2.1);
          transformed.z -= wave*.04;
        } else {
          float pause = smoothstep(-.88,-.16,sin(.82*t));
          transformed.y += hand*.008*pause*sin(14.0*t + 1.57*sign(position.x) + position.x*32.0);
          transformed.x += hand*.012*sin(2.6*t)*pause;
        }
      }
      // Naikkan bagian lengan di atas tepi meja tinggi tanpa mengangkat jari.
      float sleeve = smoothstep(-.06,.21,position.z)*arm*(1.0-hand);
      float edge = keyHeight + .018 + .58*(position.y-.745);
      transformed.y += sleeve * max(.0,edge-transformed.y);
    `,
    nora: `
      float hand = smoothstep(.16, .33, position.x) * smoothstep(.65, .91, position.y);
      float high = step(1.02, instanceMatrix[1].y);
      float forearm = smoothstep(.09,.25,position.z) * smoothstep(.17,.32,position.x);
      if (reading) {
        vec3 palm = position - vec3(.307,1.017,.305);
        palm.z *= .55;
        float thumb = 1.0-smoothstep(.309,.331,position.x);
        palm.y += thumb*.021*swipe(actionTime);
        palm.x -= thumb*.008;
        vec3 elbow = position + vec3(-.104,.018,.032);
        transformed = mix(transformed, mix(elbow,phoneGrip(palm,actionTime),smoothstep(.04,.256,position.z)), hand);
      } else if (sipOffset >= .0) {
        float influence = smoothstep(.15,.285,position.x) * smoothstep(.55,.74,position.y);
        float bend = smoothstep(.028,.27,position.z);
        vec3 held = grip(position - vec3(.292,.977,.314), sip, uSeconds);
        vec3 elbowOffset = vec3(-.098*sip, .035*high + .036*sip, .027*sip);
        transformed = mix(transformed, mix(position + elbowOffset,held,bend), influence);
      } else {
        transformed.y += .068*high*forearm*smoothstep(.56,.75,position.y);
        transformed.y += hand * (speaking*(.117+.046*sin(3.8*t)) - .136);
        transformed.x += hand * (speaking*.081*cos(2.5*t) - .062);
        transformed.z += hand * (.052*speaking);
      }
    `,
    owen: `
      float sleeve = smoothstep(.37, .46, position.y) * (1.0 - smoothstep(.80, .94, position.y));
      float arm = smoothstep(.31, .52, position.z) * sleeve * _fabric.b;
      float fingers = keyHeight + .04 + .34 * (position.y - .49);
      transformed.y = mix(transformed.y, fingers + .01*cos(2.2*t), arm);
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
      ${name === 'anders' || name === 'owen' ? 'attribute float keyHeight;' : ''}
      ${interactive ? phoneMotion : ''}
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
      ${name === 'anders' ? 'pitch += .14*smoothstep(.2,.9,sin(t*.82)) + max(.0,.83-keyHeight);' : ''}
      ${name === 'nora' ? 'float sip = drink(uSeconds); yaw *= 1.0-sip; pitch = mix(pitch,-.046,sip);' : ''}
      ${interactive ? `
        bool reading = interaction.x > .0;
        bool chatting = !reading && interaction.y >= .0;
        float actionTime = uSeconds + interaction.y;
        float speaking = .0;
        if (reading) {
          float lookUp = smoothstep(.84,.99,sin(actionTime*.65));
          pitch = mix(.48,.06,lookUp) + .026*nod;
          yaw = mix(interaction.x > 1.5 ? .0 : .25,yaw,lookUp);
        } else if (chatting) {
          // Teman semeja bergantian berbicara dan mengangguk.
          speaking = smoothstep(.04,.46,${name === 'anders' ? '-' : ''}sin(actionTime*.74));
          pitch = ${name === 'anders' ? '-.24' : '-.045'} + nod*(.13-.09*speaking);
          yaw *= .64;
        }
      ` : ''}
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

export async function addVisitors(scene: Object3D, model: Object3D, profile: Profile, role: Role, buffer: ArrayBuffer) {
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
  if (!staff) parts.set('coffee', coffee())
  if (role === 'guests') parts.set('phone', phone())
  if (role === 'seated') {
    parts.set('laptop', laptop())
    const mobile = handset()
    holdPhone(mobile.material, clock)
    parts.set('handset', mobile)
    const drink = coffee()
    holdCoffee(drink.material, clock)
    parts.set('drink', drink)
  }
  parts.set('contact', contact())
  const batches = new Map<Item, InstancedMesh>()
  const offsets = new Map<Item, InstancedBufferAttribute>()
  const interactions = new Map<Item, InstancedBufferAttribute>()
  for (const [name, part] of parts) {
    if (!(name in poses)) bag.addTree(part)
    const capacity = staff || name === 'morgan' ? 1 : 84
    if (name === 'anders' || name === 'nora' || name === 'handset') {
      const interaction = new InstancedBufferAttribute(new Float32Array(capacity * 2), 2)
      part.geometry.setAttribute('interaction', interaction)
      interactions.set(name, interaction)
    }
    if (name === 'nora' || name === 'drink' || name === 'anders' || name === 'owen') {
      const offset = new InstancedBufferAttribute(new Float32Array(capacity), 1)
      part.geometry.setAttribute(name === 'anders' || name === 'owen' ? 'keyHeight' : 'sipOffset', offset)
      offsets.set(name, offset)
    }
    const batch = bag.add(new InstancedMesh(part.geometry, part.material, capacity))
    batch.layers.enable(actorLayer)
    batch.count = 0
    batch.name = 'Antheng ' + name
    batches.set(name, batch)
  }

  const actors: Sphere[] = []
  const frustum = new Frustum()
  const projection = new Matrix4()
  // Satu batch per jenis figur dapat membentang sepanjang warung. Saring kursi
  // per orang saat kamera berubah, lalu pakai ulang susunannya selama animasi.
  const seats: { bounds: Sphere; write: () => void }[] = []
  const sitting = ['anders', 'nora', 'owen'] as const
  const previous = new Matrix4()
  let filtered = false
  function filter(camera: Camera | null) {
    if (!seats.length || (!camera && !filtered)) return
    if (camera) {
      camera.updateMatrixWorld()
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      if (filtered && previous.equals(projection)) return
      previous.copy(projection)
      frustum.setFromProjectionMatrix(projection)
    }
    filtered = !!camera
    for (const name of sitting) {
      const batch = batches.get(name)
      if (batch) batch.count = 0
    }
    for (const seat of seats) if (!camera || frustum.intersectsSphere(seat.bounds)) seat.write()
    for (const name of sitting) {
      const batch = batches.get(name)
      if (batch) updateBatch(name, batch)
    }
  }
  function updateBatch(name: Item, batch: InstancedMesh) {
    batch.visible = batch.count > 0
    if (!batch.visible) return
    batch.instanceMatrix.needsUpdate = true
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    const offset = offsets.get(name)
    const interaction = interactions.get(name)
    if (offset) offset.needsUpdate = true
    if (interaction) interaction.needsUpdate = true
  }
  function put(name: Item, x: number, y: number, z: number, turn = 0, size = 1, color = 0xffffff,
    attribute = -1, hands = 0, phase = -1) {
    const batch = batches.get(name)!
    const m = new Matrix4().makeRotationY(turn)
    m.scale(new Vector3(size, size, size))
    m.setPosition(x, y, z)
    const tint = name in poses ? new Color(color) : null
    const write = () => {
      const i = batch.count++
      batch.setMatrixAt(i, m)
      offsets.get(name)?.setX(i, attribute)
      interactions.get(name)?.setXY(i, hands, phase)
      if (tint) batch.setColorAt(i, tint)
    }
    write()
    if (tint) {
      const sittingDown = name === 'anders' || name === 'nora' || name === 'owen'
      const bounds = new Sphere(new Vector3(x, y + (sittingDown ? .72 : 1.1), z), sittingDown ? 1.02 : .78)
      actors.push(bounds)
      if (sittingDown && profile !== 'desktop') seats.push({ bounds, write })
    }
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
    seats.length = 0
    filtered = false
    moving = undefined
    for (const batch of batches.values()) batch.count = 0
    const queue = queueFor(states)
    if (staff) {
      // Petugas adalah bagian tetap dari model kasir, terpisah dari laporan kepadatan.
      stand('mei', -16.56, -4.65, 1.5, 1.06, 0xc49466)
    } else if (role === 'guests' && queue) {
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
    for (const [index, [id, group]] of Object.entries(centers).entries()) {
      const status = states[id]
      if (staff || !status) continue
      const occupied = new Set<Vector3>()
      const layout = seating(id, status, profile)
      for (const [order, {table, side, position, activity}] of layout.entries()) {
        const [x,z] = group[table]!
        const acrossX = id !== 'selasar' && (id !== 'indoor' || z < -22)
        const choices = chairs.filter(({position:p}) => !occupied.has(p) &&
          Math.hypot(p.x-x,p.z-z) < .94 && (acrossX ? p.x-x : p.z-z) * side > .4)
        choices.sort(({position:a},{position:b}) => acrossX ? a.z-b.z : a.x-b.x)
        const seat = choices[position] ?? choices[0]
        if (!seat) continue
        const p = seat.position
        occupied.add(p)
        const work = activity === 'work'
        const person = work || activity === 'reply' || activity === 'scroll' ? 'anders'
          : activity === 'listen' ? 'owen' : 'nora'
        if (!parts.has(person)) continue
        const hands = activity === 'scroll' ? 2 : activity === 'phone' ? 1 : 0
        const chat = activity === 'reply' || activity === 'talk'
        const phase = hands || chat ? (index*2.1 + table*1.47) % 8.5 : -1
        const style = index + 3*table + (side === 1 ? 2 : 0) + order
        const turn = (acrossX ? -side * Math.PI/2 : side === 1 ? Math.PI : 0) + (work ? 0 : .09 * (style%3 - 1))
        const height = person === 'nora' ? .42 : person === 'owen' ? .462 : .45
        const size = person === 'anders' ? (id === 'indoor' ? 1 : .94) : Math.max(.90, Math.min(1.04, seat.height / height))
        const base = p.y + seat.height - size * height
        const sip = activity === 'sip' ? (.55 + index*2.77 + (order === 1 ? 0 : table*1.61 + order*.33)) % 10.8 : -1
        // Tinggi permukaan meja dari lantai setempat pada model Antheng.
        const top = id === 'indoor' ? (acrossX ? .825 : .785) : id === 'teras' && z < -9 ? .602 :
          (id === 'selasar' && x > -16) || (id === 'teras-belakang' && z < -29) ? .73 : .542
        const keyboard = (p.y + top + .022 - base) / size
        put(person, p.x, base, p.z, turn, size, colors[style%colors.length]!, person === 'nora' ? sip : keyboard, hands, phase)
        if (hands) put('handset', p.x, base, p.z, turn, size, 0xffffff, -1, hands, phase)
        if (sip >= 0) put('drink', p.x, base, p.z, turn, size, 0xffffff, sip)
        put('contact', p.x, p.y + .018, p.z)
        if (chat) {
          const dx = Math.sin(turn), dz = Math.cos(turn)
          put('coffee', p.x + .56*dx - .23*dz, p.y + top, p.z + .56*dz + .23*dx)
        }
        if (work) {
          const y = p.y + top
          const dx = Math.sin(turn), dz = Math.cos(turn)
          const depth = id === 'teras' ? .58 : id === 'halaman' ? .55 : .50
          put('laptop', p.x + depth*dx, y, p.z + depth*dz, turn + (id === 'indoor' && side === 1 ? .17 : 0))
          if (id === 'selasar' || id === 'indoor' || id === 'teras') {
            put('coffee', p.x + (depth+.04)*dx - .25*dz, y, p.z + (depth+.04)*dz + .25*dx)
          }
        }
      }
    }
    for (const [name, batch] of batches) {
      updateBatch(name, batch)
      if (!batch.visible) continue
      batch.computeBoundingSphere()
      if (name === 'morgan' || name === 'contact') batch.boundingSphere!.radius += 6
      if (name === 'drink' || name === 'handset') batch.boundingSphere!.radius += 1.5
      if (!batch.parent) scene.add(batch)
    }
  }

  return {
    pose,
    place,
    filter,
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
