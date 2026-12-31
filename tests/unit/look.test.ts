import test from 'node:test'
import assert from 'node:assert/strict'
import { bearing, dragAngles, forward, lookPose, pan, returnYaw, verticalFov } from '../../src/features/tour/look.ts'
import { LAST_STOP, poseAt } from '../../src/features/tour/path.ts'
import { destinations, walkPose } from '../../src/features/tour/destinations.ts'

test('putaran melewati nol di kedua arah tanpa melompat atau membatasi yaw', () => {
  let view = forward
  for (let i = 1; i <= 25; i++) {
    view = pan(view, 45, 0)
    assert.equal(view.yaw, 45 * i)
    assert.equal(bearing(view.yaw), (45 * i) % 360)
  }
  assert.equal(bearing(-721), 359)
  assert.equal(bearing(359.9), 0)
  for (const yaw of [-1090, -355, -181, -5, 0, 180, 359, 905, 1622]) {
    assert.equal(bearing(returnYaw(yaw)), 0)
    assert.ok(Math.abs(yaw - returnYaw(yaw)) <= 180)
  }
})

test('panorama meneruskan arah kamera dan posisi akhir perjalanan ke tiap area', () => {
  for (const stop of destinations) {
    const arrival = walkPose(stop, 1)
    const start = lookPose(stop.stop, forward, 0)
    start.position.forEach((v, i) => assert.ok(Math.abs(v - arrival.position[i]!) < 1e-6))
    assert.ok(Math.abs(start.pitch - arrival.pitch) < 1e-6)
    assert.ok(Math.abs(start.yaw - arrival.yaw) < 1e-6)
    assert.equal(start.panorama, 0)
  }
})

test('di semua titik posisi tetap dan kamera tidak terbalik saat menengadah atau menunduk', () => {
  for (let i = 1; i <= LAST_STOP; i++) {
    const base = poseAt(i)
    for (const amount of [-360, 360]) {
      const pose = lookPose(i, pan(forward, 720, amount), 1)
      assert.deepEqual(pose.position, base.position)
      assert.equal(pose.yaw, base.yaw + 720)
      assert.ok(Math.abs(pose.pitch) < 90 && Math.sign(pose.pitch) === Math.sign(amount))
      assert.equal(pose.panorama, 1)
    }
  }
})

test('kamera mengikuti geseran di ponsel dan desktop dengan sudut pandang adaptif', () => {
  for (const [w, h] of [[390, 760], [1280, 740]] as const) {
    const left = dragAngles(-50, 20, w, h)
    assert.ok(left.yaw > 0 && left.pitch > 0)
    const right = dragAngles(50, -20, w, h)
    assert.equal(right.yaw, -left.yaw)
    assert.equal(right.pitch, -left.pitch)
  }
  assert.equal(verticalFov(360, 800), 82)
  assert.equal(verticalFov(2400, 900), 56)
  assert.ok(verticalFov(390, 760) > verticalFov(1280, 740))
})
