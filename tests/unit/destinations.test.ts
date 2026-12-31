import test from 'node:test'
import assert from 'node:assert/strict'
import { destinations, walkPose, zoneAt } from '../../src/features/tour/destinations.ts'
import { stopPoses, type Vec3 } from '../../src/features/tour/path.ts'

test('klik pada setiap titik tetap mengenai tujuan saat kamera diputar', () => {
  for (const zone of destinations) {
    for (const origin of [[22, 41, -55], [-38, 24, -7], [34, 28, 23]] as Vec3[]) {
      const direction = zone.point.map((n, i) => n - origin[i]!) as Vec3
      assert.equal(zoneAt(destinations, origin, direction), zone.id)
    }
  }
  assert.equal(zoneAt(destinations, [45, 1, 40], [0, -1, 0]), null)
})

test('jalur mulai di pintu dan berakhir tepat di posisi foto tujuan', () => {
  for (const destination of destinations) {
    for (const t of [0, 1]) {
      const at = walkPose(destination, t)
      const expected = t === 0 ? stopPoses.pintu : stopPoses[destination.id]
      at.position.forEach((n, i) => assert.ok(Math.abs(n - expected.position[i]!) < 1e-6))
      assert.ok(Math.abs(at.pitch - expected.pitch) < 1e-6 && Math.abs(at.yaw - expected.yaw) < 1e-6)
      assert.ok(Math.abs(at.fov - expected.fov) < 1e-6)
    }
  }
})

test('kamera bergerak kontinu setinggi mata dan tidak memotong deret tiang', () => {
  for (const destination of destinations) {
    let prev = walkPose(destination, 0)
    const frames = Math.ceil(destination.duration * .06)
    for (let frame = 1; frame <= frames; frame++) {
      const pose = walkPose(destination, frame / frames)
      const [x, y, z] = pose.position
      assert.ok(y > .9 && y < 1.85)
      assert.ok(Math.hypot(...pose.position.map((n, i) => n - prev.position[i]!)) < .25)
      assert.ok(Math.abs(pose.yaw - prev.yaw) < 4, destination.label)
      for (const post of [13.7, 15.8, 17.9, 20, 22.3, 24.3, 26.6, 28.8]) {
        assert.ok(Math.hypot(x + 13.4, z + post) > .35, destination.label + ' dekat tiang ' + post)
      }
      prev = pose
    }
  }
})
