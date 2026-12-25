import { clamp, approach, dt } from './physics.js'
import { advanceMotion } from './motion.js'
import { ease, start } from './outings.js'
import { high } from './snow.js'

export const stormNames = [
  'The Lost Beam',
  'Gale Viaduct',
  'The Freight Yard',
  'The Brass Winch',
  'The Clock Tower',
]
export const stations = [117, 123, 137, 146, 153]
export const stages = ['beam', 'gusts', 'yard', 'winch', 'ascent']
export const mirrors = [1, 3, 5, 9, 11, 14, 15, 18],
  lanterns = [2, 6, 13, 17]
const arrows = ['↑', '→', '↓', '←']
const move = (pos, d, w = 6, h = 5) => {
  const next = pos + [-w, 1, w, -1][d]
  return next < 0 || next >= w * h || Math.abs((next % w) - (pos % w)) > 1 ? -1 : next
}
// Row-major cells. A beam may cross itself, but cannot revisit a directed edge.
export function trace(bits) {
  let pos = 10,
    d = 1
  const cells = [],
    seen = new Set()
  while (pos !== -1 && !seen.has(4 * pos + d)) {
    cells.push(pos)
    seen.add(4 * pos + d)
    const i = mirrors.indexOf(pos)
    if (i >= 0) d ^= (bits >> i) & 1 ? 1 : 3
    if (pos === 14 && d === 1) return { cells, lit: lanterns.every((n) => cells.includes(n)) }
    pos = move(pos, d, 5, 4)
  }
  return { cells, lit: false }
}
const solutions = Array.from({ length: 256 }, (_, i) => i).filter((i) => trace(i).lit)
export const beamHint = (bits) =>
  solutions
    .map((n) => mirrors.map((_, i) => i).filter((i) => (n ^ bits) & (1 << i)))
    .sort((a, b) => a.length - b.length)[0]

// Aim one lane into the wind. Two of the crossings require the bird to shield Pip.
export const winds = [1, -1, 1, 1, -1, 1],
  lanes = [0, -1, -1, 1, 1, 0]
export const span = 1.62
export function drift(s) {
  return s.shield ? 0 : winds[s.step]
}
export function advice(s) {
  const lane = lanes[s.step],
    aim = lane - drift(s)
  if (!s.shields && Math.abs(aim) > 1) return 'Undo with Q to save a shield for this jump'
  if (s.shield && Math.abs(lane - winds[s.step]) <= 1)
    return 'Press F to save Robin’s shield for a stronger gust'
  if (Math.abs(aim) > 1) return 'Press F to have Robin block the wind'
  if (s.aim === aim) return 'Jump now. You are lined up.'
  return 'Aim ' + ['up', 'straight ahead', 'down'][aim + 1] + ', then jump'
}
export const posts = [2, 8, 21, 25],
  docks = [4, 22],
  wagons = [13, 16],
  pitch = 0.91
export const yardPos = (i) => [stations[2] + (i % 6) * pitch, (Math.floor(i / 6) - 2) * pitch]
export function push(pos, cargo, d) {
  const next = move(pos, d)
  if (next < 0 || posts.includes(next)) return null
  const i = cargo.indexOf(next),
    boxes = cargo.slice()
  if (i >= 0) {
    const to = move(next, d)
    if (to < 0 || posts.includes(to) || boxes.includes(to)) return null
    boxes[i] = to
  }
  return { pos: next, cargo: boxes }
}
function route(seed, key, done, children) {
  const queue = [[seed, []]],
    seen = new Set([key(seed)])
  for (const [state, path] of queue) {
    if (done(state)) return path
    for (const [action, next] of children(state)) {
      if (!next || seen.has(key(next))) continue
      seen.add(key(next))
      queue.push([next, [...path, action]])
    }
  }
  return null
}
const clear = ({ cargo, pos }) => pos === 17 && parked(cargo)
const parked = (cargo) => docks.every((n) => cargo.includes(n))
export const yardHint = (pos, cargo) =>
  route(
    { pos, cargo },
    (s) => s.pos * 900 + Math.min(...s.cargo) * 30 + Math.max(...s.cargo),
    clear,
    (s) => arrows.map((_, i) => [i, push(s.pos, s.cargo, i)]),
  )
// Each disk records its spindle, smallest first.
export function transfer(disks, a, b) {
  const i = disks.indexOf(a),
    j = disks.indexOf(b)
  if (a === b || i < 0 || (j >= 0 && i > j)) return null
  const next = disks.slice()
  next[i] = b
  return next
}
const stacked = (disks) => disks.every((n) => n === 2)
export const winchHint = (disks) =>
  route(
    disks,
    (d) => d.join(''),
    stacked,
    (d) =>
      Array.from({ length: 9 }, (_, i) => {
        const a = Math.floor(i / 3),
          b = i % 3
        return [[a, b], transfer(d, a, b)]
      }),
  )
