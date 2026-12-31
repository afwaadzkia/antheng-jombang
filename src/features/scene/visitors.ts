import {
  BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial,
  Quaternion, Vector3, type Object3D, type Scene,
} from 'three'
import type { Profile } from './profile.ts'
import type { Crowd } from './crowd.ts'

type Point = [number, number, number]
const clothes = ['#ab4e34', '#356668', '#dbad59', '#285170', '#ead2b3', '#5a6041', '#995468', '#35333b']
const tones = ['#c17d56', '#df9d70', '#b6724f', '#d99566']
const hair = '#2a201f', dark = '#25262e', linen = '#f5ebdc'

// Sumbu lokal +Z menghadap meja. Titik nol ada di permukaan dudukan.
function figure(style: number, compact: boolean) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = []
  const sides = compact ? 7 : 10
  const shirt = clothes[style]!, skin = tones[style % tones.length]!
  const trouser = ['#383637', '#705443', '#25354a'][style % 3]!
  const scarf = style === 1 || style === 6
  const pose = style % 3 // minum, mengobrol, membaca HP
  const base = new Color()
  const up = new Vector3(0, 1, 0)
  // Satu geometri berwarna untuk semua bagian tubuh, tanpa pemuatan tekstur.
  function rings(color: string, rows: [number, number, number, number][], origin: Point, angle?: Quaternion, segments = sides) {
    base.set(color)
    const pos = new Vector3()
    const start = positions.length / 3
    for (const [k, [y, w, d, z]] of rows.entries()) {
      for (let i = 0; i < segments; i++) {
        const a = 2 * Math.PI * i / segments
        pos.set(Math.cos(a) * w, y, z + Math.sin(a) * d)
        if (angle) pos.applyQuaternion(angle)
        positions.push(pos.x + origin[0], pos.y + origin[1], pos.z + origin[2])
        colors.push(base.r, base.g, base.b)
        if (k) {
          const l = start + (k - 1) * segments + i
          const r = start + (k - 1) * segments + (i + 1) % segments
          indices.push(l, l + segments, r, r, l + segments, r + segments)
        }
      }
    }
    for (let i = 1; i < segments - 1; i++) {
      const top = start + (rows.length - 1) * segments
      indices.push(start, start+i, start+i+1, top, top+i+1, top+i)
    }
  }
  function limb(color: string, from: Point, to: Point, r: number, tip = r, n = sides) {
    const axis = new Vector3(to[0]-from[0], to[1]-from[1], to[2]-from[2])
    rings(color, [[0,r,r,0], [axis.length(),tip,tip,0]], from, new Quaternion().setFromUnitVectors(up, axis.normalize()), n)
  }
  function oval(color: string, at: Point, w: number, height: number, d: number, n = sides) {
    rings(color, [[-height,w*.31,d*.31,0],[-height*.6,w*.85,d*.85,0],[0,w,d,0],
      [height*.64,w*.84,d*.84,0],[height,w*.27,d*.27,0]], at, undefined, n)
  }
  const lean = pose === 2 ? .115 : .068
  for (const side of [-1,1]) {
    const x = side * .09, foot = .31 + (side === 1 && pose !== 1 ? .09 : 0)
    const knee: Point = [x*1.25,.055,.365]
    limb(trouser, [x,.085,-.026], knee, .087,.068)
    oval(trouser, knee,.068,.068,.065)
    limb(trouser, knee, [x*1.32,-.32,foot], .066,.045)
    oval(style % 2 ? dark : linen,[x*1.32,-.337,foot+.047],.059,.058,.113)
    limb('#b7a18c',[x*1.32,-.377,foot-.04],[x*1.32,-.377,foot+.147],.020,.019,5)
    const shoulder: Point = [side*.158,.465,lean*.78]
    const elbow: Point = [side*.185,pose === 2 ? .301 : .235,pose === 1 ? .122 : .112]
    const raising = side === 1 && pose === 0
    const hand: Point = pose === 2 ? [side*.052,.433,.28]
      : raising ? [.092,.478,.251] : pose === 1 && side === -1 ? [-.142,.455,.298] : [side*.098,.17,.244]
    oval(shirt, shoulder,.068,.075,.073)
    limb(shirt, shoulder, elbow,.077,.052)
    oval(shirt,elbow,.053,.053,.055)
    limb(scarf ? shirt : skin,elbow,hand,.046,.03)
    oval(skin, hand, .036,.048,.047, 7)
    if (!scarf) limb(shirt,elbow,[side*.18,.307,.093],.057,.058)
  }
  rings(shirt, [[.036,.159,.125,0],[.117,.176,.124,0],[.235,.146,.105,lean*.35],
    [.375,.174,.122,lean*.75],[.476,.185,.102,lean],[.54,.079,.076,lean]], [0,0,0])
  limb(skin,[0,.51,lean],[0,.626,lean+.018],.058,.051)
  limb(style % 2 ? linen : dark,[0,.522,lean],[0,.538,lean],.08,.079)
  const head: Point = [0,.669,lean+.029]
  const angle = new Quaternion().setFromAxisAngle(up, style % 2 ? -.18 : .12)
  angle.multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0), pose === 2 ? .46 : .025))
  function face(x: number,y: number,z: number): Point {
    const v = new Vector3(x,y,z).applyQuaternion(angle)
    return [v.x,head[1]+v.y,head[2]+v.z]
  }
  if (scarf) {
    rings(shirt, [[-.19,.177,.134,-.04],[-.115,.132,.122,-.039],[.02,.114,.125,-.03],
      [.10,.09,.094,-.027],[.145,.035,.053,-.023]],head,angle)
  }
  rings(skin,[[-.114,.043,.05,.039],[-.088,.069,.079,.02],[-.025,.09,.104,.006],
    [.049,.09,.102,0],[.104,.066,.083,0],[.12,.027,.04,0]],head,angle,12)
  if (!scarf) {
    rings(hair,[[-.071,.083,.058,-.059],[.019,.10,.093,-.021],[.071,.104,.114,-.008],
      [.119,.084,.088,-.006],[.145,.041,.049,-.013]],head,angle)
    if (style === 4) oval(hair,face(0,.117,-.096),.073,.07,.076)
    if (style === 3 || style === 7) {
      rings(style === 3 ? dark : '#b26e44',[[.05,.114,.124,0],[.117,.1,.102,-.01],[.156,.051,.055,-.02]],head,angle)
      oval(dark,face(0,.057,.11),.097,.009,.092)
    } else oval(hair,face(.021,.084,.064),.078,.049,.057)
  }
  for (const s of [-1,1]) {
    if (!scarf) oval(skin,face(.089*s,-.011,-.008),.014,.029,.02,6)
    oval(hair,face(.036*s,-.007,.102),.008,.008,.006,5)
    if (!compact) limb(hair,face(.019*s,.016,.106),face(.055*s,.021,.089),.004,.004,4)
  }
  oval(skin,face(0,-.034,.107),.012,.017,.014,6)
  limb('#883f36',face(-.018,-.066,.096),face(.018,-.066,.096),.0035,.0035,4)
  if (pose === 0) {
    limb('#9a5128',[.063,.416,.228],[.063,.551,.228],.039,.05)
    limb(linen,[.063,.539,.228],[.063,.554,.228],.054)
    limb(linen,[.063,.459,.228],[.063,.498,.228],.046,.048)
    limb(dark,[.063,.55,.228],face(0,-.067,.101),.0045,.0045,5)
  } else if (pose === 2) {
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(1,0,0), .48)
    rings(dark, [[-.07,.055,.012,0],[.07,.055,.012,0]],[0,.433,.28],tilt,4)
    rings('#566775',[[-.058,.05,.01,0],[.057,.05,.01,0]],[0,.44,.274],tilt,4)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions,3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// Pilih titik yang berhadapan di meja yang sama. Koordinat hanya untuk
