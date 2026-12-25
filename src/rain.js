import { clamp, approach, dt } from './physics.js'
import { advanceMotion } from './motion.js'
import { start, ease } from './outings.js'

export const names = [
  'Two Taps',
  'The Flooded Cutting',
  'The Pump House',
  'The Magnetic Crane',
  'The Sleeping Shed',
]
export const jobs = ['tune', 'crossing', 'pump', 'crane', 'relay']
export const sites = [22.37, 24.6, 33.4, 39.75, 46.42]
export const floor = 0.36
export const channels = [0.73, 0.24, 0.61]
export const pipeGoal = [2, 1, 2, 0, 3, 0]
export const sorted = [1, 2, 3, 0]
export const shapes = ['empty', 'circle', 'triangle', 'diamond']
const wet = [1, 3, 2, 2, 1, 3]
export function rainStart(index = 0, photo = null) {
  const s = start(2)
  Object.assign(s, {
    id: 3,
    job: index,
    stage: photo ? 'drops' : jobs[index],
    t: photo?.t ?? 0,
    m: photo?.m ?? s.m,
    at: 3,
    sky: photo ? 0 : 6,
    age: 0,
    ax: photo ? 18.55 : sites[index] - 1.56,
    pace: 0,
    heading: photo?.heading ?? 0.47,
    dial: 0.16,
    locked: index ? 3 : 0,
    help: false,
    hint: '',
    notice: 0,
    cursor: 0,
    tiles: index > 2 ? [...pipeGoal] : [...wet],
    bins: index > 3 ? [...sorted] : [3, 1, 2, 0],
    load: 0,
    magnet: 0,
    lift: null,
    lights: 0b10101,
    step: index > 1 ? 5 : 0,
    catchup: index > 1 ? 1 : 0,
    gate: index > 0 ? 1 : 0,
    drain: index > 2 ? 1 : 0,
    door: index > 3 ? 1 : 0,
    lit: -1,
    freed: 0,
  })
  s.p.x = photo ? 19.35 : sites[index]
  return s
}
export function targetBand(s) {
  return channels[s.locked] ?? 0.61
}
export function aligned(s) {
  return Math.abs(s.dial - targetBand(s)) < 0.068
}
export function floatHeight(s, i) {
  if (i <= s.step || i === 5) return floor
  if (i === s.step + 1 && s.hop) return floor + (s.hop.height - floor) * (1 - ease(s.hop.age / 0.54))
  return 0.19 + 0.31 * Math.sin(s.t * 2.24 - i * 2.21)
}
export function canJump(s) {
  return floatHeight(s, s.step + 1) >= 0.3
}
// A corner with rotation zero connects north to east. Follow only connected pipes.
export function flow(tiles) {
  const seen = []
  let i = 0,
    from = 3
  while (!seen.includes(i)) {
    const a = tiles[i] % 4,
      b = (a + 1) % 4
    if (from !== a && from !== b) break
    seen.push(i)
    const to = from === a ? b : a
    if (i === 5 && to === 1) return { seen, open: true }
    if (
      (i % 3 === 0 && to === 3) ||
      (i % 3 === 2 && to === 1) ||
      (i < 3 && to === 0) ||
      (i >= 3 && to === 2)
    )
      break
    i += [-3, 1, 3, -1][to]
    from = (to + 2) % 4
  }
  return { seen, open: false }
}
export function flip(lights, i) {
  return lights ^ ((1 << i) | ((1 << i) >> 1) | ((2 << i) & 31))
}
export function relayHint(lights) {
  const queue = [[lights, -1]],
    seen = new Set([lights])
  for (const [state, first] of queue) {
    for (let i = 0; i < 5; i++) {
      const next = flip(state, i),
        move = first < 0 ? i : first
      if (next === 31) return move
      if (!seen.has(next)) {
        queue.push([next, move])
        seen.add(next)
      }
    }
  }
  return -1
}
export function clue(s) {
  if (s.stage === 'pump') {
    const wrong = s.tiles.findIndex((v, i) => v % 4 !== pipeGoal[i])
    if (wrong === -1) return ''
    const times = (pipeGoal[wrong] - (s.tiles[wrong] % 4) + 4) % 4
    return 'Turn pipe ' + (wrong + 1) + ' clockwise ' + times + (times === 1 ? ' time' : ' times')
  }
  if (s.stage === 'crane') {
    const gap = s.bins.indexOf(0)
    if (s.load)
      return (
        'Drop the ' + shapes[s.load] + ' into bay ' + (s.bins[s.cursor] === 0 ? s.cursor + 1 : gap + 1)
      )
    const i = gap === 3 ? s.bins.findIndex((n, i) => n !== sorted[i]) : s.bins.indexOf(sorted[gap])
    return 'Lift the ' + shapes[s.bins[i]] + ' in bay ' + (i + 1) + ' and move it to bay ' + (gap + 1)
  }
  if (s.stage === 'relay') return 'Try switch ' + (relayHint(s.lights) + 1) + ' next'
  return ''
}
function enter(s, stage) {
  s.stage = stage
  s.age = 0
  s.notice = 0
  s.cursor = 0
  s.help = false
}
function say(s, hint, time = 1.6) {
  s.hint = hint
  s.notice = time
}
function finish(s, fx) {
  enter(s, 'solved')
  fx(s.job === 4 ? 'ring' : 'open')
}
function shift(s, key, n, fx) {
  if (key.choice === 0 || key.choice === 2) {
    s.cursor = (s.cursor + key.choice - 1 + n) % n
    fx('click')
  }
  if (key.jump) say(s, clue(s), 4)
  if (key.action) {
    s.wave = 0
    s.notice = 0
    fx('tap')
  }
}
function cargo(s, key, fx) {
  s.magnet = approach(s.magnet, s.cursor, dt * 8)
  if (s.lift) {
    if (s.magnet !== s.cursor) return
    const lift = s.lift
    lift.age += dt
    if (lift.age > 0.4 && !lift.swapped) {
      ;[s.load, s.bins[s.cursor]] = [s.bins[s.cursor], s.load]
      lift.swapped = true
      fx('click')
    }
    if (lift.age >= 0.82) {
      s.lift = null
      if (s.bins.every((n, i) => n === sorted[i])) finish(s, fx)
    }
    return
  }
  shift(s, key, 4, fx)
  if (key.action) {
    if (s.load && s.bins[s.cursor]) say(s, 'Choose an empty bay to drop the crate')
    else if (!s.load && !s.bins[s.cursor]) say(s, 'Move the magnet over a crate')
    else s.lift = { age: 0, swapped: false }
  }
}
export function rainTick(s, key, fx) {
  const { p, stage, job } = s,
    old = p.x,
    oldY = p.y,
    oldA = s.ax
  s.t += dt
  s.age += dt
  s.sky += dt
  s.wave += dt
  s.notice = Math.max(0, s.notice - dt)
  const u = s.age
  let event = ''
  if (s.sky > 1.2 && s.sky - dt <= 1.2) fx('thunder')
  if (stage === 'drops' || stage === 'tune' || stage === 'relay') {
    for (const beat of [0.31, 0.61]) if (u % 3 >= beat && (u % 3) - dt < beat) fx('knock')
  }
  if (stage === 'drops') {
    s.heading = 1.13 * ease(u / 0.91)
    if (u > 1.69) enter(s, 'approach')
  } else if (stage === 'approach') {
    const right = sites[job],
      left = job === 0 ? 19.35 : job === 2 ? 30.6 : sites[job - 1]
    p.vx = approach(p.vx, key.x * (key.walk ? 1.14 : 2.57), dt * 21)
    p.x = clamp(p.x + p.vx * dt, left, right)
    if (key.x) s.heading = key.x * 1.34
    if (key.action) {
      s.wave = 0
      fx('wave')
    }
    if (p.x >= right) {
      p.vx = 0
      s.heading = 0.45
      s.brake = true
      enter(s, jobs[job])
    }
  } else if (stage === 'tune') {
    if (key.jump) s.help = !s.help
    if (!key.x || key.choice === 0 || key.choice === 2) s.brake = false
    s.dial = clamp(s.dial + (s.brake ? 0 : key.x) * dt * (s.help ? 0.25 : 0.52))
    if (s.help && Math.abs(s.dial - targetBand(s)) < 0.042) s.dial = targetBand(s)
    if (key.action) {
      s.wave = 0
      if (aligned(s)) {
        s.locked++
        fx('tap')
        s.notice = 0
        if (s.locked === 3) finish(s, fx)
      } else {
        fx('click')
        say(
          s,
          s.dial < targetBand(s) ? 'Tune a little farther right　→' : 'Tune a little farther left　←',
        )
      }
    }
  } else if (stage === 'crossing') {
    if (!s.hop && (key.jump || (key.held && u > 0.12))) {
      if (canJump(s)) {
        s.hop = { age: 0, from: p.x, height: floatHeight(s, s.step + 1) }
        event = 'jump'
        p.ground = false
        s.heading = 1.32
        s.notice = 0
      } else if (key.jump) say(s, 'Hold Space to wait for a safe jump', 1)
    }
    if (s.hop) {
      s.hop.age += dt
      const k = clamp(s.hop.age / 0.64)
      p.x = s.hop.from + 1.2 * k
      p.y = floor + 2.94 * k * (1 - k)
      if (k >= 1) {
        s.step++
        s.hop = null
        p.ground = true
        event = 'land'
        s.age = 0
        fx('splash')
        if (s.step === 5) finish(s, fx)
      }
    }
  } else if (stage === 'pump') {
    shift(s, key, 6, fx)
    if (key.action) {
      s.tiles[s.cursor]++
      if (flow(s.tiles).open) finish(s, fx)
    }
  } else if (stage === 'crane') cargo(s, key, fx)
  else if (stage === 'relay') {
    shift(s, key, 5, fx)
    if (key.action) {
      s.lights = flip(s.lights, s.cursor)
      if (s.lights === 31) finish(s, fx)
    }
  } else if (stage === 'solved') {
    if (job === 0) s.gate = ease(u / 1.35)
    if (job === 1) s.catchup = ease(u / 0.75)
    if (job === 2) s.drain = ease(u / 2.29)
    if (job === 3) s.door = ease(u / 1.92)
    if (job === 4) {
      s.freed = ease(u / 2)
      if (u > 2.25) enter(s, 'bird')
    } else if (u > [2.5, 3.7, 2.58, 2.46][job]) {
      s.job++
      enter(s, 'approach')
    }
  } else if (stage === 'bird' && key.action) {
    enter(s, 'flight')
    s.wave = 0
    fx('wave')
  } else if (stage === 'flight') {
    if (u > 0.27 && u - dt <= 0.27) fx('chirp')
    if (u >= 3.55) {
      enter(s, 'shelter')
      s.wave = 0
      s.done = true
      fx('chirp')
    }
  } else if (stage === 'shelter' && key.action) {
    s.wave = 0
    fx('chirp')
  }
  if (stage === 'crossing' || (stage === 'solved' && job === 1)) {
    s.ax = approach(s.ax, stage === 'crossing' || u < 0.68 ? 23.96 : p.x - 1.56, dt * 2.17)
  } else if (stage !== 'drops') s.ax = approach(s.ax, Math.max(18.55, p.x - 1.56), dt * 2.21)
  s.pace = approach(s.pace, Math.abs(s.ax - oldA) > 0.001 ? 1 : 0, dt * 6)
  if (!['approach', 'drops', 'crossing'].includes(s.stage))
    s.heading = stage === 'flight' || stage === 'shelter' ? -0.64 : 0.49
  if (event) fx(event)
  p.vy = p.ground ? 0 : (p.y - oldY) / dt
  if (
    advanceMotion(
      s.m,
      p,
      s.heading,
      event,
      p.ground ? Math.abs(p.x - old) : 0,
      stage === 'approach' ? -0.06 : -0.24,
      false,
    )
  )
    fx('step')
}
export function rainGuide(s, hasPhoto) {
  const { stage, job, age } = s
  const keys = ['←→ Select', 'F Turn', 'Space Hint']
  const solved = [
    'Two taps… from the old engine shed',
    'The footbridge is up. Come on, Arthur!',
    'The water is draining…',
    'The shed doors are opening…',
    'Something is moving inside the clock…',
  ]
  const [goal, controls] = {
    drops: ['Two taps in the rain…', hasPhoto ? ['S Save photo'] : []],
    approach: [
      [
        'Find the signal by the lookout',
        'Follow the wire to the flooded cutting',
        'Reach the old pump house',
        'Find the magnetic crane',
        'Go inside the abandoned shed',
      ][job],
      ['→ Walk', 'F Wave'],
    ],
    tune: [
      aligned(s)
        ? 'Signal found! Press F to lock it'
        : 'Move the needle into the blue band　·　' + (s.locked + 1) + ' / 3',
      ['←→ Tune', 'F Lock', s.help ? 'Space Normal speed' : 'Space Slow tuning'],
    ],
    crossing: [
      s.step === 4 ? 'Jump to the far bank' : 'Jump when the next float lights up',
      ['Space Jump', 'Space↧ Hold for automatic jumps'],
    ],
    pump: ['Connect the blue inlet to the drain', keys],
    crane: [
      s.load
        ? 'Carry the ' + shapes[s.load] + ' to an empty bay'
        : 'Match the crates to the shapes below',
      ['←→ Move', s.load ? 'F Drop' : 'F Lift', 'Space Hint'],
    ],
    relay: [
      'Light all five lamps. Each switch flips its neighbours too.',
      ['←→ Select', 'F Switch', 'Space Hint'],
    ],
    solved: [solved[job], []],
    bird: ['A little clockwork robin was calling for help', ['F Wave hello']],
    flight: ['', []],
    shelter: [
      'Out of the rain　 ·　 Three friends at Larch',
      ['F Wave', ...(hasPhoto ? ['S Save photo'] : [])],
    ],
  }[stage]
  return [s.notice ? s.hint : goal, controls]
}
