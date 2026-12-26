import { clamp, dt, approach } from './physics.js'
import { advanceMotion } from './motion.js'
import { ease, start } from './outings.js'
import { sites } from './rain.js'

export const snowNames = [
  'Frost Bells',
  'Mirror Lake',
  'The Parcel Lift',
  'The Snow Express',
  'A Sky for Three',
]
export const stops = [53.4, 57.8, 66.65, 71.8, 110]
export const base = 0.36,
  high = 1.63,
  finish = 104.8
// Fly in front of the telegraph, then wait just beyond its shelf. Tie the
// return to normal following distance to Pip's position so he can turn back.
export function shedFlight(s) {
  const u = s.stage === 'flakes' ? ease((s.age - 0.48) / 1.75) : 1
  const near = 1 - ease((s.p.x - sites[4]) / 3)
  const ahead = s.p.x + 0.96 + 1.18 * near
  const hover = s.height + 1.48 + 0.08 * near
  return [
    s.ax + (ahead - s.ax) * u,
    2.29 + (hover - 2.29) * u + 0.42 * Math.sin(Math.PI * u),
    (-0.29 + 0.94 * near) * ease(u / 0.45),
    u,
    0.4 + 0.95 * u - 1.91 * ease((u - 0.62) / 0.38),
  ]
}

