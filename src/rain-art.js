import * as T from 'three'
import { group, vec, add, paint, mesh, box, oval, cyl, brass, iron, PI, sin, cos } from './art.js'
import { glow, merge, sign, plank } from './world.js'
import { rod, disc, halo, lamp } from './scenery.js'
import { lit } from './surface.js'
import { clamp } from './physics.js'
import { ease } from './outings.js'
import { aligned, sites, flow, canJump, floatHeight, targetBand, rainStart } from './rain.js'
const gold = lit(3.2, 1.5, 0.33),
  blue = lit(0.18, 2.16, 2.71),
  warm = lit(4.3, 2.26, 0.64),
  red = lit(2.58, 0.15, 0.036)
const wood = 0x673934,
  rust = 0xa34930,
  teal = 0x15545b,
  slate = 0x223049,
  ink = 0x102331
const copper = paint(0xbc6242, 0.48, 0.34),
  steel = paint(0x537083, 0.54, 0.28)
const basic = (color) => new T.MeshBasicMaterial({ color })
const dark = paint(0x204052, 0.43, 0.4)
function cursor(g, x, y, z, w, h) {
  const o = group(g, x, y, z)
  for (let d of [-1, 1]) {
    box(o, gold, 0, (d * h) / 2, 0, w + 0.03, 0.024, 0.02)
    box(o, gold, (d * w) / 2, 0, 0, 0.024, h, 0.02)
  }
  cyl(o, gold, 0, h / 2 + 0.097, 0, 0.084, 0.114, 0, 4)
  return o
}
function gear(g, x, y, z, r, n = 14) {
  const wheel = group(g, x, y, z)
  halo(wheel, copper, 0, 0, 0, r * 0.78, r * 0.108)
  disc(wheel, brass, 0, 0, 0, r * 0.23, 0.081)
  for (let j = 0; j < n; j++) {
    const a = (2 * PI * j) / n
    box(wheel, brass, r * 0.91 * cos(a), r * 0.91 * sin(a), 0, r * 0.18, r * 0.157, 0.069).rotation.z =
      a
    if (j % 2 === 0)
      box(
        wheel,
        copper,
        r * 0.42 * cos(a),
        r * 0.42 * sin(a),
        0,
        r * 0.61,
        r * 0.094,
        0.058,
      ).rotation.z = a
  }
  return wheel
}
function receiver(scene, g) {
  const x = sites[0] + 0.34
  for (let d of [-1, 1]) {
    box(g, teal, x + d * 0.8, 0.94, -0.97, 0.09, 1.32, 0.16)
    rod(g, steel, [x + d * 0.61, 1.91, -1], [x + d * 1.01, 2.67, -1], 0.022)
    oval(g, brass, x + d * 1.01, 2.67, -1, 0.047)
  }
  box(g, wood, x, 1.58, -1, 2.24, 1.21, 0.39, 0.084)
  box(g, brass, x, 1.58, -0.781, 2.09, 1.061, 0.062, 0.046)
  box(g, teal, x, 1.58, -0.742, 2.04, 1.013, 0.057, 0.04)
  box(g, ink, x, 1.74, -0.702, 1.88, 0.433, 0.04, 0.03)
  for (let i = 0; i <= 30; i++)
    box(g, 0xffdfa3, x - 0.84 + i * 0.056, 1.61, -0.665, 0.011, i % 5 ? 0.079 : 0.157, 0.009)
  for (let d of [-1, 1]) {
    disc(g, brass, x + d * 0.789, 1.31, -0.653, 0.135, 0.14)
    disc(g, iron, x + d * 0.789, 1.31, -0.57, 0.098, 0.03)
  }
  for (let j = -2; j <= 2; j++) box(g, ink, x, 1.31 + 0.038 * j, -0.69, 0.49, 0.02, 0.016)
  sign(scene, x, 2.38, -1, 1.46, 0.31, 'NIGHT WIRE')
  const band = box(scene, blue, x, 1.77, -0.678, 0.224, 0.33, 0.012)
  const needle = box(scene, gold, x, 1.743, -0.63, 0.031, 0.4, 0.024)
  const dots = [-1, 0, 1].map((d) => disc(scene, red, x + 0.32 * d, 2.03, -0.7, 0.045, 0.03))
  const signal = lamp(scene, x + 1.39, 1.84, -0.94, 0.88)
  cyl(g, iron, x + 1.39, 0.99, -0.94, 0.041, 1.43)
  const barrier = group(scene, x + 1.63, 0.824, -0.76)
  cyl(g, teal, x + 1.63, 0.57, -0.76, 0.094, 0.65)
  for (let j = 0; j < 8; j++)
    box(barrier, j % 2 ? rust : 0xffdfa2, 0, 0, 0.11 + j * 0.21, 0.072, 0.09, 0.211)
  return (s) => {
    const beat = s.age % 3
    signal(s.locked === 3 || (beat > 0.31 && beat < 0.46) || (beat > 0.61 && beat < 0.77))
    barrier.rotation.x = -s.gate * PI * 0.51
    needle.position.x = x + (s.dial - 0.5) * 1.68
    band.position.x = x + (targetBand(s) - 0.5) * 1.68
    needle.material = aligned(s) ? basicBlack : gold
    dots.forEach((o, i) => (o.material = i < s.locked ? warm : dark))
  }
}
const basicBlack = basic(0x1f253b)
function cutting(scene, g) {
  const floats = []
  for (let i = 1; i <= 4; i++) {
    const o = group(scene, 24.6 + 1.2 * i, 0, 0)
    box(o, teal, 0, -0.218, 0, 0.916, 0.312, 1.4, 0.05)
    for (let j = -2; j <= 2; j++)
      box(o, j % 2 ? 0xad5734 : 0xbb6945, 0, -0.044, j * 0.26, 0.975, 0.088, 0.255, 0.008)
    for (let d of [-1, 1]) {
      box(o, brass, d * 0.327, -0.203, 0, 0.056, 0.37, 1.438)
      cyl(g, iron, o.position.x + 0.49 * d, -0.32, -0.71, 0.048, 2.12)
      cyl(g, copper, o.position.x + 0.49 * d, 0.764, -0.71, 0.075, 0.096)
    }
    const stripe = box(o, blue, 0, -0.123, 0.718, 0.48, 0.042, 0.02)
    const ring = mesh(o, new T.TorusGeometry(0.249, 0.015, 8, 32), gold, 0, 0.014, 0)
    ring.rotation.x = PI / 2
    floats.push({ o, stripe, ring })
  }
  const walk = group(scene, 27.6, 0, -0.98)
  box(walk, teal, 0, -0.123, 0, 6, 0.235, 0.63)
  box(walk, brass, 0, -0.118, 0.32, 6, 0.033, 0.02)
  for (let i = 0; i < 25; i++) box(walk, wood, -2.88 + i * 0.24, -0.03, 0, 0.233, 0.06, 0.64)
  for (let x of [24.64, 30.56]) {
    cyl(g, steel, x, 1.09, -1.23, 0.046, 1.67)
    box(g, teal, x, 1.95, -0.991, 0.13, 0.12, 0.58)
    lamp(scene, x, 2.25, -0.89, 0.81)
  }
  sign(scene, 27.62, 1.89, -2.56, 2.32, 0.414, 'LARCH CUTTING')
  for (let d of [-1, 1]) cyl(g, wood, 27.62 + d * 0.87, 0.6, -2.73, 0.065, 2.65)
  for (let i = 0; i < 36; i++) {
    const x = 24.7 + i * 0.16,
      h = 0.22 + 0.24 * cos(i)
    cyl(g, 0x617a58, x, 0.18 + h, -2 - 0.26 * sin(i), 0.02, 0.79)
    if (i % 3 === 0) cyl(g, rust, x, 0.62 + h, -2 - 0.26 * sin(i), 0.048, 0.24)
  }
  return (s) => {
    walk.position.y = -0.32 + 0.68 * s.catchup
    for (let i = 0; i < 4; i++) {
      const { o, ring, stripe } = floats[i]
      const height = floatHeight(s, i + 1)
      o.position.y = height
      stripe.material = i < s.step ? blue : height > 0.3 ? gold : dark
      ring.visible = i === s.step && canJump(s)
      ring.scale.setScalar(1 + 0.112 * sin(s.t * 6))
    }
  }
}
function pump(scene, g) {
  const x = sites[2] + 0.34,
    y = 1.648,
    z = -0.72
  box(g, brass, x, y, z - 0.18, 2.045, 1.457, 0.23, 0.044)
  box(g, ink, x, y, z - 0.042, 1.976, 1.39, 0.1, 0.042)
  for (let d of [-1, 1]) {
    cyl(g, teal, x + 0.84 * d, 0.66, z - 0.14, 0.069, 0.76)
    const ux = x + 1.1 * d,
      uy = y - 0.292 * d
    box(g, copper, ux, uy, z, 0.49, 0.152, 0.11)
    box(g, d === -1 ? blue : gold, ux, uy, z + 0.066, 0.36, 0.067, 0.03)
    cyl(g, copper, ux + 0.214 * d, (uy + 0.22) / 2, z, 0.073, uy - 0.22)
    oval(g, copper, ux + 0.214 * d, uy, z, 0.092)
    for (let a = 0; a < 3; a++) cyl(g, brass, ux + 0.214 * d, 0.54 + 0.34 * a, z, 0.091, 0.052)
  }
  sign(scene, x, 2.65, -1, 1.89, 0.34, 'PUMP  No. 2')
  const pipes = []
  for (let i = 0; i < 6; i++) {
    const u = x + ((i % 3) - 1) * 0.587,
      v = y + (i < 3 ? 0.294 : -0.294)
    box(g, teal, u, v, z, 0.553, 0.547, 0.052, 0.023)
    const o = group(scene, u, v, z + 0.063),
      segments = []
    for (let d = 0; d < 2; d++) {
      const side = group(o)
      side.rotation.z = (-PI * d) / 2
      box(side, copper, 0, 0.146, 0, 0.204, 0.296, 0.062)
      segments.push(box(side, steel, 0, 0.146, 0.04, 0.112, 0.302, 0.025))
      box(side, brass, 0, 0.235, 0.038, 0.229, 0.033, 0.019)
    }
    disc(o, copper, 0, 0, 0, 0.104, 0.083)
    segments.push(disc(o, steel, 0, 0, 0.051, 0.061, 0.014))
    sign(scene, u - 0.184, v - 0.182, z + 0.134, 0.16, 0.142, String(i + 1))
    pipes.push({ o, segments })
  }
  const mark = cursor(scene, x, y, z + 0.169, 0.552, 0.552)
  const turbine = gear(scene, x + 1.92, 1.2, -1.18, 0.42)
  const water = group(scene)
  box(water, paint(0x275871, 0.09, 0.37), 36.62, 0, 0, 3.81, 0.53, 2.1)
  for (let i = 0; i < 60; i++)
    box(
      water,
      i % 3 ? 0x527c89 : 0x90b1bb,
      34.94 + 3.28 * ((i * 0.236) % 1),
      0.268,
      1.94 * ((i * 0.396) % 1) - 0.97,
      0.07 + 0.23 * cos(i) ** 2,
      0.005,
      0.021,
    )
  return (s) => {
    const { seen } = flow(s.tiles)
    pipes.forEach(({ o, segments }, i) => {
      o.rotation.z = (-PI * s.tiles[i]) / 2
      for (const part of segments) part.material = seen.includes(i) ? blue : steel
    })
    mark.visible = s.stage === 'pump'
    mark.position.x = x + ((s.cursor % 3) - 1) * 0.587
    mark.position.y = y + (s.cursor < 3 ? 0.294 : -0.294)
    turbine.rotation.z = -s.drain * 10
    water.position.y = 0.37 - s.drain * 0.75
  }
}
function token(g, x, y, z, i, r, m) {
  if (i === 1) disc(g, m, x, y, z, r, 0.024)
  if (i === 2) cyl(g, m, x, y, z, r * 1.23, 0.027, r * 1.23, 3).rotation.x = -PI / 2
  if (i === 3) box(g, m, x, y, z, r * 1.47, r * 1.47, 0.022).rotation.z = PI / 4
}
function crane(scene, g) {
  const x = sites[3] + 0.34
  const shade = [ink, 0xdf4024, 0x2187a4, 0xdd9827]
  const ux = (i) => x + (i - 1.5) * 0.784
  for (let d of [-1, 1]) {
    box(g, teal, x + d * 1.75, 1.46, -1.09, 0.16, 2.42, 0.28)
    for (let k = 0; k < 8; k++) disc(g, brass, x + d * 1.75, 0.57 + k * 0.26, -0.929, 0.027, 0.025)
    rod(g, iron, [x + 1.75 * d, 2, -1], [x + 1.21 * d, 2.59, -1], 0.055)
  }
  box(g, iron, x, 2.646, -1, 3.94, 0.205, 0.31)
  box(g, brass, x, 2.6, -0.828, 3.94, 0.036, 0.021)
  sign(scene, x, 2.96, -1, 1.97, 0.307, 'PARCEL HOIST')
  box(g, wood, x, 0.94, -1, 3.29, 0.305, 0.57, 0.026)
  const crates = []
  for (let i = 0; i < 4; i++) {
    const n = i + 1
    box(g, ink, ux(i), 0.936, -0.696, 0.773, 0.233, 0.046)
    if (n !== 4) token(g, ux(i), 0.93, -0.653, n, 0.093, warm)
    else box(g, brass, ux(i), 0.93, -0.65, 0.16, 0.026, 0.02)
    sign(scene, ux(i) + 0.25, 0.933, -0.65, 0.155, 0.15, String(n))
    if (n === 4) continue
    const o = group(scene)
    box(o, shade[n], 0, 0, 0, 0.584, 0.484, 0.44, 0.038)
    for (let d of [-1, 1]) {
      box(o, brass, 0.237 * d, 0, 0, 0.035, 0.502, 0.461)
      box(o, wood, 0, 0.21 * d, 0, 0.59, 0.04, 0.47)
    }
    token(o, 0, 0, 0.237, n, 0.139, warm)
    box(o, steel, 0, 0.246, 0, 0.269, 0.046, 0.2)
    crates.push(o)
  }
  const head = group(scene),
    rope = cyl(scene, steel, x, 2.3, -0.67, 0.02, 1)
  box(head, 0xaf3122, 0, 0, 0, 0.449, 0.187, 0.34, 0.04)
  box(head, gold, 0, -0.049, 0.177, 0.318, 0.026, 0.016)
  for (const d of [-1, 1]) box(head, steel, 0.162 * d, -0.1, 0, 0.107, 0.144, 0.35)
  const selected = cursor(scene, x, 0.955, -0.55, 0.716, 0.277)
  return (s) => {
    const u = ux(s.magnet),
      h = 2.351 - (s.lift ? 0.579 * sin(PI * clamp(s.lift.age / 0.82)) : 0)
    head.position.set(u, h, -0.682)
    rope.position.set(u, (h + 2.65) / 2, -0.682)
    rope.scale.y = 2.65 - h
    selected.visible = s.stage === 'crane'
    selected.position.x = ux(s.cursor)
    crates.forEach((o, i) => {
      const held = s.load === i + 1
      o.position.set(held ? u : ux(s.bins.indexOf(i + 1)), held ? h - 0.43 : 1.344, -0.682)
    })
  }
}
export function robin(scene) {
  const o = group(scene)
  oval(o, copper, 0, 0, 0, 0.175, 0.208, 0.145)
  oval(o, 0xe73b11, 0, -0.012, 0.072, 0.144, 0.157, 0.099)
  oval(o, 0x492431, 0, 0.162, 0, 0.186, 0.168, 0.161)
  oval(o, copper, 0, 0.184, 0.034, 0.179, 0.143, 0.147)
  cyl(o, brass, 0, 0.117, 0.213, 0.001, 0.133, 0.051, 8).rotation.x = PI / 2
  const wings = []
  for (let d of [-1, 1]) {
    disc(o, ink, d * 0.083, 0.196, 0.159, 0.064, 0.037)
    halo(o, brass, d * 0.083, 0.196, 0.182, 0.059, 0.009)
    oval(o, warm, d * 0.083, 0.196, 0.186, 0.026)
    const wing = group(o, d * 0.142, 0.068, 0)
    wings.push(wing)
    for (let i = 0; i < 3; i++)
      oval(
        wing,
        i === 1 ? brass : teal,
        d * (0.035 + i * 0.027),
        -0.087,
        -0.072 + i * 0.065,
        0.044,
        0.139 - i * 0.016,
        0.046,
      )
    rod(o, brass, [d * 0.052, -0.142, 0], [d * 0.052, -0.236, 0.02], 0.011)
    box(o, brass, d * 0.052, -0.238, 0.054, 0.054, 0.02, 0.091)
  }
  for (let j = -1; j <= 1; j++)
    oval(o, teal, j * 0.049, -0.054, -0.182, 0.043, 0.036, 0.17).rotation.x = -0.45
  cyl(o, brass, 0, 0.325, 0, 0.013, 0.131)
  oval(o, gold, 0, 0.394, 0, 0.034)
  return { o, wings }
}
function shed(scene, g) {
  const x = sites[4] + 0.27
  const shutter = group(scene, 42.72, 0, 0)
  for (let i = 0; i < 17; i++)
    box(shutter, i % 2 ? teal : 0x1b4a53, 0, 0.441 + i * 0.151, 0, 0.147, 0.15, 2.43)
  box(shutter, brass, 0, 0.408, 0, 0.18, 0.094, 2.49)
  box(g, wood, 42.72, 3.08, 0, 0.33, 0.261, 3.2)
  sign(scene, 42.72, 3.08, 1.51, 1.68, 0.346, 'SHED  7')
  for (let j = 0; j < 21; j++)
    box(g, j % 2 ? 0x803b2d : 0x904c38, 46.8, 0.383 + 0.171 * j, -1.67, 8.32, 0.165, 0.13)
  for (let i = 0; i < 6; i++) {
    const u = 42.84 + i * 1.59
    box(g, wood, u, 1.94, -1.46, 0.116, 3.36, 0.34)
    box(g, wood, u, 3.33, -0.22, 0.154, 0.184, 2.64)
    rod(g, wood, [u, 2.56, -1.31], [u, 3.37, -0.48], 0.082)
    if (i === 1 || i === 4) {
      box(g, ink, u, 1.98, -1.22, 1.2, 1.79, 0.14)
      for (let d of [-1, 1])
        for (let k = -1; k <= 1; k++)
          box(g, basic(0x426184), u + d * 0.273, 1.98 + 0.552 * k, -1.122, 0.493, 0.481, 0.057)
    }
  }
  box(g, ink, 46.79, 3.67, -0.14, 8.69, 0.273, 3.31)
  box(g, teal, 46.79, 3.45, 1.44, 8.69, 0.188, 0.185)
  for (let j = 0; j < 7; j++) {
    const u = 43.57 + j
    cyl(g, iron, u, 3.04, -1.19, 0.011, 0.81)
    if (j % 2 === 0) lamp(scene, u, 2.88, -1.12, 0.86)
    const v = j < 3 ? 43.11 + j * 0.38 : 48.82 + (j - 3) * 0.48
    box(g, 0x87503a, v, 0.607, -1, 0.44, 0.507, 0.61)
    for (let d of [-1, 1]) box(g, iron, v + d * 0.139, 0.617, -1, 0.03, 0.547, 0.634)
  }
  const face = group(scene, x, 2.154, -1.16)
  disc(face, iron, 0, 0, 0, 0.747, 0.141)
  halo(face, brass, 0, 0, 0.101, 0.694, 0.054)
  disc(face, 0xf6c88d, 0, 0, 0.095, 0.634, 0.024)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    box(
      face,
      teal,
      0.539 * cos(a),
      0.539 * sin(a),
      0.12,
      j % 3 ? 0.065 : 0.119,
      0.03,
      0.02,
    ).rotation.z = a
  }
  const hands = [0.33, 0.472].map((h, i) => {
    const hand = group(face, 0, 0, 0.142 + 0.022 * i)
    box(hand, ink, 0, h / 2, 0, 0.039, h, 0.018)
    return hand
  })
  disc(face, brass, 0, 0, 0.202, 0.061, 0.03)
  const gears = [-1, 1].map((d) => gear(scene, x + d * 1.031, 1.97, -1.21, 0.367))
  box(g, teal, x, 1.136, -0.942, 3.23, 0.463, 0.629, 0.036)
  const bulbs = [],
    flares = []
  for (let i = 0; i < 5; i++) {
    const u = x + (i - 2) * 0.594
    disc(g, brass, u, 1.151, -0.59, 0.191, 0.104)
    bulbs.push(disc(scene, gold, u, 1.151, -0.527, 0.145, 0.064))
    flares.push(glow(scene, u, 1.16, -0.468, 0.831, 0xffb04b, 0.44))
    sign(scene, u, 0.818, -0.58, 0.182, 0.162, String(i + 1))
  }
  const select = cursor(scene, x, 1.144, -0.413, 0.476, 0.44)
  const perch = group(scene, x + 0.943, 1.744, -0.428)
  box(perch, wood, 0, -0.053, 0, 0.667, 0.101, 0.583)
  const bird = robin(scene)
  // A brass telegraph key sits directly under the robin's beak.
  box(perch, iron, -0.132, 0.044, 0.163, 0.262, 0.063, 0.143, 0.018)
  const key = group(perch, -0.197, 0.092, 0.167)
  rod(key, brass, [0, 0, 0], [0.146, 0.113, 0], 0.023)
  oval(key, brass, 0.146, 0.128, 0, 0.066, 0.037, 0.054)
  const pool = add(scene, new T.PointLight(0xffac59, 0, 5.3, 1.42), x, 2.17, 0.79)
  const dot = glow(scene, x + 0.936, 2.112, -0.04, 0.774, 0xffb435, 0.55)
  return (s) => {
    shutter.position.y = 2.78 * s.door
    select.visible = s.stage === 'relay'
    select.position.x = x + (s.cursor - 2) * 0.594
    bulbs.forEach((o, i) => {
      const on = !!(s.lights & (1 << i))
      o.material = on ? gold : dark
      flares[i].visible = on
    })
    const running = s.stage === 'shelter' || s.stage === 'flight' || s.stage === 'bird'
    pool.intensity = 1.28 + 2.34 * s.freed
    hands[0].rotation.z = -0.76 - 1.18 * s.freed
    hands[1].rotation.z = 0.193 - 2 * PI * s.freed - (running ? 0.104 * s.age : 0)
    gears.forEach((o, i) => (o.rotation.z = (i ? 1 : -1) * (s.freed * 6 + 0.022 * sin(s.t * 7))))
    const u = s.stage === 'shelter' ? 1 : s.stage === 'flight' ? ease(s.age / 3.18) : 0
    const flying = sin(PI * u),
      beat = s.age % 3,
      peck =
        s.freed === 0
          ? Math.max(0, 1 - 12 * Math.abs(beat - 0.31)) + Math.max(0, 1 - 12 * Math.abs(beat - 0.61))
          : 0
    const { o, wings } = bird
    o.visible = dot.visible = s.stage !== 'winter'
    key.rotation.z = -0.39 * peck
    o.position.set(
      x + 0.943 + (s.ax - x - 0.943) * u,
      1.99 + 0.3 * u + 0.54 * flying + 0.013 * sin(s.t * 4),
      -0.428 + 0.432 * u + 0.835 * flying,
    )
    o.rotation.set(0.092 + 0.54 * peck, -0.63 + 1.03 * u + 0.21 * sin(s.t * 2), 0.104 * sin(s.t * 3))
    wings.forEach(
      (v, i) =>
        (v.rotation.z =
          (i ? 1 : -1) * (0.11 + 0.27 * s.freed + flying * (1.01 + 0.97 * sin(34 * s.t)))),
    )
    dot.position.copy(o.position)
    dot.position.y += 0.384
    dot.position.z += 0.067
    dot.material.opacity = 0.18 + 0.65 * peck + 0.13 * s.freed
  }
}
function weather(scene) {
  const drops = new Float32Array(780 * 6),
    geo = new T.BufferGeometry()
  const attr = new T.BufferAttribute(drops, 3)
  geo.setAttribute('position', attr)
  const streaks = add(
    scene,
    new T.LineSegments(
      geo,
      new T.LineBasicMaterial({ color: 0xb9dfff, transparent: true, depthWrite: false }),
    ),
  )
  streaks.frustumCulled = false
  const ripple = add(
    scene,
    new T.InstancedMesh(
      new T.RingGeometry(0.868, 1, 15),
      new T.MeshBasicMaterial({
        color: 0xa6c4cd,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      128,
    ),
  )
  ripple.frustumCulled = false
  const tmp = new T.Object3D()
  tmp.rotation.x = -PI / 2
  const fract = (v) => v - Math.floor(v)
  return (s) => {
    const strength = s ? ease(s.sky / 3.75) : 0
    streaks.visible = ripple.visible = strength > 0
    if (!strength) return
    streaks.material.opacity = 0.45 * strength
    ripple.material.opacity = 0.45 * strength
    const { t, p } = s
    for (let i = 0; i < 780; i++) {
      const y = fract(i * 0.413 - t * (1.16 + 0.58 * fract(i * 0.343))) * 5.16 - 0.27
      const x = p.x + 12 * (fract(i * 0.79882) - 0.5) + y * 0.224
      const z = fract(i * 0.67151) * 8.31 - 5.2
      const k = i * 6
      const length = x > 42.65 && z > -1.68 ? 0 : 0.067 + 0.149 * fract(i * 0.679)
      drops[k] = x
      drops[k + 1] = y
      drops[k + 2] = z
      drops[k + 3] = x + length * 0.224
      drops[k + 4] = y + length
      drops[k + 5] = z
    }
    attr.needsUpdate = true
    for (let i = 0; i < 128; i++) {
      const time = t * 1.76 + i * 0.756,
        u = fract(time)
      const x = 19 + 24 * fract(i * 0.6294 + 0.51863 * Math.floor(time))
      const water = x > 24.94 && x < 30.26
      tmp.position.set(
        x,
        water ? 0.073 : 0.368,
        (fract(i * 0.733 + Math.floor(time) * 0.282) - 0.5) * (water ? 5.4 : 2),
      )
      tmp.scale.setScalar(0.123 * u)
      tmp.updateMatrix()
      ripple.setMatrixAt(i, tmp.matrix)
    }
    ripple.instanceMatrix.needsUpdate = true
  }
}
export function rainySet(scene) {
  const g = group(scene),
    boards = plank()
  const platforms = [
    [24, 24.96],
    [30.24, 50.1],
  ]
  for (const [a, b] of platforms) {
    const w = b - a,
      x = (a + b) / 2
    for (let j = -4; j <= 4; j++)
      box(scene, boards[(j + 4) % 4], x, 0.28, 0.245 * j, w, 0.16, 0.245, 0.01)
    for (let d of [-1, 1]) {
      box(g, teal, x, 0.077, d * 0.919, w, 0.251, 0.224)
      box(g, brass, x, 0.124, d * 1.041, w, 0.028, 0.023)
      for (let u = a + 0.14; u < b; u += 1.35) {
        cyl(g, wood, u, -0.772, d * 0.933, 0.122, 1.52)
        cyl(g, iron, u, -0.117, d * 0.933, 0.131, 0.102)
      }
    }
  }
  const lake = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `varying vec2 shore;
      void main(){shore=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 shore;uniform float clock;
      void main(){
        vec2 p=shore;
        float wave=sin(43.*p.y+clock*2.3+cos(p.x*3.2))+0.54*sin(62.*p.y-3.*clock+sin(8.*p.x));
        float x=p.x+.11*wave;
        float light=exp(-5.*abs(x-24.64))+exp(-5.*abs(x-30.56));
        float shine=pow(max(0.,sin(3.6*x+wave*.55)),9.);
        vec3 c=mix(vec3(.021,.066,.11),vec3(.089,.163,.194),clamp(.32-p.y*.135+.1*wave,0.,1.));
        c+=vec3(.36,.157,.033)*(light+.27*shine)*(.51+.48*cos(wave*2.));
        gl_FragColor=vec4(c,1.);
      }`,
  })
  box(g, lake, 37.9, -0.21, 0, 27.8, 0.544, 10)
  for (let i = 0; i < 460; i++) {
    const x = 23 + ((i * 0.61783) % 1) * 23,
      z = ((i * 0.38873) % 1) * 7.53 - 4
    box(g, [0x41829a, 0x6597ac, 0x355973][i % 3], x, 0.064, z, 0.087 + 0.19 * cos(i) ** 2, 0.002, 0.014)
  }
  for (let j = 0; j < 14; j++) {
    const x = 22 + j * 1.58
    if (j % 3 !== 1) {
      cyl(g, wood, x, 0.68, -3.15, 0.076, 4.31)
      box(g, wood, x, 2.52, -3.15, 1.18, 0.085, 0.128)
      for (let d of [-1, 1]) cyl(g, steel, x + d * 0.393, 2.63, -3.15, 0.061, 0.16)
    }
    if (j < 13) rod(g, iron, [x, 2.51, -3.15], [x + 1.58, 2.51, -3.15], 0.018)
    if (x < 26) continue
    const y = sin(j) * 0.32 - 0.38
    box(g, slate, x, y, -5.3, 1.55, 2.74, 1.62)
    for (let d of [-1, 1]) {
      box(g, ink, x + 0.432 * d, y + 1.62, -5.3, 1.087, 0.123, 2.04).rotation.z = -d * 0.57
      for (let k = 0; k < 2; k++)
        box(
          g,
          (k + j) % 3 === 0 ? gold : teal,
          x + d * 0.318,
          y + 0.39 + 0.409 * k,
          -4.44,
          0.374,
          0.27,
          0.043,
        )
    }
    cyl(g, wood, x + 0.46, y + 1.96, -5.26, 0.136, 0.855)
  }
  for (const x of [31.1, 35.9, 37.69, 42.06]) {
    cyl(g, iron, x, 1.28, -1.18, 0.056, 2.29)
    lamp(scene, x, 2.47, -1.18, 0.8)
  }
  const animate = [
    receiver(scene, g),
    cutting(scene, g),
    pump(scene, g),
    crane(scene, g),
    shed(scene, g),
  ]
  merge(g, true)
  const rain = weather(scene)
  const lampLight = add(scene, new T.PointLight(0xffb574, 0, 3.69, 1.52), 0, 1.79, 1)
  const initial = rainStart()
  return (s) => {
    lake.uniforms.clock.value = s?.t ?? 0
    rain(s)
    if (s && s.stage !== 'winter') {
      lampLight.position.x = s.p.x + 0.59
      lampLight.intensity = ease(s.sky / 3.26) * (1.83 - 0.99 * ease((s.p.x - 42) / 2))
    } else lampLight.intensity = 0
    for (const fn of animate) fn(s ?? initial)
  }
}
