import { group, vec, box, oval, cyl, brass, iron, PI, sin, cos } from './art.js'
import { glow, merge, sign } from './world.js'
import { halo, lamp, disc, rod } from './scenery.js'
import { star, wheel } from './storm-art.js'
import { lit } from './surface.js'
import { ease } from './outings.js'
import {
  repair,
  floor,
  rooms,
  slot,
  camX,
  camY,
  canJump,
  step,
  drops,
  trackWalls,
  trackEnd,
  beats,
  pendulumLength,
  clockHands,
  swing,
  inZone,
} from './clock.js'
const [points, winders, cams, twins, pendulum] = rooms
const upper = 6 * step,
  blue = 0x107898,
  red = 0xc53620,
  teal = 0x105153,
  ink = 0x102934,
  wood = 0x7e4029,
  cream = 0xffdda0
const gold = lit(3.37, 1.78, 0.31),
  mint = lit(0.19, 2.29, 1.43),
  amber = lit(1.94, 0.75, 0.17),
  ice = lit(0.47, 1.46, 2.14)
function cog(parent, x, y, z, r, n = 16) {
  const o = wheel(parent, r, brass, n)
  merge(o, true)
  o.position.set(x, y, z)
  return o
}
export function locomotive(parent, color) {
  const o = group(parent)
  box(o, iron, 0, 0.075, 0, 0.577, 0.09, 0.25)
  box(o, color, -0.146, 0.234, 0, 0.208, 0.31, 0.219, 0.015)
  box(o, amber, -0.146, 0.286, 0.113, 0.116, 0.108, 0.012)
  box(o, brass, -0.146, 0.402, 0, 0.251, 0.04, 0.287)
  cyl(o, color, 0.093, 0.194, 0, 0.109, 0.291).rotation.z = PI / 2
  cyl(o, iron, 0.158, 0.331, 0, 0.063, 0.139, 0.038)
  cyl(o, brass, 0.158, 0.397, 0, 0.071, 0.035)
  oval(o, gold, 0.253, 0.222, 0.068, 0.043)
  for (const d of [-1, 1]) {
    disc(o, iron, d * 0.162, 0.047, 0.126, 0.095, 0.062)
    disc(o, brass, d * 0.162, 0.047, 0.168, 0.049, 0.033)
  }
  merge(o, true)
  return o
}
function hall(scene, g) {
  const gears = []
  function deck(a, b, h) {
    const w = b - a,
      x = (a + b) / 2
    for (let i = 0; i < 8; i++)
      box(g, i % 2 ? wood : 0x884932, x, h - 0.055, (i - 3.5) * 0.22, w, 0.109, 0.218)
    box(g, teal, x, h - 0.28, 0, w, 0.35, 1.77)
    for (const y of [-0.126, -0.39]) box(g, brass, x, h + y, 0.908, w, 0.033, 0.054)
    for (let j = a + 0.24; j < b; j += 0.58) disc(g, brass, j, h - 0.254, 0.902, 0.036, 0.043)
  }
  deck(154.92, cams + 0.47, 0)
  deck(camX(6) + 0.46, 199.35, upper)
  for (let i = 0; i < 66; i++) {
    const x = 155.61 + i * 0.678
    box(g, i % 2 ? 0x4a2624 : 0x562a21, x, 2.21, -2.6, 0.663, 11, 0.172)
    if (i % 2 === 0) box(g, wood, x, 2.21, -2.477, 0.064, 10, 0.061)
  }
  for (const h of [0.41, 3.86, 5.75]) {
    box(g, teal, 177, h, -2.29, 43.59, 0.243, 0.3)
    box(g, brass, 177, h - 0.08, -2.124, 43.59, 0.038, 0.037)
  }
  for (const x of [156.47, 162.92, 170.02, 174.2, 178.65, 182.06, 188.85, 196.61]) {
    const h = x < 171 ? 0 : x < 180 ? ((x - 171) * step) / 1.56 : upper
    box(g, teal, x, h + 1.92, -1.85, 0.188, 5.91, 0.4)
    for (const d of [-1, 1]) {
      rod(g, wood, [x, h + 2.89, -1.842], [x + 0.911 * d, h + 3.76, -1.842], 0.094)
      cyl(g, brass, x, h + 1.63 + d * 1.47, -1.85, 0.193, 0.121)
    }
    lamp(scene, x, h + 2.57, -1.466, 1.13)
    glow(scene, x, h + 2.57, -1.21, 2.18, 0xff8b2a, 0.42)
  }
  for (const x of [
    156.84, 162.47, 163.77, 169.64, 172.54, 175.38, 178.26, 181.53, 182.31, 188.31, 189.69, 195.8,
  ]) {
    const y = x < 171 ? 0 : x < 180 ? ((x - 171) * step) / 1.56 : upper
    gears.push(cog(scene, x, y + 1.51, -1.978, 0.8), cog(scene, x + 0.54, y + 2.575, -1.98, 0.49, 12))
  }
  for (let i = 0; i < 3; i++) {
    const h = 1.13 + i * 0.159
    rod(g, brass, [170.39, h, -1.623], [182.11, h + upper, -1.623], 0.047)
  }
  // A separate walkway carries Arthur beside the moving piston banks.
  rod(g, teal, [cams, -0.085, -1.036], [camX(6), upper - 0.085, -1.036], 0.097)
  const walkway = box(g, wood, (camX(6) + cams) / 2, upper / 2 - 0.059, -1.39, 9.55, 0.106, 0.553)
  walkway.rotation.z = Math.atan2(step, 1.56)
  const portals = [162.96, 169.99, 188.81].map((x) => {
    const o = group(scene, x, x > 180 ? upper : 0, 0)
    for (let i = 0; i < 8; i++)
      box(o, i % 2 ? brass : teal, 0, 0.313, (i - 3.5) * 0.208, 0.105, 0.533, 0.201)
    box(o, wood, 0, 0.605, 0, 0.164, 0.098, 1.71)
    return o
  })
  return (s) => {
    gears.forEach(
      (o, i) => (o.rotation.z = (i % 2 ? -1.5 : 1) * s.t * (0.042 + 0.29 * Math.min(1, s.job / 3))),
    )
    portals.forEach((o, i) => {
      const after = [1, 2, 4][i]
      o.position.y =
        (i === 2 ? upper : 0) - 0.956 * (s.job > after ? 1 : s.job === after ? ease(s.gate) : 0)
    })
  }
}
function frame(scene, g, x, h, w, title) {
  box(g, ink, x, h + 1.924, -1.518, w, 2.766, 0.308, 0.047)
  for (const d of [-1, 1]) {
    box(g, wood, x + d * w * 0.5, h + 1.924, -1.321, 0.14, 2.834, 0.209)
    box(g, brass, x, h + 1.924 + d * 1.32, -1.341, w, 0.075, 0.078)
    for (const k of [-1, 1]) disc(g, brass, x + d * w * 0.5, h + 1.924 + k * 1.26, -1.192, 0.059, 0.042)
  }
  sign(scene, x, h + 3.291, -1.145, 2.017, 0.363, title)
}
function trains(scene, g) {
  frame(scene, g, points, 0, 5.41, 'SIDING No. 2')
  const rings = []
  for (let i = 0; i < 7; i++) {
    const x = slot(0, i)
    sign(scene, x, 1.057, -0.697, 0.255, 0.214, String(i + 1))
    rings.push(halo(scene, gold, x, 1.697, -0.611, 0.365, 0.023))
    box(g, wood, x, 1.317, -0.943, 0.718, 0.107, 0.554, 0.025)
    if (i !== 3) {
      for (let k of [-1, 1])
        box(g, i < 3 ? blue : red, x, 2.389 + k * 0.058, -1.262, 0.24, 0.053, 0.057).rotation.z =
          k * (i < 3 ? 0.52 : -0.52)
    }
  }
  box(g, brass, points, 1.393, -0.931, 5.192, 0.059, 0.456)
  const cars = Array.from({ length: 6 }, (_, i) => locomotive(scene, i < 3 ? red : blue))
  let last
  return (s, dt) => {
    const board = s.boards[0],
      used = [0, 3]
    rings.forEach((ring, i) => {
      ring.visible = s.stage === 'points' && i === s.cursor
      if (board[i] === '.') return
      const side = +(board[i] === 'B'),
        car = cars[used[side]++],
        x = slot(0, i)
      car.scale.x = side ? -1 : 1
      car.visible = !(s.job > 0 && i === 6)
      car.position.x = last !== s ? x : car.position.x + (x - car.position.x) * (1 - Math.exp(-dt * 13))
      car.position.y = 1.47 + Math.min(0.49, Math.abs(x - car.position.x) * 0.59)
      car.position.z = -0.907
      if (s.stage === 'inside' && i === 2) {
        const knock = Math.min(Math.abs(s.age - 0.37), Math.abs(s.age - 0.68))
        car.position.x += 0.098 * Math.max(0, 1 - knock * 12)
      }
    })
    last = s
  }
}
function drums(scene, g) {
  frame(scene, g, winders, 0, 4.66, 'MAINSPRING')
  const hands = []
  for (let i = 0; i < 3; i++) {
    const x = slot(1, i),
      y = 2.115
    const gear = cog(scene, x, y, -1.177, 0.721)
    disc(g, cream, x, y, -1.031, 0.541, 0.078)
    const rim = halo(scene, brass, x, y, -0.961, 0.544, 0.031)
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      box(
        g,
        j ? ink : red,
        x + 0.44 * sin(a),
        y + 0.44 * cos(a),
        -0.963,
        0.052,
        j ? 0.099 : 0.161,
        0.033,
      ).rotation.z = -a
    }
    const o = group(scene, x, y, -0.913)
    box(o, red, 0, 0.193, 0, 0.065, 0.384, 0.041)
    disc(o, iron, 0, 0, 0.041, 0.076, 0.042)
    const ring = halo(scene, gold, x, y, -0.858, 0.689, 0.025)
    sign(scene, x, 1.056, -0.965, 0.974, 0.257, ['1+  2−', '2+  3+', '1−  3+'][i])
    sign(scene, x, 2.985, -0.95, 0.204, 0.196, String(i + 1))
    hands.push({ gear, o, ring, rim })
  }
  let last
  return (s, dt) => {
    hands.forEach(({ gear, o, ring, rim }, i) => {
      const n = s.boards[1][i],
        a = (-n * PI) / 3 - o.rotation.z
      o.rotation.z += Math.atan2(sin(a), cos(a)) * (last === s ? 1 - Math.exp(-dt * 14) : 1)
      gear.rotation.z = o.rotation.z
      ring.visible = s.stage === 'winders' && s.cursor === i
      rim.material = n === 0 ? mint : brass
    })
    last = s
  }
}
function pistons(scene, g) {
  const decks = []
  box(g, teal, cams + 4.68, -1.63, 0, 10.034, 0.323, 2.59)
  for (let i = 1; i <= 6; i++)
    for (let lane = -1; lane <= 1; lane++) {
      const o = group(scene, camX(i), 0, lane * 0.86)
      cyl(o, brass, 0, -2.01, 0, 0.134, 3.89, 0.174)
      cyl(o, teal, 0, -0.277, 0, 0.285, 0.289)
      box(o, wood, 0, -0.124, 0, 0.962, 0.229, 0.779, 0.045)
      const band = box(o, brass, 0, -0.115, 0, 0.984, 0.078, 0.798)
      const ring = halo(o, ice, 0, 0.026, 0, 0.301, 0.029)
      ring.rotation.x = PI / 2
      const drop = group(o, 0, 0.189, 0)
      oval(drop, gold, 0, 0, 0, 0.109, 0.111, 0.109)
      cyl(drop, gold, 0, 0.112, 0, 0.002, 0.195, 0.099)
      decks.push({ o, band, ring, drop, lane, i })
    }
  return (s) => {
    for (const { o, band, ring, drop, lane, i } of decks) {
      const next = s.stage === 'cams' && i === s.index + 1
      const h = camY(s, i, lane) - floor
      o.position.y = h + (i * step - h) * (next && lane === s.lane ? ease(s.hop?.u ?? 0) : 0)
      ring.visible = next && lane === s.lane && !s.hop
      ring.material = canJump(s) ? mint : ice
      band.material = i <= s.index ? mint : brass
      drop.visible = i > s.index && drops[i - 1] === lane
      drop.position.y = 0.225 + 0.061 * sin(s.t * 4 + i)
    }
  }
}
const cell = (i, n) => [
  twins + (i ? 1 : -1) * 1.397 + ((n % 4) - 1.5) * 0.536,
  upper + 1.905 + (1.5 - Math.floor(n / 4)) * 0.536,
]
function tracks(scene, g) {
  frame(scene, g, twins, upper, 5.395, 'TWIN TRACKS')
  const trains = []
  for (let i = 0; i < 2; i++) {
    for (let n = 0; n < 16; n++) {
      const [x, y] = cell(i, n)
      const wall = trackWalls[i].includes(n)
      box(g, wall ? wood : 0x22545a, x, y, -1.231, 0.51, 0.51, wall ? 0.267 : 0.132, 0.027)
      if (wall) disc(g, brass, x, y, -1.082, 0.055, 0.041)
      if (n === trackEnd[i]) star(scene, x, y, -0.954, 0.203)
    }
    const o = locomotive(scene, i ? blue : red)
    o.scale.set(i ? -0.76 : 0.76, 0.76, 0.76)
    trains.push(o)
  }
  let last
  return (s, dt) => {
    trains.forEach((o, i) => {
      const [x, y] = cell(i, s.boards[3][i])
      o.position.lerp(vec(x, y - 0.151, -0.803), last === s ? 1 - Math.exp(-dt * 20) : 1)
    })
    last = s
  }
}
function heart(scene, g) {
  const x = pendulum,
    y = upper + 2.78
  const outer = cog(scene, x, y, -1.941, 1.544, 36)
  disc(g, teal, x, y, -1.73, 1.317, 0.26)
  halo(g, brass, x, y, -1.531, 1.277, 0.069)
  disc(g, cream, x, y, -1.551, 1.217, 0.084)
  for (let i = 0; i < 60; i++) {
    const a = (i * PI) / 30
    box(
      g,
      ink,
      x + 1.082 * sin(a),
      y + 1.082 * cos(a),
      -1.48,
      i % 5 ? 0.014 : 0.052,
      i % 5 ? 0.056 : 0.137,
      0.026,
    ).rotation.z = -a
  }
  const hands = [0.636, 0.916].map((len, i) => {
    const o = group(scene, x, y, -1.43 + i * 0.046)
    box(o, ink, 0, len * 0.438, 0, 0.061, len, 0.036)
    return o
  })
  for (const d of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const u = x + d * (1.85 + 0.431 * i)
      box(g, teal, u, y - 0.354, -1.931, 0.424, 3.297, 0.202)
      for (let j = 0; j < 5; j++)
        box(g, amber, u, y - 1.61 + j * 0.633, -1.813, 0.337, 0.561, 0.053, 0.02)
    }
  }
  // Hang the rod behind the face. The weight rides on a forward spindle
  // below the rim, leaving all three clock hands free to turn.
  const arm = group(scene, x, y, -1.74)
  const bob = group(arm, 0, -pendulumLength, 0.58)
  rod(arm, brass, [0, -1.26, 0], [0, -pendulumLength, 0], 0.058)
  rod(arm, amber, [0, -1.32, 0.055], [0, -pendulumLength, 0.055], 0.012)
  disc(arm, brass, 0, -pendulumLength, 0.29, 0.064, 0.58)
  disc(bob, teal, 0, 0, 0, 0.241, 0.137)
  disc(bob, brass, 0, 0, 0.091, 0.211, 0.062)
  halo(bob, wood, 0, 0, 0.124, 0.17, 0.009)
  oval(bob, brass, 0, 0, 0.12, 0.153, 0.153, 0.047)
  disc(bob, teal, 0, 0, 0.17, 0.044, 0.016)
  const target = halo(scene, gold, x, y, -0.96, 0.298, 0.034)
  const lights = []
  for (let i = 0; i < 5; i++) {
    const angle = ((i - 2) * PI) / 6
    const u = x + 1.277 * sin(angle),
      h = y + 1.277 * cos(angle)
    halo(g, brass, u, h, -1.44, 0.088, 0.019)
    lights.push(disc(scene, iron, u, h, -1.44, 0.075, 0.035))
  }
  const second = group(scene, x, y, -1.346)
  box(second, red, 0, 0.423, 0, 0.027, 1.184, 0.035)
  oval(second, brass, 0, 0, 0, 0.085)
  const toy = locomotive(scene, red)
  // Carry the released engine behind the cast on a continuous sloping rail.
  const path = [
    [points + 2.22, 1.43],
    [points + 3.57, 0.235],
    [cams - 2.4, 0.235],
    [cams + 0.25, 1.12],
    [camX(6) + 0.42, upper + 1.12],
    [camX(6) + 1.64, upper + 0.235],
    [pendulum - 2.64, upper + 0.235],
    [pendulum - 1.93, upper + 0.47],
  ]
  for (let i = 1; i < path.length; i++)
    rod(g, brass, [...path[i - 1], -1.041], [...path[i], -1.041], 0.037)
  let previous
  const track = group(scene, x - 2.04, upper + 0.483, -0.861)
  box(track, wood, 0.77, -0.072, 0, 1.54, 0.093, 0.37)
  box(track, brass, 0.77, -0.023, 0, 1.54, 0.036, 0.397)
  const shine = glow(scene, x, y, -0.77, 5, 0xff9b34, 0.46)
  return (s, dt) => {
    const v = s.ending,
      a = beats[s.beat] ?? 0
    arm.rotation.z = swing(s)
    target.position.set(x + pendulumLength * sin(a), y - pendulumLength * cos(a), -0.96)
    target.visible = s.stage === 'pendulum'
    target.material = inZone(s) ? mint : gold
    lights.forEach((l, i) => (l.material = i < s.beat ? mint : iron))
    outer.rotation.z = v * PI
    const [hour, minute, tick] = clockHands(s)
    hands[0].rotation.z = hour
    hands[1].rotation.z = minute
    shine.material.opacity = 0.41 * v
    track.visible = v > 0.04
    track.scale.x = Math.max(0.01, ease(v * 2))
    second.visible = s.beat === 5
    second.rotation.z = tick
    toy.visible = s.job > 0
    const toyGoal = Math.min(pendulum - 1.93, Math.max(points + 2.22, s.p.x + 1.38))
    const u =
      previous === s && !v ? toy.position.x + (toyGoal - toy.position.x) * Math.min(1, dt * 6) : toyGoal
    previous = s
    const j = Math.max(
      1,
      path.findIndex((pair) => pair[0] >= u),
    )
    const [left, b] = path[j - 1],
      [c, d] = path[j]
    const progress = ease((v - 0.12) / 0.88)
    toy.position.set(
      u + (pendulum - 1.01 - u) * progress,
      b + ((d - b) * (u - left)) / (c - left) + 0.084,
      -1.041 + 0.19 * progress,
    )
    if (s.departing) {
      const take = ease(s.departing / 0.84)
      toy.position.z += 0.83 * take
      toy.position.y += 0.23 * sin(PI * take) - 0.31 * take
      toy.position.x += 0.7 * take
      toy.scale.setScalar(1.12 - 0.49 * take)
    } else toy.scale.setScalar(1 + 0.12 * v)
  }
}
export function workshop(parent) {
  const scene = group(parent),
    g = group(scene)
  const draw = [hall, trains, drums, pistons, tracks, heart].map((fn) => fn(scene, g))
  merge(g, true)
  scene.position.y = floor
  scene.visible = false
  const idle = repair()
  return (s, dt) => {
    scene.visible = s?.id === 6 || (s?.id === 5 && s.job === 4)
    if (s?.id !== 6) {
      // The balcony can see the edge of the west entrance.
      if (scene.visible) scene.visible = s.level >= 6
      if (scene.visible) for (const fn of draw) fn(idle, dt)
      return
    }
    for (const fn of draw) fn(s, dt)
  }
}
export function clockBird(s) {
  const { p, stage, height } = s
  let x = p.x + 0.95,
    y = height + 1.42,
    z = -0.276
  if (stage === 'points' || stage === 'winders' || stage === 'twins') {
    x = rooms[s.job] + (stage === 'winders' ? 2.54 : 2.952)
    y = height + 2.04 + 0.135 * sin(s.t * 2)
  } else if (stage === 'cams') {
    x = camX(s.index + 1) + 0.752
    y = height + 1.441
    z = 0.64 * drops[s.index] + 0.26
  } else if (s.job === 4 && stage !== 'hall') {
    x = pendulum + 1.924 - 0.628 * s.ending
    y = height + 1.22 + 0.43 * sin(PI * s.ending)
  }
  return [x, y, z]
}
// Match pointer hits to projected machinery, including the angled view over the pistons.
export function clockPick(s, camera, offset, x, y) {
  const project = (u, v, z) => vec(u, v, z).add(offset).project(camera)
  if (s.stage === 'pendulum' || s.stage === 'ontime') return 0
  if (s.stage === 'points' || s.stage === 'winders') {
    const wind = s.stage === 'winders'
    for (let i = 0; i < (wind ? 3 : 7); i++) {
      const u = slot(s.job, i),
        a = project(u, floor + (wind ? 2 : 1.64), -0.84)
      if (
        Math.abs(a.x - x) < Math.abs(project(u + (wind ? 0.748 : 0.37), floor + 1.7, -0.84).x - a.x) &&
        Math.abs(y - a.y) < (wind ? 0.508 : 0.346)
      )
        return i
    }
  }
  if (s.stage === 'cams') {
    let best = 0.32,
      hit = -1
    for (let i = -1; i <= 1; i++) {
      const a = project(camX(s.index + 1), camY(s, s.index + 1, i), i * 0.86)
      const d = Math.hypot((a.x - x) * camera.aspect, a.y - y)
      if (d < best) {
        hit = i + 1
        best = d
      }
    }
    return hit
  }
  if (s.stage === 'twins') {
    for (let i = 0; i < 2; i++) {
      const [u, v] = cell(i, s.boards[3][i])
      const a = project(u, v, -0.901),
        dx = (x - a.x) * camera.aspect,
        dy = y - a.y
      if (Math.abs(dx) < 0.859 && Math.abs(dy) < 0.86 && x <= project(twins, v, -0.901).x === (i === 0))
        return Math.abs(dx) > Math.abs(dy) ? (dx > 0 !== !!i ? 1 : 3) : dy > 0 ? 0 : 2
    }
  }
  return -1
}
