// Meter dan detik. Jalur berbelok di belakang tiang terakhir, lalu mengikuti sisi dalam tali.
const startX = -10.1, laneX = -14.67
const startZ = -8.96, radius = .76
const straight = startX - laneX - radius
const arc = Math.PI * radius / 2
const speed = 1.06, ramp = .56
const service = 5.8, rest = 3.6
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (x: number) => {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}

function along(distance: number) {
  if (distance < straight) return { x: startX - distance, z: startZ, turn: -Math.PI/2 }
  const angle = Math.min(Math.PI/2, (distance - straight) / radius)
  return {
    x: laneX + radius * (1 - Math.sin(angle)),
    z: startZ + radius * (1 - Math.cos(angle)) + Math.max(0, distance - straight - arc),
    turn: angle - Math.PI/2,
  }
}

// Percepatan dan perlambatan simetris. Langkah dihitung dari jarak, bukan laju layar.
function travel(t: number, duration: number, length: number) {
  const remaining = duration - t
  const d = t < ramp ? t*t / (2*ramp) : t - ramp/2
  return remaining < ramp ? length - speed*remaining*remaining / (2*ramp) : speed*d
}

export function counterWalk(seconds: number | null, full = false) {
  const endZ = full ? -6.29 : -5.39
  const length = straight + arc + endZ - startZ - radius
  const duration = length / speed + ramp
  const period = 2 * duration + service + rest
  const cycle = seconds === null ? duration + 2 : (seconds + duration - 2.15) % period
  const back = cycle >= duration + service
  const t = Math.min(duration, back ? cycle - duration - service : cycle)
  const d = travel(t, duration, length)
  const pos = along(back ? length - d : d)
  const pause = cycle - duration
  const pace = ease(Math.min(t, duration - t)/ramp)
  const turnAtCounter = -1.49*ease((pause + .43)/.94)
    - (Math.PI - 1.49)*ease((pause - service + .83)/.83)
  const turnAtEnd = Math.PI*ease((cycle - period + 1.38)/1.20)
  return { ...pos, turn: pos.turn + turnAtCounter + turnAtEnd, pace, distance: d }
}

// Kaki menapak selama 56% siklus. Kaki yang bebas terangkat saat melangkah.
export function legPose(phase: number, pace: number, drop: number) {
  if (!pace) return { thigh: 0, shin: 0, foot: 0 }
  const u = phase - Math.floor(phase)
  const stride = 1.08
  const swing = clamp((u - .56)/.44)
  const z = stride * (.28 - u + ease(swing)) * pace
  const lift = .102 * Math.sin(Math.PI*swing)**2 * pace
  const hipToFoot = .78 - drop - lift
  const bend = Math.acos(clamp(Math.hypot(hipToFoot,z)/.78))
  const axis = Math.atan2(z, hipToFoot)
  return {
    thigh: axis + bend,
    shin: axis - bend,
    foot: (.19*Math.exp(-((u-.58)**2)/.008) - .13*Math.exp(-((u-.92)**2)/.004))*pace,
  }
}

export function strideAt(distance: number, pace: number) {
  const phase = distance / 1.08
  const swing = Math.cos(2 * Math.PI * (phase - .03))
  const drop = (.014 + .052*swing*swing)*pace
  return {
    left: legPose(phase, pace, drop),
    right: legPose(phase + .5, pace, drop),
    drop, swing: swing*pace, sway: Math.sin(2*Math.PI*phase)*pace,
  }
}