export const ledges = [0, 1, 0, -1, 0, 1, 0, -1, 0]
export const rise = 0.79
export function tread(s, i) {
  const u = s.timer * (2.18 + i * 0.19) + i * 1.43
  return i <= s.level || i === 8 ? 0 : (0.5 + 0.5 * Math.cos(u)) * (i === s.level + 1 ? 1 - s.brake : 1)
}
export const ready = (s) => tread(s, s.level + 1) < 0.36
export function stormStart(job = 0, from = null) {
  const s = start(2)
  Object.assign(s, {
    id: 5,
    job,
    stage: from ? 'squall' : stages[job],
    m: from?.m ?? s.m,
    t: from?.t ?? 0,
    wave: from?.wave ?? 5,
    ax: from?.ax ?? stations[job] - 1.56,
    pace: 0,
    age: 0,
    season: 15,
    heading: from ? -0.14 : 0.47,
    height: high,
    weather: from ? 0 : 1,
    notice: 0,
    hint: '',
    cursor: 0,
    bits: job > 0 ? solutions[0] : 10,
    step: job > 1 ? 6 : 0,
    shield: false,
    shields: 2,
    aim: 0,
    hop: null,
    pos: job > 2 ? 17 : 12,
    cargo: job > 2 ? [...docks] : [...wagons],
    history: [],
    walk: null,
    disks: Array(4).fill(job > 3 ? 2 : 0),
    held: -1,
    level: 0,
    timer: 0,
    brake: 0,
    slow: false,
    ending: 0,
    charge: 2,
    lock: 0,
  })
  s.p.x = from?.p.x ?? stations[job]
  s.p.y = high
  return s
}
function enter(s, stage) {
  s.age = 0
  s.stage = stage
  s.notice = 0
  s.cursor = 0
  s.history = []
}
function win(s, fx) {
  s.wave = 0
  fx('ring')
  enter(s, s.job === 4 ? 'chime' : 'lit')
}
function tip(s, msg, seconds = 3) {
  s.hint = msg
  s.notice = seconds
}
function choose(s, k, n, fx) {
  if (k.choice === 0 || k.choice === 2) {
    s.cursor = (s.cursor + k.choice - 1 + n) % n
    fx('click')
    s.notice = 0
  }
}
function beam(s, k, fx) {
  choose(s, k, 8, fx)
  if (k.action) {
    s.bits ^= 1 << s.cursor
    s.wave = 0
    s.notice = 0
    fx('click')
    if (trace(s.bits).lit) win(s, fx)
  }
  if (k.hint && s.stage === 'beam') tip(s, 'Turn mirror ' + (beamHint(s.bits)[0] + 1))
}
function viaduct(s, k, fx) {
  if (s.hop) return
  if (k.direction === 0 || k.direction === 2) {
    s.aim = clamp(s.aim + k.direction - 1, -1, 1)
    fx('click')
    s.notice = 0
  }
  if (k.undo && s.history.length) {
    const back = s.history.pop()
    s.step--
    s.shield = false
    s.aim = 0
    s.shields = back.shields
    leap(s, back.x, high, back.z, fx)
    s.hop.back = true
    return
  }
  if (k.action) {
    if (!s.shields) {
      tip(s, 'Out of shields. Q undoes a jump.')
      return
    }
    s.shield = !s.shield
    s.wave = 0
    s.notice = 0
    fx('chirp')
  }
  if (k.hint) tip(s, advice(s))
  if (k.jump) {
    if (s.aim + drift(s) !== lanes[s.step]) {
      tip(s, 'The gust would carry Pip off course. Try again.', 1.8)
      fx('gust')
      return
    }
    s.history.push({ x: s.p.x, z: s.p.z, shields: s.shields })
    if (s.shield) s.shields--
    leap(s, stations[1] + (s.step + 1) * span, high, lanes[s.step] * 0.91, fx)
  }
}
function leap(s, x, y, z, fx) {
  s.hop = { x, y, z, from: { ...s.p }, u: 0 }
  s.notice = 0
  fx('jump')
}
function air(s, fx) {
  const h = s.hop,
    p = s.p
  h.u = clamp(h.u + dt / 0.7)
  const u = h.u
  p.x = h.from.x + (h.x - h.from.x) * u
  p.y = h.from.y + (h.y - h.from.y) * u + 3.48 * u * (1 - u)
  p.z =
    h.from.z +
    (h.z - h.from.z) * u -
    (s.job === 1 && !h.back ? 0.28 * drift(s) * Math.sin(Math.PI * u) : 0)
  if (u === 1) {
    s.hop = null
    fx('land')
    s.height = h.y
    if (s.job === 1) {
      if (!h.back) s.step++
      s.shield = false
      s.aim = 0
      if (s.step === 6) win(s, fx)
    } else {
      s.level++
      s.lock = s.brake = 0
      if (s.level === 8) win(s, fx)
    }
  }
}
function yard(s, k, fx) {
  if (!s.walk) {
    if (k.hint) {
      const path = yardHint(s.pos, s.cargo)
      tip(
        s,
        path
          ? 'Go ' + arrows[path[0]] + ' next. ' + path.length + ' moves remain.'
          : 'A wagon is trapped. Undo with Q.',
      )
    }
    let next
    if (k.undo) next = s.history.pop()
    else if (k.direction >= 0) {
      next = push(s.pos, s.cargo, k.direction)
      if (next) s.history.push({ pos: s.pos, cargo: s.cargo })
      else {
        tip(s, 'Pip needs a clear space to push into', 1.14)
        fx('click')
      }
    }
    if (next) {
      s.walk = { ...next, u: 0 }
      s.notice = 0
      if (next.cargo.some((n, i) => s.cargo[i] !== n)) fx('rail')
    }
  }
  if (s.walk) {
    const w = s.walk
    w.u = clamp(w.u + dt / 0.32)
    const [x, z] = yardPos(s.pos),
      [a, b] = yardPos(w.pos)
    s.heading = Math.atan2(a - x, b - z)
    s.p.x = x + (a - x) * ease(w.u)
    s.p.z = z + (b - z) * ease(w.u)
    if (w.u === 1) {
      s.pos = w.pos
      s.cargo = w.cargo
      s.walk = null
      if (clear(s)) win(s, fx)
    }
  }
}
function winch(s, k, fx) {
  choose(s, k, 3, fx)
  if (k.undo) {
    if (s.held < 0 && s.history.length) s.disks = s.history.pop()
    s.held = -1
    s.notice = 0
    fx('click')
  }
  if (k.hint) {
    const [a, b] = winchHint(s.disks)[0]
    tip(
      s,
      s.held >= 0 && s.held !== a
        ? 'Press Q to put that gear back'
        : 'Move the top gear from ' + (a + 1) + ' to ' + (b + 1),
    )
  }
  if (k.action) {
    s.wave = 0
    s.notice = 0
    if (s.held < 0) {
      if (!s.disks.includes(s.cursor)) {
        tip(s, 'That spindle is empty')
        return
      }
      s.held = s.cursor
      fx('chirp')
    } else if (s.cursor === s.held) s.held = -1
    else {
      const next = transfer(s.disks, s.held, s.cursor)
      if (!next) {
        tip(s, 'Only a smaller gear fits on top', 1.8)
        fx('click')
        return
      }
      s.history.push(s.disks)
      s.disks = next
      s.held = -1
      fx('rail')
      if (stacked(s.disks)) win(s, fx)
    }
  }
}
function ascent(s, k, fx) {
  if (k.hint) s.slow = !s.slow
  if (s.hop) return
  if (k.action) {
    if (!s.charge) tip(s, 'No brakes left. Wait for the green glow.')
    else if (!s.lock) {
      s.lock = 1.75
      s.charge--
      s.wave = 0
      fx('knock')
    }
  }
  s.lock = Math.max(0, s.lock - dt)
  s.brake = approach(s.brake, s.lock ? 1 : 0, dt * 5)
  if (k.jump) {
    if (!ready(s)) {
      fx('click')
      tip(s, 'Wait for the next step to turn green', 1.2)
      return
    }
    const next = s.level + 1
    leap(s, stations[4] + ledges[next] * 1.21, high + next * rise, 0, fx)
  }
}
export function stormTick(s, k, fx) {
  const { p, stage, job } = s,
    x = p.x,
    y = p.y,
    z = p.z,
    ax = s.ax
  s.t += dt
  s.wave += dt
  s.age += dt
  s.notice = Math.max(0, s.notice - dt)
  s.timer += dt * (s.slow ? 0.46 : 1)
  if (stage === 'squall') {
    s.weather = ease(s.age / 4.54)
    if (s.age > 0.86 && s.age - dt <= 0.86) fx('gust')
    if (s.age > 2 && s.age - dt <= 2) fx('knock')
    if (s.age > 4.6) enter(s, 'trail')
  } else if (stage === 'trail') {
    const west = [110, stations[0], stations[1] + 6 * span, yardPos(17)[0], stations[3]][job]
    p.vx = approach(p.vx, k.x * (k.walk ? 1.18 : 2.62), dt * 21)
    p.x = clamp(p.x + p.vx * dt, west, stations[job])
    if (k.action) {
      s.wave = 0
      fx('wave')
    }
    if (p.x === stations[job]) {
      p.vx = 0
      enter(s, stages[job])
    }
  } else if (stage === 'beam') beam(s, k, fx)
  else if (stage === 'gusts') viaduct(s, k, fx)
  else if (stage === 'yard') yard(s, k, fx)
  else if (stage === 'winch') winch(s, k, fx)
  else if (stage === 'ascent') ascent(s, k, fx)
  else if (stage === 'lit') {
    if (s.age > [1.8, 2.25, 3.13, 2.23][job]) {
      s.job++
      enter(s, 'trail')
    }
  } else if (stage === 'chime') {
    s.ending = ease(s.age / 4)
    for (const t of [2.55, 2.92]) if (s.age > t && s.age - dt <= t) fx('knock')
    if (s.age > 3.41 && s.age - dt <= 3.41) fx('chirp')
    if (s.age > 4.1) {
      s.done = true
      s.wave = 0
      enter(s, 'balcony')
    }
  } else if (stage === 'balcony' && k.action) {
    s.wave = 0
    fx('chirp')
  }
  const jumping = !!s.hop
  if (s.hop) air(s, fx)
  const offset =
    stage === 'beam' || stage === 'winch' || (stage === 'lit' && (job === 0 || job === 3)) ? 2.27 : 1.56
  if (stage !== 'yard')
    s.ax = approach(s.ax, job === 4 && stage !== 'trail' ? stations[4] - 2.06 : p.x - offset, dt * 2.65)
  s.pace = approach(s.pace, Math.abs(s.ax - ax) > 0.001 ? 1 : 0, dt * 7)
  if (stage !== 'yard')
    s.heading =
      stage === 'squall'
        ? -0.14 + s.weather * 1.1
        : jumping
          ? p.x > x
            ? 1.32
            : -1.32
          : stage === 'trail' && k.x
            ? 1.3 * k.x
            : stage === 'balcony'
              ? -0.43
              : 0.48
  p.vy = (p.y - y) / dt
  p.ground = !s.hop
  const event = jumping && !s.hop ? 'land' : s.hop?.u < 0.013 ? 'jump' : ''
  if (
    advanceMotion(
      s.m,
      p,
      s.heading,
      event,
      jumping ? 0 : Math.hypot(p.x - x, p.z - z),
      stage === 'ascent' ? -0.35 : -0.12,
      false,
    )
  )
    fx('step')
}
export function stormGuide(s) {
  const { stage, job } = s
  let info
  if (stage === 'beam') {
    const { cells } = trace(s.bits)
    info = [
      'Light all four lamps and reach the star　·　' +
        lanterns.filter((i) => cells.includes(i)).length +
        ' / 4',
      ['←→ Mirror', 'F Turn', 'H Hint'],
    ]
  } else if (stage === 'gusts') {
    const d = drift(s)
    info = [
      s.hop
        ? 'Across the wind…'
        : 'Aim for gold　·　' +
          (d ? 'Wind pushes one lane ' + (d > 0 ? '↓' : '↑') : 'Robin blocks the wind'),
      [
        '↑↓ Aim',
        'F ' + (s.shield ? 'Release' : 'Shield ×' + s.shields),
        'Space Jump',
        'Q Undo',
        'H Hint',
      ],
    ]
  } else if (stage === 'yard') {
    info = [
      parked(s.cargo) ? 'Walk to the star at the right edge' : 'Push both wagons onto gold tracks',
      ['↑←↓→ Step', 'Q Undo', 'H Hint'],
    ]
  } else if (stage === 'winch') {
    info = [
      'Stack all four gears on 3. Smaller on top.',
      ['←→ Choose', s.held < 0 ? 'F Lift' : 'F Place', 'Q Undo', 'H Hint'],
    ]
  } else if (stage === 'ascent') {
    info = [
      (s.hop ? 'Up we go' : ready(s) ? 'Jump now!' : 'Wait for green or ask Arthur to brake') +
        '　·　' +
        s.level +
        ' / 8',
      ['Space Jump', 'F Brake ×' + s.charge, s.slow ? 'H Normal speed' : 'H Slow down'],
    ]
  } else
    info = {
      squall: [s.age < 2 ? 'A change in the wind…' : 'The tower light has gone out', []],
      trail: [
        [
          'Follow Robin to the beacon',
          'Cross the viaduct',
          'Clear the freight yard',
          'Find the tower winch',
          'Meet Arthur at the clock tower',
        ][job],
        ['→ Walk', 'F Wave'],
      ],
      lit: [
        [
          'A light through the storm',
          'Arthur can cross safely now',
          'The freight line is clear',
          'The tower lift stirs',
        ][job],
        [],
      ],
      chime: ['', []],
      balcony: ['Two taps from inside the clock…', ['F Wave together', 'Enter Play again']],
    }[stage]
  return [s.notice ? s.hint : info[0], info[1]]
}
