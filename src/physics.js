// Metres, seconds, Y up. The station's playable surfaces are rectangular.
export const dt = 1 / 120,
  radius = 0.136
export const platforms = [
  // x, z, width, depth, top, style
  [-5.95, -0.72, 0.95, 0.99, 0.39, 'parcel'],
  [-4.83, -0.77, 1.07, 0.95, 0.79, 'luggage'],
  [-0.39, -0.14, 1.22, 1.54, 1.18, 'awning'],
  [1.24, -0.42, 1.1, 1.47, 1.53, 'awning'],
  [2.98, -0.16, 1.38, 1.64, 1.87, 'bell'],
  [6.6, -0.87, 1.65, 0.52, 0.42, 'bench'],
]
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const near = (p, x, z) => Math.hypot(p.x - x, p.z - z)
export const approach = (a, b, max) => a + clamp(b - a, -max, max)
export const overlaps = (x, z, b, r = radius) =>
  Math.hypot(Math.max(0, Math.abs(b[0] - x) - b[2] / 2), Math.max(0, Math.abs(b[1] - z) - b[3] / 2)) < r
export function below(p) {
  let y = 0
  for (const b of platforms) if (p.y + 0.002 >= b[4] && overlaps(p.x, p.z, b)) y = Math.max(y, b[4])
  return y
}
export function spawn() {
  return {
    x: -4.2,
    y: 0,
    z: 0.52,
    vx: 0,
    vy: 0,
    vz: 0,
    ground: true,
    grace: 0.095,
    buffer: 0,
    boost: 0,
    roof: null,
    brake: false,
    land: 0,
  }
}
function move(p, axis) {
  const v = 'v' + axis
  p[axis] += p[v] * dt
  for (const b of platforms) {
    if (p.y >= b[4] - 0.0001 || !overlaps(p.x, p.z, b)) continue
    const i = axis === 'x' ? 0 : 1,
      j = 1 - i
    const off = Math.max(0, Math.abs(p[i ? 'x' : 'z'] - b[j]) - b[j + 2] / 2)
    const dist = Math.sqrt(Math.max(0, radius * radius - off * off))
    p[axis] = b[i] + Math.sign(p[axis] - b[i]) * (b[i + 2] / 2 + dist)
    p[v] = 0
  }
  const edge = axis === 'x' ? 7.61 : 1.36
  if (Math.abs(p[axis]) > edge) {
    p[axis] = clamp(p[axis], -edge, edge)
    p[v] = 0
  }
}
export function step(p, input, boostReady = false) {
  if (!input.x || input.x < 0 || input.z || input.pressed) p.brake = false
  const length = Math.max(1, Math.hypot(input.x, input.z))
  p.land = Math.max(0, p.land - dt)
  p.buffer = input.pressed ? 0.14 : Math.max(0, p.buffer - dt)
  p.grace = p.ground ? 0.095 : Math.max(0, p.grace - dt)
  let event = ''
  if (p.buffer > 0 && p.grace > 0) {
    p.ground = false
    p.grace = p.buffer = 0
    if (boostReady) {
      p.boost = 0.69
      p.vy = 6.94
      event = 'boost'
    } else {
      const from = input.guide && input.x > 0 && !input.z ? roofAhead(p) : -1
      if (from >= 0) p.roof = platforms[3 + from]
      p.vy = 5.16
      event = 'jump'
    }
  }
  if (p.roof && input.x < 0) p.roof = null
  if (p.roof) {
    // The two rising jumps are both airborne for roughly half a second.
    p.vx = clamp((p.roof[0] - p.x) / 0.12, 0, 3.6)
    p.vz = clamp((p.roof[1] - p.z) / 0.15, -2.2, 2.2)
  } else if (p.boost > 0) {
    p.vx = (-0.39 - p.x) / Math.max(dt, p.boost)
    p.vz = (-0.14 - p.z) / Math.max(dt, p.boost)
    p.boost = Math.max(0, p.boost - dt)
  } else {
    const accel = p.ground ? 24 : 23
    const speed = p.brake ? 0 : input.walk ? 1.03 : 2.62
    p.vx = approach(p.vx, (input.x / length) * speed, accel * dt)
    p.vz = approach(p.vz, (input.z / length) * speed, accel * dt)
  }
  move(p, 'x')
  move(p, 'z')
  if (!input.held && !p.boost && !p.roof && p.vy > 3.85) p.vy = 3.85
  const floor = below(p)
  p.vy -= (p.vy > 0 ? 17 : 20) * dt
  p.y += p.vy * dt
  if (p.y <= floor) {
    if (!p.ground) {
      event = 'land'
      p.land = 0.19
    }
    if (p.roof || p.boost > 0) {
      p.vx = p.vz = 0
      p.brake = input.x > 0 && !input.z
      p.roof = null
    }
    p.ground = true
    p.vy = 0
    p.y = floor
    p.boost = 0
  } else p.ground = false
  return event
}

// Space anywhere along the left face of POST or beside Arthur calls the boost.
// Include the whole depth of the deck so camera perspective can't hide a miss.
const post = platforms[2]
export function atPost(p) {
  return p.ground && p.y === 0 && p.x >= -2.58 && p.x <= post[0] + post[2] / 2
}

// A rightward roof jump commits to the next landing. Keep a normal vertical
// arc, steer toward the landing in depth, and stop a held key walking Pip off.
export function roofAhead(p) {
  return platforms.slice(2, 4).findIndex((b) => p.y === b[4] && overlaps(p.x, p.z, b))
}
