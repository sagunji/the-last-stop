import { approach, clamp, dt } from './physics.js'
import { start, ease } from './outings.js'
import { advanceMotion } from './motion.js'

export const departureNames = ['Last train from Larch', 'The red mitten', 'A perfect fit', 'Both hands']
export const doorX = -0.36
export const seat = [1.94, 1.22, -1.23]
export const stop = 18
export const answerDuration = 7.55
export const farewellDuration = 7.2
// The camera stays on the platform after the last wave. Start from rest
// and keep rolling past the edge of the shot before showing the title.
export function departureDistance(t) {
  const seconds = clamp(t - 0.46, 0, 6.74)
  return 0.58 * seconds ** 2
}
const mix = (a, b, u) => a + (b - a) * u
export function finale(job = 0, from = null) {
  const s = Object.assign(start(7), {
    job,
    stage: ['close', 'hello', 'toys', 'window'][job],
    t: from?.t ?? 0,
    weather: 0,
    season: 8,
    height: 0,
    rings: 0,
    tap: 5,
    auto: false,
    assisted: true,
    engine: job === 3 ? 1 : 0,
    journey: job === 3 ? stop : 0,
    ax: job === 0 ? -6.54 : job === 1 ? -1.44 : 1.02,
    az: job < 2 ? -0.092 : -1.78,
    pace: 0,
    crouch: 0,
    greeting: 5,
    arrival: job ? 5 : 0,
    // A replay aboard the train has already passed Theo's arrival close-up.
    atWindow: job >= 2 ? 5 : 0,
    door: 1,
    done: false,
  })
  const [x, y, z] = job >= 2 ? seat : [job ? doorX : -5.36, 0, 0.29]
  Object.assign(s.p, { x, y, z, ground: true })
  s.m.yaw = job >= 2 ? 0 : 1.1
  return s
}