// mencari kursi pada model, bukan data jumlah tamu atau ketersediaan kursi.
const centers: Record<string, [number,number][]> = {
  teras: [[-1.31,-5.95],[1.17,-9.32],[3.65,-5.95],[6.13,-9.32],[8.61,-5.95],[3.65,-2.45],[11.09,-9.32],[6.13,-2.45]],
  halaman: [[-9.22,-16.06],[-6.74,-19.94],[-1.78,-16.06],[1.78,-19.94],[6.74,-16.06],[-4.26,-23.02],[4.26,-12.98],[9.22,-19.94],[-4.26,-16.06],[-9.22,-19.94],[4.26,-23.02],[-6.74,-12.98]],
  'teras-belakang': [[-11.43,-26.43],[-8.95,-30.04],[-6.47,-26.43],[-3.99,-30.04],[.97,-26.43],[5.93,-30.04],[3.45,-26.43],[8.41,-26.43]],
  selasar: [[-14.06,-21.38],[-17.43,-24.62],[-14.06,-25.23],[-17.43,-27.1],[-14.06,-19.15],[-17.43,-29.58],[-17.43,-17.18],[-14.06,-14.62]],
  indoor: [[-22.75,-24.50],[-22.75,-26.15],[-22.75,-27.79],[-20.15,-19.61],[-22.75,-25.33],[-22.75,-26.97],[-24.2,-17.24],[-20.15,-14.86]],
}

