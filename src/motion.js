import { clamp, dt } from './physics.js'
const { sin, cos, PI, exp } = Math
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const mix = (a, b, speed) => a + (b - a) * (1 - exp(-dt * speed))
const cycle = 0.64,
  stance = 0.305
// Local travel cancels the forward speed of the body during each planted step.
// A cubic on the return stroke matches velocity at both ends.
export function stride(phase) {
  const f = phase - Math.floor(phase)
  const u = clamp((f - stance) / (1 - stance))
  return {
    z: cycle * (stance * 0.5 - f + ease(u)),
    lift: sin(PI * u) ** 2,
    roll: sin(2 * PI * u) * 0.38,
  }
}
export function motionState(yaw = 0.34) {
  return {
    yaw,
    turn: 0,
    travel: 0,
    pace: 0,
    air: 0,
    compress: 0,
    recoil: 0,
    sway: 0,
    pendulum: 0,
    tail: 0.19,
    wind: 0,
    look: 0,
  }
}
function spring(o, key, velocity, goal, k, damping) {
  o[velocity] += (k * (goal - o[key]) - damping * o[velocity]) * dt
  o[key] += o[velocity] * dt
}
// All secondary motion advances on the same clock as collision, even between renders.
export function advanceMotion(m, p, heading, event, distance, look, resting) {
  const speed = clamp(distance / dt / 2.62)
  const error = Math.atan2(sin(heading - m.yaw), cos(heading - m.yaw))
  m.turn = mix(m.turn, clamp(error * 15, -12, 12), 32)
  m.yaw += m.turn * dt
  m.look = mix(m.look, look, 8)
  const old = m.travel
  // At a walk shorten the stride rather than playing a run in slow motion.
  const lengthScale = 0.64 + 0.36 * speed
  if (p.ground) m.travel += distance / (cycle * lengthScale)
  const footfall = p.ground && Math.floor(2 * m.travel) > Math.floor(2 * old)
  m.pace = mix(m.pace, p.ground ? lengthScale * clamp(speed * 3) : 0, 21)
  m.air = mix(m.air, !p.ground && !resting ? 1 : 0, p.ground ? 28 : 17)
  if (event === 'jump' || event === 'boost') {
    m.recoil = 0.42
    m.pendulum = -4.7
  }
  if (event === 'land') {
    m.recoil = -1.19
    m.pendulum = 6.3
  }
  if (footfall) m.pendulum += 0.59
  spring(m, 'compress', 'recoil', resting ? -0.029 : 0, 345, 22)
  spring(m, 'sway', 'pendulum', -0.19 * speed + 0.055 * sin(m.travel * 4 * PI) * m.pace, 175, 12)
  spring(m, 'tail', 'wind', 0.17 + 0.63 * speed + 0.23 * m.air - 0.035 * p.vy, 61, 9)
  return footfall
}
