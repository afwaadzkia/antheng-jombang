import test from 'node:test'
import assert from 'node:assert/strict'
import { canStand, floorY, move, spreadPins, stations } from '../../src/features/visit/navigation.ts'

test('delapan titik bisa dicapai dengan berjalan dari pintu, tanpa berpindah lewat tombol', () => {
  const key = (x: number, z: number) => (z + 320) * 512 + (x + 260)
  const first = stations[0]!.pose
  const queue = [[Math.floor(first.x*10), Math.floor(first.z*10)] as const]
  const reached = new Set<number>()
  for (const [x,z] of queue) {
    if (reached.has(key(x,z)) || !canStand((x+.5)/10, (z+.5)/10)) continue
    reached.add(key(x,z))
    queue.push([x+1,z], [x-1,z], [x,z+1], [x,z-1])
  }
  assert.equal(stations.length, 8)
  for (const { id, pose } of stations) {
    assert.ok(canStand(pose.x, pose.z), id)
    assert.ok(reached.has(key(Math.floor(pose.x*10), Math.floor(pose.z*10))), id)
  }
})

test('gerak maju melewati pintu dan tidak dapat menerobos pagar, dapur atau keluar tapak', () => {
  const person = { ...stations[0]!.pose }
  move(person, 9, 0)
  assert.ok(person.z < -3 && person.x < -3)
  const fence = { ...person, x: 3.5, z: .45, yaw: -90 }
  move(fence, 12, 0)
  assert.ok(fence.z > 0)
  assert.equal(canStand(-20,-7), false)
  assert.equal(canStand(-1,7), false)
  assert.ok(floorY(-13.6,-12.1) < 0)
  assert.equal(floorY(-13.6,-13), -.48)
  assert.equal(floorY(2,-7), 0)
})

test('nomor berdekatan di layar kecil mendapat ruang sentuh terpisah', () => {
  const points = [[89,370],[110,382],[158,406],[188,380],[251,426],[286,470],[277,429],[301,402]].map(([x,y]) => ({x:x!, y:y!, visible:true}))
  spreadPins(points, 390, 844)
  for (const [i,a] of points.entries()) {
    for (const b of points.slice(i+1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 44)
  }
})
