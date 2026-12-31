import { clamp01, poseAt, type Pose } from './path.ts'

export interface Direction {
  yaw: number
  pitch: number
}

export type CameraPose = Pose & { panorama?: number }
export const forward: Direction = { yaw: 0, pitch: 0 }

/** Yaw tetap kontinu saat melewati 360°. Pitch dibatasi sebelum kamera terbalik. */
export function pan(view: Direction, yaw: number, pitch: number): Direction {
  return {
    yaw: view.yaw + yaw,
    pitch: Math.max(-76, Math.min(76, view.pitch + pitch)),
  }
}

export const bearing = (yaw: number) => ((Math.round(yaw) % 360) + 360) % 360

// Selisih sudut terpendek agar reset tidak memutar ulang semua putaran sebelumnya.
export function returnYaw(yaw: number) {
  return Math.round(yaw / 360) * 360
}

export function dragAngles(dx: number, dy: number, width: number, height: number): Direction {
  const sensitivity = 140 / Math.max(300, Math.min(width, height))
  return { yaw: -dx * sensitivity, pitch: dy * sensitivity * .8 }
}

export function lookPose(stop: number, view: Direction, blend: number): CameraPose {
  const base = poseAt(stop)
  return {
    ...base,
    yaw: base.yaw + view.yaw,
    pitch: base.pitch + view.pitch,
    panorama: clamp01(blend),
  }
}

// Sudut pandang lebih lebar di ponsel agar sisi kiri dan kanan ruangan tetap terlihat.
export function verticalFov(width: number, height: number) {
  return 82 - 26 * clamp01((width / height - .6) / 1.5)
}
