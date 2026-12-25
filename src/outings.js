import { approach, clamp, dt, spawn } from './physics.js'
import { motionState, advanceMotion } from './motion.js'
export const ease = (u) => clamp(u) ** 2 * (3 - 2 * clamp(u))
export const stones = [
  [1.58, 0, 0],
  [2.71, 0.19, -0.14],
  [4.06, 0.42, 0.11],
  [5.46, 0.17, 0],
  [9.91, 1.08, -0.08],
  [11.26, 1.39, 0],
  [12.35, 0.05, 0],
]
export const stops = [4, 10, 16, 19.35]
export const codes = [
  [0, 2],
  [1, 0, 2],
  [2, 0, 1, 0],
]
export const buttons = ['←', 'F', '→']
export const titles = ['Good Morning, Larch', 'Catch That Cap', 'The Lantern Line']
export function start(id) {
  return {
    id,
    t: 0,
    p: { ...spawn(), x: 0, z: 0, y: id === 1 ? 0 : 0.36 },
    m: motionState(),
    heading: 0.45,
    wave: 5,
    at: 0,
    stage: id === 1 ? 'bank' : 'roll',
    age: 0,
    hop: null,
    drift: 0,
    detour: 0,
    wind: -1,
    reply: [],
    lit: -1,
    flash: 0,
    miss: false,
    pose: 0,
    done: false,
  }
}
function enter(s, stage) {
  s.stage = stage
  s.age = 0
}
function leap(s, to, time, height, dest = 0) {
  const { x, y, z } = s.p
  s.hop = { dest, from: [x, y, z], to, time, height, elapsed: 0 }
  s.p.ground = false
}
export function ferry(s) {
  return [
    5.46 + 3.04 * ease(s.drift / 3.1),
    0.17 + 0.57 * ease((s.drift - 3.1) / 1.55) + 0.024 * Math.sin(s.t * 3.1),
    0,
  ]
}
function garden(s, key, fx) {
  const { p, stage, age, at } = s
  if (stage === 'bank') {
    p.vx = approach(p.vx, key.x * (key.walk ? 1.03 : 2.62), 24 * dt)
    p.x = clamp(p.x + p.vx * dt, -0.34, 1.58)
    if (key.jump) {
      if (p.x > 0.68 && key.x >= 0) leap(s, stones[1], 0.61, 0.72, 1)
      else leap(s, [clamp(p.x + key.x * 1.15, -0.34, 1.58), 0, 0], 0.56, 0.68)
    }
  } else if (stage === 'cross') {
    if (key.jump) {
      const dest = at + (key.x < 0 ? -1 : 1)
      leap(s, dest === 3 ? ferry(s) : stones[dest], 0.59, 0.72, dest)
    }
  } else if (stage === 'raft') {
    if (key.action) {
      enter(s, 'ride')
      fx('open')
    }
  } else if (stage === 'ride') {
    s.drift = Math.min(4.65, age)
    if (age > 3.1 && age - dt <= 3.1) fx('open')
    if (age > 4.65) {
      enter(s, 'up')
      fx('wave')
    }
  } else if (stage === 'up' && key.jump) {
    leap(s, stones[4], 0.6, 0.74, 4)
  } else if (stage === 'log' && key.jump) {
    leap(s, key.x < 0 ? ferry(s) : stones[5], 0.62, 0.72, key.x < 0 ? 3 : 5)
  } else if (stage === 'cap' && key.action) {
    enter(s, 'got')
  } else if (stage === 'got') {
    if (key.jump) s.queued = true
    if (age <= 0.63 || !s.queued) return
    enter(s, 'catch')
    leap(s, [12.164, 0.48, 0.13], 0.69, 0.59, 6)
  } else if (stage === 'arms' && age > 1.35) {
    enter(s, 'home')
    s.wave = 0
    fx('wave')
  }
  if (stage === 'home' && age >= 2.09) enter(s, 'board')
  if (at === 3 && !s.hop) {
    ;[p.x, p.y, p.z] = ferry(s)
  }
  if (stage === 'arms') p.y = 0.48 - 0.43 * ease((age - 0.69) / 0.6)
  if (!s.hop && stage !== 'bank') s.heading = stage === 'home' ? 0.34 : 1.04
  if (stage === 'bank' && s.t < 1.5 && !key.x) s.heading = -0.92 + 2 * ease(s.t - 0.65)
}
export function echoLength(s) {
  return 0.65 + codes[s.at].length * 0.72
}
function lanterns(s, key, fx) {
  const { p, stage, age, at } = s
  if (stage === 'roll') {
    p.vx = approach(p.vx, key.x * (key.walk ? 1.3 : 3.54), dt * 5.4)
    const left = at ? stops[at - 1] : 0
    p.x = clamp(p.x + p.vx * dt, left, stops[at])
    if (p.x === left && p.vx < 0) p.vx = 0
    if (p.x >= stops[at]) {
      p.vx = 0
      s.heading = 0.06
      enter(s, at === 3 ? 'photo' : 'listen')
      fx('rail')
    }
    if (key.jump && p.ground) leap(s, [0, 0.36, 0], 0.56, 0.64)
  } else if (stage === 'listen') {
    const n = Math.floor((age - 0.54) / 0.72)
    const lit = n >= 0 && (age - 0.54) % 0.72 < 0.48 ? (codes[at][n] ?? -1) : -1
    if (lit !== s.lit && lit >= 0) fx('tap')
    s.lit = lit
    if (age > echoLength(s)) {
      s.lit = -1
      enter(s, 'answer')
    }
  } else if (stage === 'answer') {
    if (key.jump) {
      s.reply = []
      s.lit = -1
      enter(s, 'listen')
    } else if (key.choice >= 0) {
      const correct = key.choice === codes[at][s.reply.length]
      s.lit = key.choice
      s.flash = 0.38
      s.wave = 0
      if (correct) {
        fx('tap')
        s.reply.push(key.choice)
        if (s.reply.length === codes[at].length) {
          enter(s, 'shine')
          fx('ring')
        }
      } else {
        s.reply = []
        s.miss = true
        fx('land')
        enter(s, 'retry')
      }
    }
  } else if (stage === 'retry' && age > 0.65) {
    s.lit = -1
    enter(s, 'listen')
  } else if (stage === 'shine' && age > 1.5) {
    s.at++
    s.reply = []
    s.miss = false
    s.heading = 1.08
    enter(s, 'roll')
  } else if ((stage === 'photo' || stage === 'print') && key.action) {
    enter(s, 'timer')
    s.done = false
    s.pose = 0
  } else if (stage === 'timer') {
    if (Math.floor(age) !== Math.floor(age - dt) && age < 3) fx('tap')
    if (key.action && age <= 2.73) s.pose = 1
    if (key.jump && age <= 2.73) s.pose = 2
    if (age >= 2.25 && age - dt < 2.25 && s.pose !== 2) s.wave = 0
    if (s.pose === 2 && !s.hop && age >= 2.73 && age - dt < 2.73) leap(s, [0, 0.36, 0], 0.56, 0.48)
    if (age >= 3) {
      s.done = true
      enter(s, 'print')
      fx('shutter')
    }
  }
  if (s.flash > 0 && (s.flash -= dt) <= 0 && stage !== 'listen') s.lit = -1
  if (stage === 'roll' && p.vx) s.heading = Math.sign(p.vx) * 1.13
  if (stage === 'listen' || stage === 'answer') s.heading = s.lit < 0 ? 0.04 : (s.lit - 1) * 0.9
}
export function update(s, key, fx) {
  const { p } = s,
    x = p.x,
    y = p.y,
    z = p.z
  s.t += dt
  s.age += dt
  s.wave += dt
  let event = ''
  if (key.action && !['answer', 'listen', 'retry', 'shine'].includes(s.stage)) {
    s.wave = 0
    fx('wave')
  }
  if (s.id === 2) lanterns(s, key, fx)
  else if (!s.hop) garden(s, key, fx)
  if (s.id === 1) {
    if (s.detour || p.x > 0.83) s.detour += dt
    if (s.wind >= 0) s.wind += dt
    if (s.t >= 0.62 && s.t - dt < 0.62) fx('gust')
  }
  if (s.hop) {
    const h = s.hop
    if (!h.elapsed) event = 'jump'
    h.elapsed += dt
    const u = clamp(h.elapsed / h.time)
    const lerp = (i) => h.from[i] + u * (h.to[i] - h.from[i])
    if (s.id === 1) {
      p.x = lerp(0)
      p.z = lerp(2)
      s.heading = h.to[0] < h.from[0] ? -1.28 : 1.28
      if (s.wind < 0 && p.x > 2.99) {
        s.wind = 0
        fx('gust')
      }
    }
    p.y = lerp(1) + 4 * h.height * u * (1 - u)
    if (u === 1) {
      event = 'land'
      p.ground = true
      p.vy = 0
      s.hop = null
      if (s.id === 1) {
        p.vx = 0
        s.at = h.dest
        enter(s, ['bank', 'cross', 'cross', s.drift ? 'up' : 'raft', 'log', 'cap', 'arms'][h.dest])
      }
    }
  }
  if (event) fx(event)
  p.vy = p.ground ? 0 : (p.y - y) / dt
  const distance = s.id === 1 && s.stage === 'bank' ? Math.hypot(p.x - x, p.z - z) : 0
  if (distance && !s.hop) s.heading = p.x > x ? 1.32 : -1.32
  if (s.id === 2 && Math.floor(x / 0.89) !== Math.floor(p.x / 0.89)) fx('rail')
  if (
    advanceMotion(
      s.m,
      p,
      s.heading,
      event,
      distance,
      s.id === 1 ? -0.17 : s.stage === 'roll' ? -0.02 : -0.21,
      false,
    )
  )
    fx('step')
}
export function guide(s) {
  const { stage, age, at } = s
  const hop = ['Space Hop', '←+Space Back', 'F Wave']
  if (stage === 'answer') {
    const hints = codes[at].map((v, i) => (i < s.reply.length ? '◆' : s.miss ? buttons[v] : '◇'))
    return ['Your turn　 ' + hints.join('　'), ['← Left', 'F Middle', '→ Right', 'Space Repeat']]
  }
  if (stage === 'timer')
    return [
      (s.pose === 2 ? 'Jump!' : 'Wave!') + '　' + Math.ceil(3 - age),
      age <= 2.73 ? ['F Wave', 'Space Jump'] : [],
    ]
  if (stage === 'listen')
    return ['Watch the lanterns　 ·　 ' + (at + 1) + ' of 3', ['← Left', 'F Middle', '→ Right']]
  return {
    bank:
      s.p.x > 0.68
        ? ['Jump to the first stepping stone', ['Space Jump']]
        : [
            s.approach ? 'Follow the cap across the brook' : 'There goes Arthur’s cap!',
            ['→ Follow', 'Space Jump'],
          ],
    cross: [at === 1 ? 'Follow the cap across the brook' : 'Hop onto the little ferry', hop],
    raft: ['Wave to start the waterwheel', ['F Wave']],
    ride: [age < 3.1 ? 'Across the millpond…' : 'Up we go!', ['F Wave']],
    up: ['Jump onto the old oak', ['Space Jump']],
    log: ['One more hop to the cap', hop],
    cap: ['Reach for Arthur’s cap', ['F Catch']],
    got: age < 0.58 ? ['Got it!', []] : ['Arthur’s ready to catch you', ['Space Leap']],
    catch: ['', []],
    arms: ['', []],
    home: ['Safe and sound', []],
    gust: ['', []],
    board: [age < 1.27 ? '' : 'One last job before dark…', []],
    roll: [
      at === 3 ? 'Ride together to the lookout' : 'Ride to the next dark signal',
      ['→ Roll', '← Reverse', 'Space Jump', 'F Wave'],
    ],
    retry: ['Once more, together…', []],
    shine: ['Signal ' + (at + 1) + ' is shining', []],
    photo: ['A picture for two', ['F Start timer']],
    print: ['Larch Station　 ·　 October 1987', ['S Save photo', 'F Retake']],
  }[stage]
}
