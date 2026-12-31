import { clamp01, corner, parking, makeTrack, sample, stopIds, stopPoses, via, type Pose, type Vec3, type Via } from './path.ts'

export type DestinationId = 'teras' | 'kasir' | 'halaman' | 'teras-belakang' | 'selasar' | 'indoor'

export interface WalkZone {
  id: DestinationId
  point: Vec3
  bounds: [number, number, number, number]
}

// Koordinat dunia glTF. HIT_B mencakup tiga area yang terpisah.
// Bidang setinggi meja juga menangkap klik di sela kursi dan di jalur masuk.
function destination(id: DestinationId, label: string, point: Vec3, bounds: WalkZone['bounds'],
  duration: number, waypoints: Via[]) {
  return {
    id, label, point, bounds, duration, stop: stopIds.indexOf(id) + 1,
    route: makeTrack([stopPoses.pintu, parking, stopPoses.masuk, ...waypoints, stopPoses[id]]),
  }
}

// Jalur langsung tidak perlu berputar ke arah meja yang dilewati.
const aisle = [via(-3.7, 1.55, -2.7, -138), via(-5.5, 1.55, -5.35, -152)]
const stairs = [
  ...aisle, via(-7.6, 1.55, -6, -143), via(-10, 1.6, -9.2, -131, -8),
  via(-13.4, 1.5, -11.7, -113, -9), via(-14.97, 1.2, -14.1, -86, -5),
]
const courtyard = [...stairs, via(-14.95, 1.15, -15.82, -70, -5), via(-13.7, 1.15, -16.81, -60, -5)]

export const destinations = [
  destination('teras', 'Teras depan', [5, .72, -6.1], [-3.6, 12.6, -10.9, -1.1], 3000,
    [via(-3.7, 1.55, -2.7, -128), via(-5.6, 1.55, -5.4, -82)]),
  destination('kasir', 'Kasir', [-14.1, .92, -5.8], [-18.5, -8, -10.8, -1.1], 3050,
    [...aisle, via(-7.6, 1.55, -6, -172)]),
  destination('halaman', 'Halaman tengah', [0, .25, -18], [-12.9, 12.6, -24.9, -10.9], 4680,
    [...courtyard, via(-12.7, 1.15, -17.3, -28, -5)]),
  destination('teras-belakang', 'Teras belakang', [2, .25, -28.1], [-12.9, 12.6, -31.5, -24.9], 6050,
    [...courtyard, via(-12.55, 1.16, -17.25, -60), via(-12.2, 1.2, -18.46, -84), via(-12.2, 1.2, -21, -91),
      ...corner]),
  destination('selasar', 'Selasar', [-16.6, .25, -21], [-18.6, -12.9, -31.5, -12], 4800,
    [...stairs, via(-15.35, 1.19, -16.7, -98)]),
  destination('indoor', 'Ruang dalam', [-22.1, .3, -25.4], [-25.5, -18.75, -31, -13.3], 7350,
    [...stairs, via(-15.35, 1.19, -16.7, -98), stopPoses.selasar, via(-16.2, 1.1, -22.6, -150),
      via(-19, 1.12, -22.8, -168), via(-20.1, 1.1, -22.85, -140)]),
]

export type Destination = typeof destinations[number]

// Laju hampir tetap di tengah lintasan. Percepatan dan perlambatan hanya di kedua ujung.
export function walkPose(destination: Destination, fraction: number): Pose {
  const t = clamp01(fraction)
  const edge = Math.min(t, 1 - t)
  const speed = .14
  const distance = (edge < speed ? edge * edge / (2 * speed) : edge - speed / 2) / (1 - speed)
  const s = t < .5 ? distance : 1 - distance
  const [x, y, z, yaw, pitch] = sample(destination.route, s)
  const sway = Math.sin(Math.PI * t) ** 2 * Math.sin(t * destination.duration * .011) * .018
  const fov = stopPoses.pintu.fov + (stopPoses[destination.id].fov - stopPoses.pintu.fov) * s
  return { position: [x!, y! + sway, z!], yaw: yaw!, pitch: pitch!, fov }
}

// Proyeksi sinar kamera ke setiap bidang, tetap tepat setelah maket diputar atau diperbesar.
export function zoneAt(zones: readonly WalkZone[], origin: Vec3, direction: Vec3) {
  if (direction[1] >= 0) return null
  let closest = Infinity
  let result: DestinationId | null = null
  for (const zone of zones) {
    const distance = (zone.point[1] - origin[1]) / direction[1]
    const x = origin[0] + distance * direction[0]
    const z = origin[2] + distance * direction[2]
    const [left, right, back, front] = zone.bounds
    if (distance >= 0 && distance < closest && left <= x && x <= right && back <= z && z <= front) {
      closest = distance
      result = zone.id
    }
  }
  return result
}
