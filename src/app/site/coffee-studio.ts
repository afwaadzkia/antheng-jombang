import { deviceProfile } from '../../features/scene/profile.ts'
import {
  AmbientLight, CanvasTexture, DirectionalLight, DoubleSide, Group,
  LatheGeometry, Mesh, MeshPhongMaterial, OrthographicCamera, Scene, SRGBColorSpace,
  Vector2, WebGLRenderer,
} from 'three'
import { duration, pourInto } from './pour.ts'

// Foto permukaan kopi dibungkus mengikuti profil gelas. Pertemuan kedua tepi di belakang.
function cupLabel(photo: HTMLImageElement) {
  const paper = document.createElement('canvas')
  const w = paper.width = photo.naturalWidth
  const h = paper.height = photo.naturalHeight
  const seamWidth = Math.round(w * 190 / 3072)
  const ctx = paper.getContext('2d')!
  ctx.filter = 'saturate(.72) brightness(1.05)'
  ctx.drawImage(photo, 0, 0, w, h)
  const strip = document.createElement('canvas')
  strip.width = seamWidth
  strip.height = h
  const sc = strip.getContext('2d')!
  sc.filter = ctx.filter
  sc.drawImage(photo, 0, 0, seamWidth, h, 0, 0, seamWidth, h)
  sc.filter = 'none'
  sc.globalCompositeOperation = 'destination-in'
  const mask = sc.createLinearGradient(0,0,seamWidth,0)
  mask.addColorStop(0,'transparent')
  mask.addColorStop(1,'white')
  sc.fillStyle = mask
  sc.fillRect(0,0,seamWidth,h)
  ctx.filter = 'none'
  ctx.drawImage(strip, w-seamWidth, 0)
  const shade = ctx.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'#37150688')
  shade.addColorStop(.13,'#e6b57d0a')
  shade.addColorStop(.6,'#bc80501a')
  shade.addColorStop(.94,'#3b1c1055')
  shade.addColorStop(1,'#190800a6')
  ctx.fillStyle = shade
  ctx.fillRect(0,0,w,h)
  const map = new CanvasTexture(paper)
  map.offset.x = seamWidth/w
  map.repeat.x = 1-seamWidth/w
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}
function print(compact: boolean) {
  const paper = document.createElement('canvas')
  const w = 3072, h = 1536
  const scale = compact ? 2 / 3 : 1
  paper.width = w * scale
  paper.height = h * scale
  const ctx = paper.getContext('2d')!
  // Sablon timbul putih dua baris seperti pada gelas dingin.
  ctx.save()
  ctx.scale(scale, scale)
  ctx.translate(w/2 + 95, h*.50)
  ctx.transform(.78,0,-.055,.94,0,0)
  ctx.textAlign='center'
  ctx.fillStyle='#fffdf7'
  ctx.shadowColor='#45190265'
  ctx.shadowBlur=7
  ctx.shadowOffsetY=3
  ctx.font='400 216px Arial'
  ctx.letterSpacing='-12px'
  ctx.fillText('warkop',-35,-52)
  ctx.font='800 203px Poppins, Arial'
  ctx.letterSpacing='-13px'
  ctx.fillText('antheng.',0,135)
  ctx.restore()
  const map = new CanvasTexture(paper)
  map.offset.x = 190/w
  map.repeat.x = 1-190/w
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

function takeaway(photo: HTMLImageElement) {
  const group = new Group()
  const lid = new Group()
  group.add(lid)
  const ink=new MeshPhongMaterial({map:print(photo.naturalWidth < 1400),transparent:true,depthWrite:false,shininess:8,specular:0x080808})
  const coffee = new MeshPhongMaterial({map:cupLabel(photo),specular:0x0f0c09,shininess:38})
  const dark = new MeshPhongMaterial({color:0x4d210e,specular:0x534336,shininess:24})
  const plastic = (opacity: number, color = 0xe1e9eb) => new MeshPhongMaterial({
    color,shininess:94,specular:0xffffff,transparent:true,opacity,depthWrite:false,
    side:DoubleSide,
  })
  const clear=plastic(.085), rim=plastic(.36), lip=plastic(.19), edge=plastic(.67)
  const seam=plastic(.32,0x725749)
  function turn(material: MeshPhongMaterial, profile: [number,number][], order=0) {
    const shell = new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),160)
    if (material === ink || (material === coffee && profile.length > 5)) {
      const uv = shell.getAttribute('uv')
      const pos = shell.getAttribute('position')
      for (let i=0; i<uv.count; i++) uv.setY(i,Math.min(1,Math.max(0,(pos.getY(i)+137)/243)))
    }
    if (material === coffee && profile.length === 4) {
      const uv = shell.getAttribute('uv')
      const pos = shell.getAttribute('position')
      for (let i=0; i<uv.count; i++) uv.setXY(i,.5+pos.getX(i)/580,.899+pos.getZ(i)/1180)
    }
    const mesh = new Mesh(shell,material)
    mesh.rotation.y = Math.PI
    mesh.renderOrder=order
    const parent = order>=3 && order<7 ? lid : group
    parent.add(mesh)
    return mesh
  }
  // Fondasi ganda, es kopi dan dinding PET meruncing.
  const body = turn(coffee, [[0,-141],[80,-141],[85,-140],[87,-137],[87.5,-130],[89,-128],[117.7,104],
    [117.9,106],[116.4,107]])
  const surface = turn(coffee, [[116.4,107],[101,106],[70,106],[0,106]])
  turn(dark, [[0,-144.3],[82,-144.3],[86,-143],[87,-140],[0,-140]])
  turn(clear, [[0,-146],[83,-146],[87,-145.5],[89,-141],[90,-130],[91,-128],[120,108],[120,113]],1)
  turn(lip, [[82,-146.4],[86,-146.4],[88,-145.2],[89,-143.6],[89,-140]],2)
  turn(seam, [[89.8,-132],[90,-130],[91,-129],[91.5,-127]],2)
  turn(ink, [[92,-123],[120.5,106]],7)
  turn(rim, [[119,109],[121,110],[121,112],[119,113],[118,111]],2)
  // Penutup transparan cetak, bahu melengkung dan cincin pengunci.
  turn(lip, [[119,101],[120,106],[120.5,110],[118,113],[108,113],[105,116],
    [97,122],[88,126],[62,134],[40,138],[24,140],[22,140],[20,138],[0,138]],3)
  turn(rim, [[121,109],[123,110],[123.4,112],[123,114],[121,115],[114,115],[111,114]],4)
  turn(lip, [[124.5,102],[125.5,103],[125.5,114],[124,116],[121,117],[111,117],[108,118],[104,122],[101,123]],5)
  turn(edge, [[122.5,101],[126,101],[126.6,102.6],[126,103.4],[124,103.6]],6)
  turn(edge, [[125,112],[125.4,113.3],[124.5,114.2]],6)
  turn(rim, [[110,117],[107,119],[104,122],[101,123],[99,122]],6)
  turn(edge, [[23.6,140],[22,140.7],[19,139.5]],6)
  return { cup: group, pour: pourInto(group,body,surface,lid) }
}
export function startStudio(canvas: HTMLCanvasElement, photo: HTMLImageElement, onReady: () => void) {
  const profile = deviceProfile()
  const limit = profile === 'compact' ? 540 : profile === 'mobile' ? 900 : 2100
  const gl = new WebGLRenderer({canvas, antialias:profile !== 'compact', alpha:true})
  gl.setClearColor(0,0)
  const stage = new Scene()
  const camera = new OrthographicCamera(-350,350,340,-340,1,2400)
  camera.position.z=1250
  const { cup, pour } = takeaway(photo)
  cup.scale.setScalar(1.92)
  stage.add(cup, new AmbientLight(0xfffaf5,.95))
  function light(x:number,y:number,z:number,amount:number,color=0xfff9f2) {
    const lamp=new DirectionalLight(color,amount)
    lamp.position.set(x,y,z)
    stage.add(lamp)
  }
  light(-3,4,4,2.58)
  light(3,1,.5,.83,0xffecda)
  light(-2,2,-4,2.1)
  light(-6,.1,2,.55,0xfffafa)
  let frame=0, last=0, drag=0, target=0, angle=0, y=0, aim=0, pointer:number|undefined
  let visible=false, lost=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let begin = 0, pouring = false
  function size() {
    const width = canvas.clientWidth ? Math.min(limit,Math.round(canvas.clientWidth*Math.max(1.5,window.devicePixelRatio))) : 1400
    const height = Math.round(width*(pouring ? 1020 : 680)/700)
    if(canvas.width !== width || canvas.height !== height) gl.setSize(width,height,false)
    camera.top=pouring?680:340
    camera.updateProjectionMatrix()
  }
  function setPour(value: boolean) {
    pouring=value
    canvas.dataset.pouring=String(value)
    size()
  }
  function finish() {
    if(pouring) {pour(duration);setPour(false)}
  }
  const draw=(now:number)=>{
    frame=0
    if(!visible || lost)return
    const blend = reduced.matches ? 1 : 1-Math.exp(-Math.min(64,now-last)/78)
    last=now
    angle+=(target-angle)*blend
    y+=(aim-y)*blend
    const elapsed = reduced.matches ? duration : Math.max(0,(now-begin)/1000)
    if(elapsed>=duration)finish()
    const tilt=pouring?pour(elapsed):1
    cup.rotation.set(.146+.012*tilt+y*.5, -.056+angle,.135*tilt,'ZXY')
    gl.render(stage,camera)
    if(pouring||Math.abs(angle-target)+Math.abs(y-aim)>.0005)start()
  }
  const start=()=>{if(!frame&&visible&&!lost)frame=requestAnimationFrame(draw)}
  const resize = new ResizeObserver(()=>{
    size()
    start()
  })
  const observer = new IntersectionObserver(([entry])=>{
    visible=!!entry?.isIntersecting
    if(visible)start()
  })
  const down=(e:PointerEvent)=>{
    if(!e.isPrimary||e.button!==0)return
    finish()
    start()
    pointer=e.pointerId
    drag=e.clientX
    canvas.setPointerCapture(pointer)
  }
  const move=(e:PointerEvent)=>{
    if(pointer!==e.pointerId)return
    target+=(e.clientX-drag)*6/canvas.clientWidth
    drag=e.clientX
    aim=Math.max(-.14,Math.min(.14,(e.clientY-canvas.getBoundingClientRect().top)/canvas.clientHeight*.4-.2))
    start()
  }
  const end=(e:PointerEvent)=>{
    if(pointer===e.pointerId){pointer=undefined;aim=0;start()}
  }
  const reset=()=>{
    target=0;aim=0
    if(!reduced.matches) {
      begin=performance.now()
      setPour(true)
    }
    start()
  }
  const key=(e:KeyboardEvent)=>{
    if(e.key==='Home'||e.key==='Enter')reset()
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      finish()
      target+=e.key==='ArrowLeft'?-.6:.6
      start()
    }else return
    e.preventDefault()
  }
  const loss=()=>{lost=true; canvas.style.opacity='0'}
  const events = new AbortController()
  const opts={signal:events.signal}
  canvas.addEventListener('pointerdown',down,opts)
  canvas.addEventListener('pointermove',move,opts)
  canvas.addEventListener('lostpointercapture',end,opts)
  canvas.addEventListener('dblclick',reset,opts)
  canvas.addEventListener('keydown',key,opts)
  canvas.addEventListener('webglcontextlost',loss,opts)
  resize.observe(canvas)
  observer.observe(canvas)
  visible=true
  begin=performance.now()
  setPour(!reduced.matches)
  if(!pouring)pour(duration)
  draw(begin)
  onReady()
  return ()=>{
    events.abort()
    observer.disconnect()
    resize.disconnect()
    cancelAnimationFrame(frame)
    stage.traverse(obj=>{
      if(obj instanceof Mesh){
        obj.geometry.dispose()
        obj.material.map?.dispose()
        obj.material.dispose()
      }
    })
    gl.dispose()
  }
}
