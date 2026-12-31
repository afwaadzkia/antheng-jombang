import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createViewport, displayScale } from '../../src/features/scene/resolution.ts'

test('tur dan jelajah menargetkan Full HD pada desktop dan ponsel', () => {
  for (const [w, h, dpr] of [[390, 774, 3], [320, 548, 1], [1265, 717, 1], [1920, 900, 1], [812, 320, 2], [1440, 810, 2]] as const) {
    const factor = displayScale(w, h, dpr, 8192)
    assert.ok(Math.floor(factor * Math.min(w, h)) >= 1080)
    assert.ok(Math.floor(factor * Math.max(w, h)) >= 1920)
    assert.ok(factor >= dpr)
  }
  assert.equal(displayScale(3840, 2160, 2, 8192), 1)
  assert.equal(displayScale(1080, 1920, 3, 2048), 2048 / 1920)
})

test('kanvas tidak dialokasikan ulang saat bergerak, ukuran berubah ketika layar diputar', () => {
  let count = 0
  const fit = createViewport({
    capabilities: { maxTextureSize: 8192 },
    getContext: () => ({ getParameter: () => 8192 }),
    setDrawingBufferSize: () => count++,
  } as unknown as Parameters<typeof createViewport>[0])
  for (let i = 0; i < 200; i++) fit(1366, 690, 1)
  assert.equal(count, 1)
  fit(690, 1366, 1)
  assert.equal(count, 2)
  fit(690, 1366, 3)
  assert.equal(count, 3)
})

test('setiap titik di situs memiliki gambar asli 2304 dan panorama 4096', () => {
  const read = (f: string) => readFileSync(new URL('../../src/assets/site/' + f + '.webp', import.meta.url))
  const verify = (name: string, w: number, h: number) => {
    const buffer = read(name)
    assert.equal(buffer.toString('ascii', 8, 12), 'WEBP')
    assert.equal(buffer.toString('ascii', 12, 16), 'VP8 ')
    assert.equal(buffer.readUInt16LE(26) & 16383, w)
    assert.equal(buffer.readUInt16LE(28) & 16383, h)
  }
  for (const n of ['Pintu', 'Masuk', 'Depan', 'Kasir', 'Halaman', 'Teras', 'Selasar', 'Indoor']) {
    const path = ['Pintu', 'Masuk', 'Depan', 'Kasir'].includes(n) ? 'hd' : 'teras'
    verify('hd/' + n + '_Sela2304', 2304, 1728)
    verify(path + '/P_' + n + '_Sela4096', 4096, 2048)
  }
  verify('hd/Latar6144', 6144, 3072)
  verify('hd/Lantai2048', 2048, 2048)
  for (const tree of ['Tajuk', 'Jacaranda']) {
    for (const layer of ['Y0', 'Y1', 'X0', 'X1', 'Z0']) {
      const buffer = read('hd/' + tree + layer)
      assert.equal(buffer.toString('ascii', 12, 16), 'VP8X')
      assert.equal(buffer.readUInt8(20) & 16, 16)
      assert.equal(buffer.readUIntLE(24, 3) + 1, 1024)
      assert.equal(buffer.readUIntLE(27, 3) + 1, 1024)
    }
  }
  for (const name of ['kayu', 'kerikil', 'semen']) {
    for (const type of ['Diffuse', 'nor_gl', 'Rough']) verify('hd/' + name + '-' + type, 1024, 1024)
  }
  for (const i of [0, 1, 2]) verify('hd/cvo-' + i, 2048, 2048)
})
