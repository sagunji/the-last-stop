// Stations along one eastbound route, in metres. The controllers use coordinates
// local to each stop. At a handoff both the cast and the camera stay in place.
import { clamp, dt } from './physics.js'
import { advanceMotion } from './motion.js'
import { ease, start } from './outings.js'
export const pond = [11.84, 0, 0.55]
export const siding = [19.04, 0.05, 0]
export const line = pond.map((v, i) => v + siding[i])
const mix = (a, b, u) => a + (b - a) * u
// Short acceleration and braking without slowing the middle of the walk.
function travel(t, d, r = 0.18) {
  const u = clamp(t / d)
  if (u < r) return (u * u) / (2 * r * (1 - r))
  if (u > 1 - r) return 1 - (1 - u) ** 2 / (2 * r * (1 - r))
  return (u - r / 2) / (1 - r)
}
export function afterExpress(m, p, arthur) {
  const s = start(1)
  s.stage = 'gust'
  s.m = m
  s.p.x = p.x - pond[0]
  s.p.z = p.z - pond[2]
  s.approach = { x: s.p.x, z: s.p.z, ax: arthur.x - pond[0], az: arthur.z - pond[2] }
  return s
}
export function inTransit(s) {
  return s.stage === 'gust' || s.stage === 'board'
}
export function walk(s, fx) {
  const { p, m, stage } = s,
    x = p.x,
    y = p.y,
    z = p.z
  s.age += dt
  s.t += dt
  s.wave += dt
  let event = '',
    heading = 1.42
  const u = s.age
  if (stage === 'gust') {
    const start = s.approach
    if (u >= 0.61 && u - dt < 0.61) fx('gust')
    p.z = mix(start.z, 0, ease((u - 0.57) / 0.94))
    p.x = mix(start.x, 0, travel(u - 1, 3.48))
    heading = u < 0.62 ? -1.22 : u < 1.26 ? 0.31 : 1.44
    if (u >= 4.61) {
      s.stage = 'bank'
      s.age = 0
    }
  } else {
    const launch = 2.46,
      land = launch + 0.59
    if (u >= 3.96 && u - dt < 3.96) fx('tap')
    if (u < launch) {
      p.x = mix(12.164, 16.51, travel(u - 0.28, launch - 0.28, 0.13))
      p.z = mix(0.13, 0.27, ease(u))
    } else if (u < land) {
      if (p.ground) event = 'jump'
      p.ground = false
      const v = (u - launch) / (land - launch)
      p.x = mix(16.51, 17.84, v)
      p.y = 0.05 + 0.36 * v + 2.44 * v * (1 - v)
      p.z = 0.27 * (1 - v)
    } else {
      if (!p.ground) event = 'land'
      p.ground = true
      p.y = 0.41
      p.z = 0
      p.x = mix(17.84, siding[0], travel(u - land, 0.81))
      if (u > 3.85) heading = -1.08
      if (u >= 4.68) {
        const ride = start(2)
        ride.m = m
        ride.heading = heading
        ride.t = s.t
        return ride
      }
    }
  }
  if (event) fx(event)
  p.vy = p.ground ? 0 : (p.y - y) / dt
  const distance = p.ground ? Math.hypot(p.x - x, p.z - z) : 0
  s.heading = heading
  if (advanceMotion(m, p, heading, event, distance, u < 1 ? -0.28 : -0.07, false)) fx('step')
  return s
}
export function companion(s) {
  const u = s.age
  if (s.stage === 'gust') {
    const a = s.approach
    const progress = travel(u - 1.14, 3.44)
    const speed = ease((u - 0.84) / 0.64) * (1 - ease((u - 4.04) / 0.56))
    return {
      x: mix(a.ax, -0.94, progress),
      y: 0,
      z: mix(a.az, 0, ease((u - 0.72) / 1.07)),
      angle:
        3.06 - 2.27 * ease(u / 0.56) + 0.69 * ease((u - 0.75) / 0.92) - 0.43 * ease((u - 4) / 0.58),
      speed,
      wave: u - 0.16,
      look: 0.28 - 0.52 * ease((u - 0.36) / 0.45) + 0.57 * ease((u - 2.93) / 1.52),
    }
  }
  if (s.stage === 'board') {
    const progress = travel(u - 0.97, 3.55)
    return {
      x: mix(12.91, siding[0] - 1.56, progress),
      y: 0.05 + 0.36 * ease((u - 3.57) / 0.51),
      z: -0.41 * ease(u / 0.8) * (1 - ease((u - 3.54) / 0.92)),
      angle: -0.51 + 1.97 * ease(u / 0.92) - 0.48 * ease((u - 4) / 0.61),
      speed: ease((u - 0.83) / 0.57) * (1 - ease((u - 4.01) / 0.61)),
      wave: 5,
      look: 0.34 - 0.12 * ease(u),
    }
  }
}
export function duskAt(s) {
  if (!s) return 0
  if (s.id >= 2) return 1
  if (s.stage === 'board') return 0.46 + 0.54 * ease(s.age / 4.5)
  if (s.stage === 'home') return 0.35 + 0.11 * ease(s.age / 2)
  if (['catch', 'arms', 'got', 'cap', 'log', 'up'].includes(s.stage)) return 0.35
  return 0.35 * ease(s.drift / 4.65)
}
