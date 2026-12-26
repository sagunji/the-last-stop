import { dt, approach, clamp } from './physics.js'
import { start, ease } from './outings.js'
import { advanceMotion } from './motion.js'
import { high } from './snow.js'
import { rise, stations } from './storm.js'

export const names = [
  'The Tapping Train',
  'Winding Room',
  'The Oil Run',
  'Twin Tracks',
  'The First Tick',
]
export const tasks = ['points', 'winders', 'cams', 'twins', 'pendulum']
export const floor = high + 8 * rise,
  door = stations[4]
export const rooms = [159.7, 166.92, 171.7, 185.4, 192.9]
export const stops = [rooms[0] - 2.22, rooms[1] - 1.48, rooms[2], rooms[3], rooms[4]]
export const stride = 1.56,
  step = 0.26
export const entry = 'RRR.BBB',
  swapped = 'BBB.RRR'
export const startDials = [3, 3, 2]
export const arrows = ['↑', '→', '↓', '←']
export const trackWalls = [
  [11, 1, 7, 10, 9],
  [5, 10, 2, 3, 9],
]
export const trackStart = [12, 15],
  trackEnd = [3, 0]
export const drops = [0, -1, 0, 1, -1, 1]
export const beats = [0, -0.52, 0.51, -0.3, 0.34]
export const dialSteps = [
  [1, -1, 0],
  [0, 1, 1],
  [-1, 0, 1],
]
export function shunt(board, i) {
  const gap = board.indexOf('.'),
    distance = gap - i
  if (!distance || Math.abs(distance) > 2 || board[i] !== (distance > 0 ? 'R' : 'B')) return
  const a = [...board]
  a[gap] = a[i]
  a[i] = '.'
  return a.join('')
}
export const turn = (d, i) => d.map((n, j) => (n + 6 + dialSteps[i][j]) % 6)
export function travel(pair, dir) {
  return pair.map((a, i) => {
    const d = i && dir % 2 ? 4 - dir : dir,
      b = a + [-4, 1, 4, -1][d]
    return b < 0 || b >= 16 || Math.abs((b % 4) - (a % 4)) > 1 || trackWalls[i].includes(b) ? a : b
  })
}
const rules = [
  [7, shunt, (v) => v === swapped],
  [3, turn, (v) => v.every((n) => !n)],
  null,
  [4, travel, (v) => v.every((n, i) => n === trackEnd[i])],
]
// Breadth-first hints work after detours, including when a wall holds one cart still.
export function solve(job, board) {
  const [count, move, done] = rules[job]
  const seen = new Set([String(board)]),
    queue = [[board, []]]
  for (const [v, path] of queue) {
    if (done(v)) return path
    for (let i = 0; i < count; i++) {
      const next = move(v, i)
      if (next && !seen.has(String(next))) {
        seen.add(String(next))
        queue.push([next, [...path, i]])
      }
    }
  }
  return null
}
export const slot = (job, i) => stops[job] + i * (job === 0 ? 0.74 : 1.48)
export const camX = (i) => rooms[2] + i * stride
export const camY = (s, i, lane) => {
  if (i === 0) return floor
  if (i <= s.index) return floor + i * step
  const lift = 0.5 + 0.5 * Math.sin(s.timer * (2.52 + i * 0.19) + i * 2.7 + lane * 2.27)
  return floor + i * step + 0.64 * lift
}
export function canJump(s) {
  const i = s.index + 1
  return drops[s.index] === s.lane && camY(s, i, s.lane) - floor - i * step < 0.285
}
// The escapement settles to one tick per half swing. The suspension
// stays the same length, even as the amplitude falls after the fifth catch.
export const pendulumLength = 1.76
export function swing(s) {
  return Math.sin(s.phase) * (0.82 - 0.58 * ease(s.elapsed / 1.65))
}
export function clockHands(s) {
  // Wind forward from 7:40 to 8:40, then show the passing seconds.
  const seconds = Math.floor(s.elapsed)
  const minutes = 40 + 60 * s.ending + seconds / 60
  return [(-(7 + minutes / 60) * Math.PI) / 6, (-minutes * Math.PI) / 30, (-seconds * Math.PI) / 30]
}
export function inZone(s) {
  return s.beat < beats.length && Math.abs(swing(s) - beats[s.beat]) < 0.157 - 0.013 * s.beat
}
export function repair(job = 0, from = null) {
  const s = start(2)
  const y = from?.p.y ?? floor + (job >= 3 ? 6 * step : 0)
  Object.assign(s, {
    id: 6,
    job,
    stage: from ? 'inside' : tasks[job],
    t: from?.t ?? 0,
    m: from?.m ?? s.m,
    wave: from?.wave ?? 5,
    age: 0,
    season: 20,
    weather: from ? 1 : 0,
    heading: from ? -0.43 : 0.42,
    ax: from?.ax ?? stops[job] - 1.68,
    pace: 0,
    height: y,
    boards: [
      job ? swapped : entry,
      job >= 2 ? [0, 0, 0] : startDials,
      null,
      job > 3 ? trackEnd : trackStart,
    ],
    cursor: 0,
    history: [],
    hint: '',
    notice: 0,
    repeat: 0,
    heldDir: -1,
    neutral: false,
    queue: [],
    index: job > 2 ? 6 : 0,
    lane: 0,
    buffer: 0,
    timer: 0,
    slow: false,
    phase: 0,
    beat: 0,
    cooldown: 0,
    celebrate: 5,
    gate: 1,
    ending: 0,
    planned: false,
    nextLane: null,
    elapsed: 0,
  })
  Object.assign(s.p, { x: from?.p.x ?? stops[job], y, ground: true })
  return s
}
function message(s, text, duration = 3) {
  s.notice = duration
  s.hint = text
}
function enter(s, stage) {
  s.stage = stage
  s.auto = false
  s.age = 0
  s.notice = 0
  s.history = []
  s.queue = []
  s.cursor = 0
  s.heldDir = -1
  s.neutral = true
  s.slow = false
}
function finished(s, fx) {
  fx('open')
  fx('chirp')
  s.celebrate = 0
  s.wave = 0
  s.gate = 0
  if (s.job === 4) {
    enter(s, 'running')
    fx('ring')
    return
  }
  s.job++
  enter(s, 'hall')
}
function help(s) {
  const moves = solve(s.job, s.boards[s.job])
  if (!moves) {
    message(s, 'This route is blocked. Press Q to step back.')
    return
  }
  const i = moves[0]
  message(
    s,
    s.job === 3
      ? 'Move ' + arrows[i] + ' next. ' + moves.length + ' moves left.'
      : (s.job ? 'Turn wheel ' : 'Move carriage ') + (i + 1) + ' next.',
  )
}
function operate(s, n, fx) {
  const j = s.job,
    old = s.boards[j],
    next = rules[j][1](old, n)
  if (!next || String(old) === String(next)) {
    fx('click')
    message(s, j ? 'Both engines are blocked' : 'Move one space forward or hop over one carriage', 1.4)
    return
  }
  s.notice = 0
  s.wave = 0
  s.history.push({ old, cursor: s.cursor })
  s.boards[j] = next
  fx(j === 1 ? 'knock' : 'rail')
  if (rules[j][2](next)) finished(s, fx)
  else if (!j && !solve(0, next)) message(s, 'The trains are stuck. Q takes back the last move.', 4)
}
function puzzles(s, k, d, fx) {
  const j = s.job
  if (k.undo) {
    const last = s.history.pop()
    if (last) {
      s.boards[j] = last.old
      s.cursor = last.cursor
      s.notice = 0
      fx('click')
    }
    return
  }
  if (k.hint) {
    help(s)
    return
  }
  if (j === 3) {
    if (d >= 0) operate(s, d, fx)
    return
  }
  const limit = j ? 2 : 6
  if (k.pick >= 0 && k.pick <= limit) s.cursor = k.pick
  else if (d === 1 || d === 3) {
    const next = clamp(s.cursor + (d === 1 ? 1 : -1), 0, limit)
    if (next !== s.cursor) {
      s.cursor = next
      fx('click')
    }
  }
  if (k.action || k.pick === s.cursor) operate(s, s.cursor, fx)
}
function pistons(s, k, d, fx) {
  if (k.hint) s.slow = !s.slow
  if (k.pick >= 0 || k.plan) s.planned = true
  if (k.jump || k.action || k.held || s.planned) s.buffer = 0.21
  else s.buffer = Math.max(0, s.buffer - dt)
  if (s.hop && (d === 0 || d === 2)) s.nextLane = clamp((s.nextLane ?? s.lane) + d - 1, -1, 1)
  if (!s.hop) {
    if (k.pick >= 0) s.lane = k.pick - 1
    else if (d === 0 || d === 2) s.lane = clamp(s.lane + d - 1, -1, 1)
    if (s.buffer > 0 && canJump(s)) {
      s.hop = { u: 0, from: s.p.z }
      s.buffer = 0
      s.planned = false
      fx('jump')
    }
  }
  if (!s.hop) return
  const h = s.hop,
    p = s.p
  h.u = clamp(h.u + dt / 0.63)
  const u = h.u
  p.x = camX(s.index + u)
  p.z = h.from + (0.86 * s.lane - h.from) * ease(u)
  p.y = s.height + step * u + 3.4 * u * (1 - u)
  if (u === 1) {
    s.hop = null
    s.index++
    s.height = p.y = floor + s.index * step
    fx('land')
    fx('tap')
    s.lane = s.nextLane ?? s.lane
    s.nextLane = null
    if (s.index === 6) finished(s, fx)
  }
}
function pendulum(s, k, fx) {
  if (k.hint) s.slow = !s.slow
  s.phase += dt * (s.slow ? 0.48 : 1) * (2.11 + 0.26 * s.beat)
  if (s.cooldown > 0 || !(k.jump || k.action || k.pick >= 0)) return
  if (inZone(s)) {
    s.beat++
    s.cooldown = 0.39
    s.wave = 0
    s.notice = 0
    fx('frost', s.beat % 4)
    if (s.beat === 5) finished(s, fx)
  } else {
    fx('click')
    s.cooldown = 0.29
    message(s, 'Catch the brass bob inside the gold ring', 0.82)
  }
}
function direction(s, k) {
  // Release a travel key once on arrival. New presses and queued taps never need a release.
  const held = k.heldDir ?? -1
  if (held < 0 || k.direction >= 0) s.neutral = false
  if (s.neutral) return -1
  if (k.direction >= 0 || s.heldDir !== held) {
    s.heldDir = held
    s.repeat = 0.34
    return k.direction >= 0 ? k.direction : held
  }
  s.repeat -= dt
  if (held >= 0 && s.repeat <= 0) {
    s.repeat = 0.161
    return held
  }
  return -1
}
export function clockTick(s, k, fx) {
  const { stage, p, job } = s,
    x = p.x,
    y = p.y,
    ax = s.ax,
    air = !!s.hop
  s.age += dt
  s.t += dt
  s.wave += dt
  s.celebrate += dt
  s.timer += dt * (s.slow ? 0.42 : 1)
  if (stage === 'running' || stage === 'ontime') {
    s.elapsed += dt
    const previous = s.phase
    s.phase += dt * Math.PI
    if (Math.floor(previous / Math.PI) !== Math.floor(s.phase / Math.PI)) fx('click')
  }
  for (const field of ['notice', 'cooldown']) s[field] = Math.max(0, s[field] - dt)
  s.gate = approach(s.gate, 1, dt * 1.7)
  const d = direction(s, k)
  if (stage === 'inside' || stage === 'hall') {
    if (stage === 'inside')
      for (const at of [0.37, 0.68]) if (s.age > at && s.age - dt <= at) fx('knock')
    const west = job === 0 ? door : job === 3 ? camX(6) : rooms[job - 1] - 2.22
    const east = stops[job]
    const speed = k.walk ? 1.41 : 3.44
    p.vx = approach(p.vx, k.x * speed, dt * 31)
    p.x = clamp(p.x + p.vx * dt, west, east)
    p.z = approach(p.z, 0, dt * 3.14)
    if (stage === 'inside') s.weather = 1 - ease((p.x - door) / 3.68)
    if (k.action) {
      s.wave = 0
      fx('wave')
    }
    if (k.jump && p.ground) {
      p.vy = 4.56
      p.ground = false
      fx('jump')
    }
    if (!p.ground) {
      p.vy -= dt * 17
      p.y = Math.max(s.height, p.y + p.vy * dt)
      if (p.y === s.height) {
        p.ground = true
        fx('land')
      }
    }
    if (p.x === east && p.ground) {
      enter(s, tasks[job])
      p.vx = 0
      s.lane = 0
      s.buffer = 0
      if (s.job === 4) s.phase = -1.42
    }
  } else if (stage === 'cams') pistons(s, k, d, fx)
  else if (stage === 'pendulum') pendulum(s, k, fx)
  else if (stage === 'running') {
    s.ending = ease(s.age / 4.6)
    if (s.age > 2.31 && s.age - dt <= 2.31) fx('rail')
    if (s.age > 4.6) {
      enter(s, 'ontime')
      s.wave = 0
      s.done = true
      fx('chirp')
    }
  } else if (stage === 'ontime') {
    if (s.departing) s.departing += dt
    else if (k.action || k.pick >= 0 || s.age >= 4.8) {
      s.departing = dt
      fx('whistle')
    }
  } else {
    puzzles(s, k, d, fx)
    if (job < 2 && s.job === job) p.x = approach(p.x, slot(job, s.cursor), dt * 4.52)
  }
  const current = s.stage
  const target =
    current === 'points' || current === 'winders' || current === 'twins'
      ? rooms[s.job] - 3.01
      : current === 'pendulum' || current === 'running' || current === 'ontime'
        ? rooms[4] - 2.04
        : p.x - 1.78
  s.ax = approach(s.ax, target, dt * 3.51)
  s.pace = approach(s.pace, Math.abs(s.ax - ax) > 0.001 ? 1 : 0, dt * 7)
  if (stage === 'cams') p.ground = !s.hop
  p.vy = (p.y - y) / dt
  s.heading =
    Math.abs(p.x - x) > 0.001 ? Math.sign(p.x - x) * 1.29 : current === 'ontime' ? -0.24 : 0.47
  if (
    advanceMotion(
      s.m,
      p,
      s.heading,
      !air && s.hop ? 'jump' : air && !s.hop ? 'land' : '',
      s.hop ? 0 : Math.abs(p.x - x),
      -0.18,
      false,
    )
  )
    fx('step')
}
export function clockGuide(s) {
  const { stage, job } = s
  const basic = ['←→ Choose', 'F Turn', 'Q Undo', 'H Hint']
  const slow = s.slow ? 'H Normal speed' : 'H Slow down'
  let info
  if (stage === 'inside' || stage === 'hall') {
    const path = [
      'Follow Robin inside',
      'Wind the spring drums',
      'Oil the six moving pistons',
      'Reconnect the two tracks',
      'Set the pendulum in motion',
    ]
    const clear = [
      'The toy train was tapping!',
      'The mainspring turns',
      'The pistons are running',
      'Both engines are home',
    ]
    info = [
      s.celebrate < 1.35 ? clear[job - 1] : path[job],
      [s.auto ? '→ Stop' : '→ Move', 'Space Jump', 'F Wave'],
    ]
  } else if (stage === 'points')
    info = [
      'Swap red → and blue ←. Slide or hop over one.',
      ['←→ Choose', 'F Move', 'Q Undo', 'H Hint'],
    ]
  else if (stage === 'winders') info = ['Point all three hands up. Each wheel turns two.', basic]
  else if (stage === 'cams')
    info = [
      s.hop
        ? 'Oiling the pistons　·　' + s.index + ' / 6'
        : s.lane !== drops[s.index]
          ? 'Aim ' + (s.lane > drops[s.index] ? '↑' : '↓') + ' for the oil drop'
          : canJump(s)
            ? 'Jump now!'
            : 'Hold Space for the low point',
      ['↑↓ Lane', 'Space Jump', slow],
    ]
  else if (stage === 'twins')
    info = [
      'Reach both stars. The blue engine mirrors left and right.',
      ['↑←↓→ Drive', 'Q Undo', 'H Hint'],
    ]
  else if (stage === 'pendulum')
    info = [
      'Catch the pendulum inside the ring　·　' + s.beat + ' / 5',
      ['F Catch', 'Space Catch', slow],
    ]
  else if (stage === 'running') info = ['', []]
  else
    info = s.departing
      ? ['', []]
      : ['Right on time. The last train is coming!', ['F Take the little engine']]
  return [s.notice ? s.hint : info[0], info[1]]
}