function enter(s, stage, job = s.job) {
  s.stage = stage
  s.age = 0
  s.job = job
  s.auto = false
}
export function finaleTick(s, k, fx) {
  const { stage, p } = s
  const old = p.x,
    ax = s.ax,
    az = s.az,
    y = p.y,
    grounded = p.ground
  s.age += dt
  s.t += dt
  s.wave += dt
  s.greeting += dt
  s.tap += dt
  if (stage === 'hello' || stage === 'offer' || stage === 'board') s.atWindow += dt
  const t = s.age
  const crossed = (at) => t >= at && t - dt < at
  let yaw = 0.3,
    look = -0.11,
    rest = false
  const board = stage === 'board'
  const together = board && s.assisted
  if (stage === 'close') {
    if (k.action) {
      fx('open')
      s.wave = 0
      enter(s, 'shut')
    }
  } else if (stage === 'shut') {
    if (crossed(0.9)) fx('click')
    if (t > 2.22) enter(s, 'platform')
  } else if (stage === 'platform') {
    const dir = s.auto ? 1 : k.x
    p.vx = approach(p.vx, dir * (k.walk ? 1.12 : 2.32), 19 * dt)
    p.x = clamp(p.x + p.vx * dt, -5.36, doorX)
    yaw = dir < 0 ? -1.35 : 1.35
    s.ax = approach(s.ax, p.x - 1.08, dt * 2.45)
    if (p.x >= doorX) {
      p.vx = 0
      enter(s, 'signal')
    }
  } else if (stage === 'signal') {
    if (k.action) {
      fx('ring')
      s.tap = 0
      s.wave = 0
      if (++s.rings === 2) enter(s, 'arrival')
    }
  } else if (stage === 'arrival') {
    s.arrival = Math.min(5, t)
    yaw = 1.72
    if (crossed(0.52)) fx('whistle')
    if (crossed(4.2)) fx('brake')
    if (t >= 5) enter(s, 'hello', 1)
  } else if (stage === 'hello') {
    yaw = 1.81
    look = -0.41
    if (crossed(0.34) || crossed(0.71)) fx('knock')
    if (t > 0.82 && k.action) {
      s.wave = 0
      fx('wave')
      enter(s, 'offer')
    }
  } else if (stage === 'offer') {
    yaw = 1.75 - 2.95 * ease((t - 1.15) / 0.74)
    look = -0.29 + 0.32 * ease((t - 1.2) / 0.75)
    s.crouch = ease((t - 1.03) / 0.85)
    s.door = 1 - ease((t - 0.47) / 1.05)
    if (crossed(0.47)) fx('open')
    if (t >= 1.95 && (k.action || k.jump)) {
      s.assisted = k.action
      enter(s, 'board')
      fx('jump')
    }
  } else if (board) {
    // Pip can clear the step alone. If he chooses the hands, wait there
    // for Arthur's upward push before launching the second arc.
    const hold = together ? 0.92 : 0
    const flight = clamp((t - hold) / 0.76)
    const first = together ? clamp(t / 0.39) : 0
    const lift = together ? ease((t - 0.75) / 0.24) : 0
    s.crouch = 1 - ease((t - (together ? 0.75 : 0)) / 0.49)
    const palms = s.ax + 0.704
    p.x = mix(mix(doorX, palms, ease(first)), 0, ease(flight))
    p.z = mix(mix(0.29, 0.025, ease(first)), -1.29, ease(flight))
    const startY = 0.405 * ease(first) + 0.22 * Math.sin(Math.PI * first) + 0.21 * lift
    p.y = mix(startY, 0.56, flight) + 0.66 * 4 * flight * (1 - flight)
    p.ground = flight >= 1
    rest = together && first === 1 && flight === 0
    yaw = together ? -1.2 - 1.86 * ease((t - 0.42) / 0.76) : 2.96
    look = rest ? -0.23 : -0.06
    if (together && crossed(0.39)) fx('land')
    if (together && crossed(hold)) fx('boost')
    if (flight === 1) {
      fx('land')
      enter(s, 'aboard')
    }
  } else if (stage === 'aboard') {
    const walk = ease((t - 0.22) / 1.45)
    p.x = seat[0] * walk
    p.z = mix(-1.29, seat[2], walk)
    p.y = mix(0.56, seat[1], ease((t - 0.78) / 0.64))
    yaw = 1.45 * (1 - ease((t - 1.4) / 0.59))
    // Cross the threshold straight on before turning into the compartment.
    s.ax = -1.44 + 1.44 * ease((t - 0.13) / 0.95) + 1.02 * ease((t - 1.94) / 0.88)
    s.az = mix(-0.092, -1.78, ease((t - 0.91) / 1.17))
    s.door = ease((t - 2.15) / 0.81)
    if (crossed(2.15)) fx('open')
    if (t >= 3.32) enter(s, 'toys', 2)
  } else if (stage === 'toys') {
    look = 0.55
    yaw = 0.42
    // Two halves of a train. A tap rolls the engine one sleeper forward.
    if (k.action || k.x > 0) {
      s.engine = clamp(s.engine + (k.action ? 0.25 : dt * 0.59))
      if (k.action) fx('click')
    } else if (k.x < 0) s.engine = clamp(s.engine - dt * 0.76)
    if (s.engine >= 1) {
      enter(s, 'coupled')
      fx('click')
      s.greeting = 0
    }
  } else if (stage === 'coupled') {
    look = 0.43 * (1 - ease(t / 1.6))
    if (crossed(0.62)) fx('chirp')
    if (crossed(1.53)) fx('whistle')
    if (t > 2.25) enter(s, 'ride')
  } else if (stage === 'ride') {
    s.journey = stop * ease(t / 7)
    if (Math.floor(s.journey * 1.4) !== Math.floor(stop * ease((t - dt) / 7) * 1.4)) fx('rail')
    yaw = 0.19 + 0.51 * ease((t - 4) / 2)
    look = 0.29 * ease((t - 4) / 2)
    if (t >= 7) {
      enter(s, 'window', 3)
      s.tap = 5
      s.rings = 0
    }
  } else if (stage === 'window') {
    yaw = 0.46
    look = 0.31
    if (k.action) {
      s.tap = 0
      fx('knock')
      if (++s.rings === 2) enter(s, 'noticed')
    }
  } else if (stage === 'noticed') {
    yaw = 0.46
    look = 0.29
    if (crossed(1.12)) fx('chirp')
    if (t > 0.96 && k.action) {
      enter(s, 'answer')
      fx('wave')
    }
  } else if (stage === 'answer') {
    yaw = 0.27
    if (crossed(2.39)) fx('jump')
    if (crossed(3.36)) fx('land')
    if (crossed(3.64)) s.greeting = 0
    if (crossed(4.9)) fx('chirp')
    if (crossed(6.05)) fx('jump')
    if (t > answerDuration) {
      enter(s, 'farewell')
      s.greeting = 0
      s.wave = 0
      fx('whistle')
    }
  } else if (stage === 'farewell') {
    yaw = 0.52 - 0.99 * ease(t / 3.25)
    look = 0.18
    if (
      Math.floor(departureDistance(t) * 0.93) !== Math.floor(departureDistance(t - dt) * 0.93) &&
      t < 5.3
    )
      fx('rail')
    if (crossed(1.76)) s.wave = 0
    if (crossed(4.86)) fx('chirp')
    if (t > farewellDuration) {
      enter(s, 'end')
      s.done = true
    }
  } else if (stage === 'end' && k.action) {
    enter(s, 'rewind')
    s.done = false
  } else if (stage === 'rewind' && t > 0.46) {
    enter(s, 'answer')
    fx('wave')
  }
  s.pace = approach(s.pace, Math.hypot(s.ax - ax, s.az - az) > 0.0004 ? 1 : 0, dt * 6)
  p.vy = (p.y - y) / dt
  const event = grounded !== p.ground ? (p.ground ? 'land' : 'jump') : ''
  if (advanceMotion(s.m, p, yaw, event, Math.abs(p.x - old), look, rest)) fx('step')
}

export function finaleGuide(s) {
  const { stage, age } = s
  switch (stage) {
    case 'close':
      return ['Larch Station closes tonight.', ['F Close the ticket office']]
    case 'shut':
      return ['“Saved you the last ticket, Pip.”', []]
    case 'platform':
      return ['Follow Robin to the bell', ['→ Walk']]
    case 'signal':
      return [s.rings ? 'Once more…' : 'Ring twice for the last train', ['F Ring']]
    case 'hello':
      return age < 0.82 ? ['', []] : ['That red mitten… It’s Theo!', ['F Wave back']]
    case 'offer':
      return age < 1.95
        ? ['', []]
        : ['“One more for old times’ sake?”', ['F Take Arthur’s hands', 'Space Jump aboard']]
    case 'toys':
      return [
        age < 3.4
          ? 'Pip made an engine for Theo. Theo made a carriage for Pip.'
          : 'Roll the two toys together',
        ['→ Roll', 'F Nudge'],
      ]
    case 'coupled':
      return ['A perfect fit.', []]
    case 'window':
      return [s.rings ? 'One more tap…' : 'Someone’s waiting at the next stop.', ['F Tap the glass']]
    case 'noticed':
      return age < 0.96 ? ['', []] : ['', ['F Wave with both hands']]
    case 'end':
      return ['The Last Stop', ['F Wave again', 'Enter Play again']]
    default:
      return ['', []]
  }
}