// A short step in, nine seconds of performance, then time to stand and step back.
export const scarfDuration = 12.65
export function scarfPose(age) {
  const time = age - 1
  const approach = ease(age / 0.94)
  const rise = ease((time - 9) / 1.78)
  const leave = ease((age - 11.7) / 0.95)
  const weight = ease((age - 0.42) / 0.58) * (1 - ease((time - 9) / 1.6))
  return {
    time,
    rise,
    weight,
    planted: ease((time - 9) / 0.17) * (1 - ease((time - 10.45) / 0.4)),
    near: approach - leave,
    pace: 0.63 * Math.sin(Math.PI * (approach - leave)),
    camera: ease(age / 1.64) * (1 - ease((time - 8.88) / 2.77)),
    shoulder: ease((time - 6.76) / 1.11) - ease((time - 10.48) / 1.16),
  }
}
const tasks = ['bells', 'ice', 'balance', 'sled', 'stars']
export const bells = [
  [1, 3, 0, 2],
  [3, 1, 2, 0, 1],
]
export const weights = [1, 2, 4, 6, 8, 10]
export const posts = [5, 8, 15, 16, 21, 23, 24]
export const sparks = [4, 18, 27]
export const cell = 0.89
export const trail = [
  [4, 'jump'],
  [7.9, 'wave'],
  [11.9, 'jump'],
  [15.24, 'jump'],
  [19.75, 'wave'],
  [23, 'jump'],
  [26.15, 'wave'],
  [29.16, 'jump'],
]
export const nodes = [
  [-1.45, 1.89],
  [-0.76, 2.58],
  [0, 1.89],
  [0.76, 2.58],
  [1.45, 1.89],
  [-0.76, 1.2],
  [0.76, 1.2],
]
export const edges = [
  [0, 1],
  [1, 2],
  [2, 5],
  [5, 0],
  [2, 3],
  [3, 4],
  [4, 6],
  [6, 2],
  [1, 3],
]
const steps = [-6, 1, 6, -1]
const arrows = ['↑', '→', '↓', '←']
export function onIce(i) {
  return [stops[1] + cell * (i % 6), cell * (Math.floor(i / 6) - 2)]
}
export function slide(pos, got, d) {
  const line = []
  while (true) {
    const j = pos + steps[d]
    if (j < 0 || j >= 30 || posts.includes(j) || Math.abs((j % 6) - (pos % 6)) > 1) break
    line.push(j)
    pos = j
    const n = sparks.indexOf(j)
    if (n !== -1) got |= 1 << n
  }
  return { pos, got, line }
}
// Search from the player's current stopping point, including lights swept up mid-slide.
export function iceHint(pos, got) {
  const queue = [[pos, got, []]],
    seen = new Set()
  for (const [p, g, moves] of queue) {
    if (p === 17 && g === 7) return moves
    if (seen.has(p * 8 + g)) continue
    seen.add(p * 8 + g)
    for (let d = 0; d < 4; d++) {
      const next = slide(p, g, d)
      if (next.pos !== p) queue.push([next.pos, next.got, [...moves, d]])
    }
  }
  return null
}
export function totals(mask, perch) {
  const left = weights.reduce((a, n, i) => a + ((mask >> i) & 1) * n, 0)
  return [left + +(perch === -1), 31 - left + +(perch === 1)]
}
function equal(mask, perch) {
  const [a, b] = totals(mask, perch)
  return a === b && weights.filter((_, i) => mask & (1 << i)).length === 3
}
export function balanceHint(mask, perch) {
  let best
  for (let i = 0; i < 64; i++)
    for (const side of [-1, 1]) {
      if (!equal(i, side)) continue
      const moves = weights.map((_, k) => k).filter((k) => (i ^ mask) & (1 << k))
      if (side !== perch) moves.push(side === -1 ? 'left' : 'right')
      if (!best || moves.length < best.length) best = moves
    }
  return best
}
export function options(path) {
  const last = path.at(-1)
  return edges
    .filter(
      (e) => e.includes(last) && !path.some((v, j) => j && e.includes(v) && e.includes(path[j - 1])),
    )
    .map((e) => (e[0] === last ? e[1] : e[0]))
    .sort((a, b) => nodes[b][0] - nodes[a][0] || nodes[b][1] - nodes[a][1])
}
export function completion(path) {
  if (path.length === edges.length + 1) return []
  for (const n of options(path)) {
    const tail = completion([...path, n])
    if (tail) return [n, ...tail]
  }
  return null
}
export function snowfall(job = 0, from = null) {
  const s = start(2)
  Object.assign(s, {
    id: 4,
    job,
    stage: from ? 'flakes' : tasks[job],
    t: from?.t ?? 0,
    m: from?.m ?? s.m,
    heading: from ? -0.64 : 0.4,
    wave: from?.wave ?? 5,
    age: 0,
    season: from ? 0 : 10,
    ax: from?.ax ?? stops[job] - 1.56,
    pace: 0,
    notice: 0,
    hint: '',
    cursor: 0,
    round: 0,
    reply: [],
    lit: -1,
    flash: 0,
    playing: true,
    pos: 12,
    got: job > 1 ? 7 : 0,
    history: [],
    slide: null,
    thaw: job > 1 ? 1 : 0,
    mask: job > 2 ? 25 : 7,
    perch: job > 2 ? -1 : 0,
    height: job > 2 ? high : base,
    slow: false,
    next: job > 3 ? trail.length : 0,
    hop: 0,
    pulse: 0,
    rewind: null,
    path: [1],
    flight: null,
    ending: 0,
  })
  s.p.x = from?.p.x ?? stops[job]
  s.p.y = s.height
  return s
}
function enter(s, stage) {
  s.stage = stage
  s.age = 0
  s.notice = 0
  s.cursor = 0
}
function tip(s, message, seconds = 3) {
  s.hint = message
  s.notice = seconds
}
function won(s, fx) {
  s.wave = 0
  fx('ring')
  enter(s, s.job === 4 ? 'aurora' : 'success')
}
function select(s, k, n, fx) {
  if (!n) return
  if (k.choice === 0 || k.choice === 2) {
    s.cursor = (s.cursor + k.choice - 1 + n) % n
    s.notice = 0
    fx('click')
  }
}
export function bellAnswer(s) {
  return s.round ? [...bells[1]].reverse() : bells[0]
}
function chimes(s, k, fx) {
  const pattern = bells[s.round]
  if (s.playing) {
    const i = Math.floor((s.age - 0.77) / 0.88)
    const lit = i >= 0 && (s.age - 0.77) % 0.88 < 0.51 ? (pattern[i] ?? -1) : -1
    if (lit !== s.lit && lit >= 0) fx('frost', lit)
    s.lit = lit
    if (s.age > 0.9 + 0.88 * pattern.length) {
      s.playing = false
      s.age = 0
      s.lit = -1
    }
    return
  }
  if (k.jump) {
    s.playing = true
    s.age = 0
    s.lit = -1
    s.notice = 0
    return
  }
  const answer = bellAnswer(s)
  select(s, k, 4, fx)
  if (k.hint) tip(s, 'Next, ring bell ' + (answer[s.reply.length] + 1))
  if (k.action) {
    s.wave = 0
    s.lit = s.cursor
    s.flash = 0.34
    if (s.cursor !== answer[s.reply.length]) {
      fx('click')
      tip(s, 'Try another bell. Space replays the pattern.', 1.65)
      return
    }
    s.reply.push(s.cursor)
    fx('frost', s.cursor)
    s.notice = 0
    if (s.reply.length === pattern.length) {
      if (s.round) won(s, fx)
      else {
        s.round = 1
        s.reply = []
        s.age = -0.68
        s.playing = true
        s.cursor = 0
        fx('chirp')
      }
    }
  }
  if ((s.flash -= dt) <= 0) s.lit = -1
}
function lake(s, k, fx) {
  if (!s.slide) {
    if (k.hint) {
      const moves = iceHint(s.pos, s.got)
      tip(
        s,
        moves
          ? 'Slide ' + arrows[moves[0]] + ' next　·　' + moves.length + ' moves to the far bank'
          : 'Press Q to undo the last slide',
      )
    }
    if (k.undo && s.history.length) {
      s.notice = 0
      const back = s.history.pop()
      s.slide = { ...back, undo: true, u: 0, from: s.pos }
    } else if (k.direction >= 0) {
      const move = slide(s.pos, s.got, k.direction)
      if (move.line.length) {
        s.history.push({
          pos: s.pos,
          got: s.got,
          line: [...move.line.slice(0, -1).reverse(), s.pos],
        })
        s.slide = { ...move, u: 0, from: s.pos }
        s.notice = 0
        fx('skate')
      } else tip(s, 'Try a different direction', 0.8)
    }
  }
  const glide = s.slide
  if (!glide) return
  const [x, z] = onIce(glide.from),
    [tx, tz] = onIce(glide.pos)
  glide.u = clamp(glide.u + dt / (0.27 + 0.139 * glide.line.length))
  const u = glide.u * (1.48 - 0.48 * glide.u)
  s.p.x = x + (tx - x) * u
  s.p.z = z + (tz - z) * u
  s.heading = Math.atan2(tx - x, tz - z)
  if (!glide.undo) {
    for (const i of glide.line.slice(0, Math.round(u * glide.line.length))) {
      const j = sparks.indexOf(i)
      if (j >= 0 && !(s.got & (1 << j))) {
        s.got |= 1 << j
        fx('chirp')
      }
    }
  }
  if (glide.u === 1) {
    s.pos = glide.pos
    s.got = glide.got
    s.slide = null
    fx('click')
    if (s.pos === 17 && s.got === 7) won(s, fx)
  }
}
function lift(s, k, fx) {
  select(s, k, 6, fx)
  if (k.action) {
    s.mask ^= 1 << s.cursor
    s.wave = 0
    fx('click')
    s.notice = 0
  }
  if (k.jump) {
    s.perch = s.perch === -1 ? 1 : -1
    fx('chirp')
    s.notice = 0
  }
  if (k.hint) {
    const next = balanceHint(s.mask, s.perch)[0]
    tip(
      s,
      typeof next === 'number'
        ? 'Move parcel ' + weights[next] + ' to the other side'
        : 'Send Robin to the ' + next + ' perch',
    )
  }
  if (equal(s.mask, s.perch)) won(s, fx)
}
export function upcoming(s) {
  const obstacle = trail[s.next]
  return obstacle ? { kind: obstacle[1], gap: stops[3] + obstacle[0] - s.p.x } : null
}
function race(s, k, fx) {
  const p = s.p
  if (k.hint) {
    s.slow = !s.slow
    fx('click')
  }
  if (s.rewind) {
    const r = s.rewind
    r.time += dt
    p.x = r.start + (r.end - r.start) * ease(r.time / 0.89)
    if (r.time > 0.93) {
      s.rewind = null
      s.notice = 0
    }
    return
  }
  const speed = s.slow ? 1.46 : 2.92
  if (k.jump && !s.hop) {
    s.hop = 0.001
    fx('jump')
  }
  if (k.action) {
    s.pulse = 1.57
    s.wave = 0
    fx('wave')
  }
  s.pulse = Math.max(0, s.pulse - speed * dt)
  p.x = Math.min(finish, p.x + speed * dt)
  if (s.hop) {
    s.hop += speed * dt
    const u = clamp(s.hop / 2.29)
    p.y = high + 3.2 * u * (1 - u)
    if (u === 1) {
      s.hop = 0
      fx('land')
    }
  }
  const next = upcoming(s)
  if (next && next.gap <= 0) {
    if (next.kind === 'jump' ? p.y > high + 0.31 : s.pulse > 0) {
      s.next++
      fx('tap')
    } else {
      fx('land')
      s.hop = 0
      s.pulse = 0
      p.y = high
      s.rewind = { start: p.x, end: p.x - 2.66, time: 0 }
    }
  }
  // Only the riding stage advances the jump, even after the sled stops.
  if (p.x >= finish && !s.hop) won(s, fx)
}
function drawStars(s, k, fx) {
  if (s.flight) {
    s.flight.u += dt / 0.52
    if (s.flight.u >= 1) {
      s.flight = null
      if (s.path.length > edges.length) won(s, fx)
    }
    return
  }
  const moves = options(s.path)
  select(s, k, moves.length, fx)
  if (k.hint) {
    const next = completion(s.path)
    tip(s, next ? 'Fly to star ' + (next[0] + 1) + ' next' : 'This path is blocked. Undo with Q.')
  }
  if (k.undo && s.path.length > 1) {
    const from = s.path.pop()
    s.flight = { from, to: s.path.at(-1), u: 0 }
    s.cursor = 0
    s.notice = 0
    fx('click')
  } else if (k.action && moves.length) {
    s.flight = { from: s.path.at(-1), to: moves[s.cursor], u: 0 }
    s.path.push(moves[s.cursor])
    s.cursor = 0
    s.notice = 0
    s.wave = 0
    fx('chirp')
  }
}
export function winterTick(s, k, fx) {
  const { stage, p, job } = s,
    old = p.x,
    oldZ = p.z,
    oldY = p.y,
    oldA = s.ax
  s.t += dt
  s.age += dt
  s.wave += dt
  s.season += dt
  s.notice = Math.max(0, s.notice - dt)
  const u = s.age
  if (stage === 'flakes') {
    if (u > 0.91 && u - dt <= 0.91) fx('chirp')
    if (u > 2.35) enter(s, 'path')
  } else if (stage === 'path') {
    const west = [sites[4], stops[0], onIce(17)[0], stops[2], finish][job]
    p.vx = approach(p.vx, k.x * (k.walk ? 1.14 : 2.62), dt * 21)
    p.x = clamp(p.x + p.vx * dt, west, stops[job])
    if (k.x) s.heading = k.x * 1.32
    if (k.action) {
      s.wave = 0
      fx('wave')
    }
    if (p.x >= stops[job]) {
      p.vx = 0
      s.heading = 0.31
      enter(s, tasks[job])
    }
  } else if (stage === 'bells') chimes(s, k, fx)
  else if (stage === 'ice') lake(s, k, fx)
  else if (stage === 'balance') lift(s, k, fx)
  else if (stage === 'sled') {
    if (k.hint) s.slow = !s.slow
    if (k.action) {
      enter(s, 'riding')
      fx('rail')
    }
  } else if (stage === 'riding') race(s, k, fx)
  else if (stage === 'stars') drawStars(s, k, fx)
  else if (stage === 'success') {
    if (job === 1) s.thaw = ease(u / 0.68)
    if (job === 2) s.height = p.y = base + (high - base) * ease((u - 0.35) / 2.47)
    if (u > [1.87, 3.07, 3.23, 1.52][job]) {
      s.job++
      enter(s, 'path')
    }
  } else if (stage === 'aurora') {
    s.ending = ease(u / 3.75)
    if (u > 3.79) {
      s.done = true
      s.wave = 0
      enter(s, 'together')
      fx('chirp')
    }
  } else if (stage === 'together' && u >= 3.4) {
    enter(s, 'scarf')
  } else if (stage === 'scarf') {
    if (u >= 1 + 148 / 24 && u - dt < 1 + 148 / 24) fx('tap')
    if (u >= 1 + 188 / 24 && u - dt < 1 + 188 / 24) fx('chirp')
  } else if (stage === 'together' && k.action) {
    s.wave = 0
    fx('chirp')
  }
  if (stage === 'riding') s.ax = p.x - 1.56
  else if (stage !== 'ice' && !(stage === 'success' && job === 1 && u < 0.62))
    s.ax = approach(s.ax, p.x - 1.56, dt * 2.38)
  s.pace = approach(s.pace, Math.abs(s.ax - oldA) > 0.001 && stage !== 'riding' ? 1 : 0, dt * 7)
  if (!['ice', 'path', 'flakes'].includes(stage))
    s.heading = stage === 'riding' ? 1.11 : stage === 'together' || stage === 'scarf' ? -0.14 : 0.39
  p.ground = !s.hop
  p.vy = (p.y - oldY) / dt
  const distance = stage === 'path' ? Math.hypot(p.x - old, p.z - oldZ) : 0
  if (
    advanceMotion(
      s.m,
      p,
      s.heading,
      '',
      distance,
      stage === 'ice' ? 0.08 : stage === 'path' ? -0.08 : -0.21,
      false,
    )
  )
    fx('step')
}
export function winterGuide(s) {
  const { stage, job } = s
  let info
  if (stage === 'bells') {
    const reverse = s.round === 1
    info = s.playing
      ? [
          reverse ? 'Watch carefully. This time, play it backwards.' : 'Watch which bells Robin rings',
          [],
        ]
      : [
          (reverse ? 'In reverse' : 'In order') +
            '　·　' +
            bellAnswer(s)
              .map((n, i) => (s.reply[i] === n ? '◆' : '◇'))
              .join(' '),
          ['←→ Choose', 'F Ring', 'Space Replay', 'H Hint'],
        ]
  } else if (stage === 'ice') {
    info = [
      s.got === 7
        ? 'Slide to the gold exit on the right'
        : 'Collect three stars. Slide until you hit a stop.',
      ['↑←↓→ Slide', 'Q Undo', 'H Hint'],
    ]
  } else if (stage === 'balance') {
    const [l, r] = totals(s.mask, s.perch)
    info = [
      'Balance three per side. Robin adds 1.　 ' + l + '  :  ' + r,
      ['←→ Choose', 'F Move', 'Space Move Robin', 'H Hint'],
    ]
  } else if (stage === 'riding') {
    const n = upcoming(s)
    info = [
      s.rewind
        ? 'Back up and try that one again'
        : !n
          ? 'Almost there!'
          : n.kind === 'jump'
            ? n.gap > 1.94
              ? 'Get ready to jump'
              : 'Jump now!'
            : n.gap > 1.54
              ? 'Get ready to wave'
              : 'Wave now!',
      ['Space Jump', 'F Wave', s.slow ? 'H Full speed' : 'H Slow down'],
    ]
  } else if (stage === 'stars') {
    const moves = options(s.path)
    info = [
      !moves.length && !s.flight
        ? 'No unused line here. Undo a move.'
        : 'Trace each line once　·　' + (s.path.length - 1) + ' / ' + edges.length,
      ['←→ Aim', 'F Send Robin', 'Q Undo', 'H Hint'],
    ]
  } else
    info = {
      flakes: ['The first snow…', []],
      path: [
        [
          'Follow Robin into the snow',
          'Find the three fallen stars',
          'Bring the starlight to the lift',
          'Board the night sled',
          'Follow Robin to the summit',
        ][job],
        ['→ Walk', 'F Wave'],
      ],
      sled: [
        'Jump the drifts. Wave at the signals.',
        ['F Depart', s.slow ? 'H Full speed' : 'H Slow down'],
      ],
      success: [
        [
          'The frozen gate opens',
          'The ice bridge is ready, Arthur!',
          'All aboard the parcel lift',
          'Next stop, the summit',
        ][job],
        [],
      ],
      aurora: ['', []],
      scarf: ['', []],
      together: ['The first snowfall　 ·　 Larch Valley', ['F Wave']],
    }[stage]
  return [s.notice ? s.hint : info[0], info[1]]
}
