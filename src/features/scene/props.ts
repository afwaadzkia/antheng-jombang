import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Mesh,
  MeshBasicMaterial, PlaneGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function combine(parts: BufferGeometry[], palette: number[]) {
  for (const [index, shape] of parts.entries()) {
    const hex = palette[index]!
    const color = new Color(hex)
    const count = shape.getAttribute('position').count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) color.toArray(colors, 3 * i)
    shape.setAttribute('color', new BufferAttribute(colors, 3))
  }
  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }))
}

// Titik asal di tengah alas, layar menghadap -Z. Semua detail berbagi satu material.
export function laptop() {
  const parts: BufferGeometry[] = []
  const palette: number[] = []
  const tint = (shape: BufferGeometry, hex: number) => {
    parts.push(shape)
    palette.push(hex)
  }
  const metal = 0x969da1, key = 0x24292e
  tint(new BoxGeometry(.344, .012, .224).translate(0, .006, 0), metal)
  tint(new BoxGeometry(.126, .001, .069).translate(0, .012, -.068), 0x81878b)
  tint(new BoxGeometry(.305, .002, .112).translate(0, .013, .028), 0x55595b)
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 15; col++) {
      if (row === 0 && col > 4 && col < 10 && col !== 7) continue
      const w = row === 0 && col === 7 ? .098 : .018
      tint(new BoxGeometry(w, .003, .016).translate(.020 * (col - 7), .015, .018 * row - .017), key)
    }
  }
  const tilt = .21
  const lid = (w: number, h: number, d: number, x: number, y: number, z: number, color: number) =>
    tint(new BoxGeometry(w, h, d).translate(x, y, z).rotateX(tilt).translate(0, .012, .105), color)
  lid(.344, .218, .007, 0, .109, 0, 0x666d74)
  lid(.340, .215, .002, 0, .109, -.004, 0x17191c)
  lid(.322, .195, .001, 0, .113, -.0055, 0x1a293b)
  lid(.068, .195, .001, -.127, .113, -.0062, 0x30465b)
  // Dokumen terbuka dengan sidebar dan baris berwarna.
  for (let i = 0; i < 12; i++) {
    const y = .196 - .015 * i
    const length = .035 + .072 * (1 + Math.sin(i * 8))
    lid(length, .004, .001, -.066 + length / 2, y, -.007, [0xa4cdc7, 0xe3ab78, 0x7b95b3][i % 3]!)
    if (i % 2 === 0) lid(.045, .005, .001, -.128, y, -.007, 0x879fae)
  }
  return combine(parts, palette)
}

export function coffee() {
  const parts = [
    new CylinderGeometry(.044, .032, .113, 16).translate(0, .0565, 0),
    new CylinderGeometry(.046, .046, .012, 16).translate(0, .119, 0),
    new CylinderGeometry(.041, .037, .043, 16).translate(0, .058, 0),
  ]
  return combine(parts, [0xffe8c6, 0x31251e, 0xa66138])
}

// Letak genggaman terhadap pangkal figur di depan mesin kasir.
export function phone() {
  const body = new BoxGeometry(.079, .154, .011)
  const screen = new BoxGeometry(.071, .141, .002).translate(0, 0, .006)
  const code = new BoxGeometry(.056, .056, .001).translate(0, .022, .008)
  const device = combine([body, screen, code], [0x22252b, 0xc1dfe1, 0x445157])
  device.geometry.rotateX(.12).translate(.334, 1.186, .373)
  return device
}

export function contact() {
  const material = new MeshBasicMaterial({ transparent: true, color: 0x19110e, depthWrite: false })
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 groundUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ngroundUv = uv - 0.5;',
    )
    shader.fragmentShader = 'varying vec2 groundUv;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', 'diffuseColor.a = 0.48 * (1.0 - smoothstep(0.0, 0.49, length(groundUv)));',
    )
  }
  return new Mesh(new PlaneGeometry(.96, .82).rotateX(-Math.PI / 2), material)
}