export function addVisitors(scene: Scene, model: Object3D, states: Crowd, profile: Profile) {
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
  const variants = compact ? 5 : 8
  const batches = Array.from({length:variants}, () => [] as Matrix4[])
  for (const [index, [id, group]] of Object.entries(centers).entries()) {
    if (!states[id]) continue
    const count = Math.ceil(group.length * (states[id] === 'full' ? 1 : .62) * (compact ? .7 : 1))
    for (const [i,[x,z]] of group.slice(0,count).entries()) {
      const nearby = chairs.filter(({position:p}) => Math.hypot(p.x-x,p.z-z) < .94)
      // Bedakan meja yang menghadap arah X dan Z.
      const acrossX = id !== 'selasar' && (id !== 'indoor' || z < -22)
      for (const side of [-1,1]) {
        const seats = nearby.filter(({position:p}) => (acrossX ? p.x-x : p.z-z) * side > .4)
        seats.sort(({position:a},{position:b}) => acrossX ? a.z-b.z : a.x-b.x)
        const first = i%2 && seats.length > 1 ? 1 : 0
        const take = states[id] === 'full' && !compact ? seats : seats.slice(first, first + 1)
        for (const [j,seat] of take.entries()) {
          const p = seat.position
          const style = (index + 3*i + (side === 1 ? 2 : 0) + j + (id === 'indoor' ? 2 : 0)) % variants
          const turn = (acrossX ? -side * Math.PI/2 : side === 1 ? Math.PI : 0)
          const m = new Matrix4().makeRotationY(turn + .065 * ((style % 3)-1))
          m.scale(new Vector3(1,1 + (style % 4 - 1.5) * .026,1))
          m.setPosition(p.x,p.y+seat.height,p.z)
          batches[style]!.push(m)
        }
      }
    }
  }
  const material = new MeshStandardMaterial({ vertexColors:true, roughness:.9 })
  const meshes: InstancedMesh[] = []
  batches.forEach((matrices,style) => {
    if (!matrices.length) return
    const guests = new InstancedMesh(figure(style,compact), material, matrices.length)
    guests.name = 'Ilustrasi pengunjung ' + style
    matrices.forEach((m,i)=>guests.setMatrixAt(i,m))
    guests.receiveShadow = !compact
    meshes.push(guests)
    scene.add(guests)
  })
  return () => {
    for (const mesh of meshes) {
      scene.remove(mesh)
      mesh.dispose()
      mesh.geometry.dispose()
    }
    material.dispose()
  }
}
