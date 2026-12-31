import { CylinderGeometry, Group, Mesh, MeshPhongMaterial, SphereGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const clamp = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (x: number) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
export const duration = 3.65

/** Tetesan mengikuti lintasan balistik. Besar permukaan menyesuaikan diameter badan gelas. */
export function pourInto(glass: Group, body: Mesh, surface: Mesh, lid: Group) {
  const stream = new Mesh(new CylinderGeometry(1, 1, 1, 28, 54, true),
    new MeshPhongMaterial({color:0xd89157,specular:0xffedd2,shininess:68}))
  const pos = stream.geometry.getAttribute('position')
  const origin = pos.clone()
  const head = body.geometry.getAttribute('position')
  const base = head.clone()
  const ice = new MeshPhongMaterial({color:0xffedd6, transparent:true,opacity:.47,shininess:115,
    specular:0xffffff,depthWrite:false})
  const cubes = Array.from({length:8}, (_,i)=>{
    const k = 32+6*Math.cos(i*71)
    const cube = new Mesh(new RoundedBoxGeometry(k,k*.88,k*.98,2,5),ice)
    cube.renderOrder=1
    return cube
  })
  const splash = new Group()
  const drops=Array.from({length:22},(_,i)=>{
    const drop = new Mesh(new SphereGeometry(1,9,6),stream.material)
    const s=1.05+(i%4)*.56
    drop.scale.set(s,s*1.55,s)
    return drop
  })
  splash.add(...drops)
  glass.add(stream,splash,...cubes)
  stream.frustumCulled=false
  return (seconds:number)=>{
    const t = Math.min(duration, seconds)
    const filling = smooth((t-.33)/2.34)
    const tilt = smooth((t-3.04)/.61)
    const level = -121+227*filling
    const r = 89+29*filling
    const flow = smooth((t-.12)/.18)*(1-smooth((t-2.24)/.34))
    const turbulence = smooth((t-.34)/.3)*(1-smooth((t-2.42)/.42))
    const wobble = turbulence*Math.sin(16*t)
    // Leher aliran menyempit sedikit saat jatuh.
    const y0 = 388-(388-level+12)*smooth((t-.12)/.28)
    const y1 = 388-(388-level+12)*smooth((t-2.36)/.28)
    stream.visible = t>.12 && t<2.63
    if (stream.visible) {
      for(let i=0;i<pos.count;i++){
        const v=origin.getY(i)+.5
        const y=y0+(y1-y0)*v
        const wave=t*29+y*.118
        const width=(10+y*.01+Math.sin(wave)*.85+Math.sin(wave*.52))*(.34+.66*flow)
        pos.setXYZ(i,origin.getX(i)*width+1.8*Math.sin(.45*wave),y,origin.getZ(i)*width+1.2*Math.sin(wave))
      }
      pos.needsUpdate=true
      stream.geometry.computeVertexNormals()
    }
    splash.visible=turbulence>0
    if(splash.visible) drops.forEach((d,i)=>{
      const u=(t*(2.5+i%3*.35)+i*.413)%1
      const dist=11+(40+24*Math.sin(i*51))*u
      d.position.set(Math.sin(i*9.5)*dist, level+u*(1-u)*(110+(i%5)*19)*turbulence-3,Math.cos(i*9.5)*dist)
    })
    cubes.forEach((c,i)=>{
      const a=i*Math.PI/4+turbulence*.15*Math.cos(t*4+i)
      c.visible=t<2.91
      const radius=(i%2 ? .69 : .43)*r
      const float= Math.max(-116,level-3) + 6*turbulence*Math.sin(i*4+t*8)-smooth((t-2.44)/.46)*36
      c.position.set(Math.sin(a)*radius,float,Math.cos(a)*radius)
      c.rotation.set(.12*i+turbulence*.35*Math.cos(t*4+i),a,.44*Math.sin(i+4*t))
    })
    for(let i=0;i<head.count;i++){
      const h=base.getY(i)
      const u=clamp((h+128)/235)
      const w=u*u*(Math.sin(6*base.getX(i)/118+11*t)+Math.cos(6*base.getZ(i)/118+7*t))*turbulence*1.6
      const mul=(89+29*filling)/(118)
      const scale=1+(mul-1)*u
      head.setXYZ(i,base.getX(i)*scale,h-(1-filling)*235*u+w,base.getZ(i)*scale)
    }
    head.needsUpdate=true
    surface.position.y=level-106+wobble*.65
    surface.scale.set(r/118,1,r/118)
    surface.rotation.z=wobble*.009
    const cap=smooth((t-2.64)/.52)
    lid.visible=t>2.63
    lid.position.y=324*(1-cap)+Math.sin(clamp((t-3.16)/.21)*Math.PI)*2
    return tilt
  }
}
