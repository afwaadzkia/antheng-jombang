import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { canStand } from '../../src/features/visit/navigation.ts'
import { destinations, walkPose } from '../../src/features/tour/destinations.ts'
import { poseAt, stopIds } from '../../src/features/tour/path.ts'
import { catalog } from '../../src/content/demo/katalog-menu.ts'
import { menu } from '../../src/content/site.ts'

test('buku dan katalog menyajikan pasangan nama dan harga yang sama', () => {
  for (const { items } of menu) {
    for (const [name, price] of items) {
      assert.ok(catalog.some(item => item.name === name && item.price === price), name)
    }
  }
})

test('dari selasar ke rak album, kedua lintasan bebas dari benturan', () => {
  const indoor = destinations.find(d => d.id === 'indoor')!
  assert.equal(indoor.stop, stopIds.length)
  for (let frame = 0; frame <= 480; frame++) {
    const t = frame / 480
    for (const pose of [walkPose(indoor, t), poseAt(indoor.stop - 1 + t)]) {
      const [x, , z] = pose.position
      if (x < -16.13) assert.ok(canStand(x, z), 'posisi ' + [x, z].join(', '))
    }
  }
})

test('GLB Sela mencakup elemen indoor dan tetap mendukung denah lama', () => {
  const buf = readFileSync(new URL('../../src/assets/site/antheng-sela.glb', import.meta.url))
  assert.ok(buf.length <= 3_000_000)
  assert.equal(buf.readUInt32LE(8), buf.length)
  const json = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)))
  const names = new Set(json.nodes.map((n: { name: string }) => n.name))
  for (const name of ['AREA_A', 'AREA_B', 'HIT_A', 'HIT_B', 'LANDMARK_CASHIER', 'ROOF_MAIN',
    'Kabinet_album', 'Kursi_kobalt', 'Bangku_sandar', 'Meja_bersama', 'Woofer_biru', 'Rel_lampu_sorot']) {
    assert.ok(names.has(name), name)
  }
  assert.ok(!names.has('Interior_opsional_U11'))
})


test('semua jalur dari denah dan rute gulir melewati celah perabot dan tiang', () => {
  for (let i = 0; i <= 800; i++) {
    const t = i / 800
    for (const d of destinations) {
      const [x, , z] = walkPose(d, t).position
      assert.ok(canStand(x, z), d.id + ' ' + [x, z].join(', '))
    }
    for (let index = 1; index < stopIds.length; index++) {
      const [x, , z] = poseAt(index + t).position
      assert.ok(canStand(x, z), 'gulir ' + index + ' ' + [x, z].join(', '))
    }
  }
})

test('halaman, meja roster dan atap teras ada pada GLB web', () => {
  const buf = readFileSync(new URL('../../src/assets/site/antheng-sela.glb', import.meta.url))
  const data = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)))
  const names: string[] = data.nodes.map((n: { name: string }) => n.name)
  for (const id of ['warkopantheng', 'Dinding_bergelombang', 'Spandek_teras', 'Meja_roster', 'Dingklik_galvanis', 'Reng_kanopi']) {
    assert.ok(names.includes(id), id)
  }
  assert.ok(!names.includes('Penanda_halaman_tanpa_teks'))
})
