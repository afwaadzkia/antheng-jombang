import { stopIds, stopPoses, type StopId } from '../tour/path.ts'
import grid from './grid.json' with { type: 'json' }

export interface Position { x: number; z: number; yaw: number; pitch: number }

export const stations = stopIds.map((id) => {
  const { position, yaw, pitch } = stopPoses[id]
  const pose: Position = { x: position[0], z: position[2], yaw, pitch }
  // Beri ruang untuk meja, layar laptop dan konter di bingkai tegak Jelajah.
  if (id === 'pintu') Object.assign(pose, { x: 1.4, z: 4.1, yaw: -124, pitch: -5 })
  if (id === 'indoor') Object.assign(pose, { x: -20.76, z: -22.73, yaw: -128, pitch: -13 })
  if (id === 'selasar') Object.assign(pose, { x: -15.88, z: -19.25, yaw: -55, pitch: -11 })
  if (id === 'teras') Object.assign(pose, { yaw: -22, pitch: -8 })
  if (id === 'halaman') Object.assign(pose, { yaw: -23, pitch: -8 })
  if (id === 'teras-belakang') Object.assign(pose, { yaw: -23, pitch: -9 })
  if (id === 'kasir') Object.assign(pose, { yaw: -185, pitch: -3 })
  return { id, pose }
})

export function canStand(x: number, z: number) {
  const row = grid.rows[Math.floor((z - grid.z0) / grid.step)]
  if (!row) return false
  const column = Math.floor((x - grid.x0) / grid.step)
  for (let i = 0; i < row.length; i += 2) {
    if (column >= row[i]! && column < row[i + 1]!) return true
  }
  return false
}

export function floorY(x: number, z: number): number {
  if (z > 0) return -.04
  if (z >= -11) return 0
  if (x >= -13 && z < -25) return -.36
  if (x <= -11.85 && x > -14.8 && z > -12.93) {
    // Tangga serong. Haluskan pergantian tinggi agar kamera tidak meloncat.
    return -.48 * Math.min(1, Math.max(0, (-z - 11.18 - (x + 14.25) * .57) / .85))
  }
  return -.48
}

export function move(p: Position, forward: number, right: number) {
  const rad = p.yaw * Math.PI / 180
  const steps = Math.max(1, Math.ceil(Math.hypot(forward, right) / .045))
  const dx = (Math.cos(rad) * forward - Math.sin(rad) * right) / steps
  const dz = (Math.sin(rad) * forward + Math.cos(rad) * right) / steps
  for (let i = 0; i < steps; i++) {
    if (canStand(p.x + dx, p.z)) p.x += dx
    if (canStand(p.x, p.z + dz)) p.z += dz
  }
}

export function nearestStation(x: number, z: number): StopId {
  let best = stations[0]!
  let dist = Infinity
  for (const station of stations) {
    const d = Math.hypot(x - station.pose.x, z - station.pose.z)
    if (d < dist) {
      best = station
      dist = d
    }
  }
  return best.id
}

// Dekatkan tombol ke posisi proyeksi sambil menyisakan ruang sentuh ketika denah diputar.
export function spreadPins(points: { x: number; y: number; visible: boolean }[], width: number, height: number) {
  const active = points.filter((p) => p.visible)
  const short = height <= 530
  for (let n = 0; n < 24; n++) {
    for (let i = 0; i < active.length; i++) {
      const a = active[i]!
      for (let j = 0; j < i; j++) {
        const b = active[j]!
        const dx = a.x - b.x
        const dy = a.y - b.y
        const distance = Math.hypot(dx, dy)
        if (distance >= 49) continue
        const push = (49 - distance) / 2
        const x = distance ? dx / distance * push : push
        const y = distance ? dy / distance * push : 0
        a.x += x
        b.x -= x
        a.y += y
        b.y -= y
      }
      const besideControls = !short && Math.abs(a.y - height * .39) < 104
      a.x = Math.max(26, Math.min(a.x, width - (besideControls ? Math.max(88, width * .032 + 75) : 26)))
      const top = short && a.x > width - 190 ? 132 : 91
      a.y = Math.max(top, Math.min(a.y, height - (short ? 64 : 173)))
    }
  }
}
