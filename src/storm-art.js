import * as T from 'three'
import { group, vec, mesh, paint, box, cyl, oval, brass, iron, PI, sin, cos } from './art.js'
import { sign, merge, glow } from './world.js'
import { rod, halo, disc, lamp } from './scenery.js'
import { lit } from './surface.js'
import { ease } from './outings.js'
import { high } from './snow.js'
import {
  stations,
  mirrors,
  lanterns,
  trace,
  span,
  lanes,
  yardPos,
  posts,
  docks,
  ledges,
  rise,
  tread,
  ready,
  stormStart,
} from './storm.js'

const teal = 0x155360,
  blue = 0x172e42,
  white = 0xe0efff,
  brick = 0x874535,
  red = 0xb63528,
  wood = 0x6e4034
const fire = lit(3.3, 1.68, 0.4),
  mint = lit(0.18, 2.3, 1.42),
  warm = lit(1.61, 0.65, 0.16),
  mirror = lit(0.61, 1.59, 2.45)
const [hut, start, yard, shop, tower] = stations
export function star(g, x, y, z, size) {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      r = size * (i % 2 ? 0.47 : 1)
    if (!i) shape.moveTo(0, r)
    else shape.lineTo(r * sin(a), r * cos(a))
  }
  shape.closePath()
  return mesh(g, new T.ShapeGeometry(shape), fire, x, y, z)
}
export function wheel(g, r, m, count = 12) {
  const o = group(g)
  halo(o, m, 0, 0, 0, r * 0.78, r * 0.124)
  for (let i = 0; i < count; i++) {
    const a = (2 * PI * i) / count
    box(o, m, r * 0.903 * sin(a), r * 0.903 * cos(a), 0, r * 0.221, r * 0.19, r * 0.16).rotation.z = -a
    if (i % 2 === 0) rod(o, m, [0, 0, 0], [r * 0.78 * sin(a), r * 0.78 * cos(a), 0], r * 0.044)
  }
  disc(o, iron, 0, 0, 0, 0.17 * r, 0.27 * r)
  return o
}
function landscape(g, scene) {
  function walk(a, b) {
    const x = (a + b) / 2,
      w = b - a
    box(g, teal, x, -0.217, 0, w, 0.334, 1.97)
    box(g, brass, x, -0.181, 1, w, 0.034, 0.041)
    for (let j = -4; j <= 4; j++) box(g, j % 2 ? wood : brick, x, -0.052, j * 0.227, w, 0.104, 0.222)
    for (const d of [-1, 1]) {
      box(g, white, x, -0.051, d * 1.01, w, 0.147, 0.179, 0.037)
      for (let k = a + 0.37; k < b; k += 1.53) {
        cyl(g, wood, k, -1.84, d * 0.853, 0.14, 3.38)
        rod(g, teal, [k, -1.32, d * 0.853], [k + 0.75, -0.349, d * 0.853], 0.075)
      }
    }
  }
  walk(114.14, start + 0.43)
  walk(start + span * 6 + 0.42, yard - 0.455)
  walk(yard + 5.5 * 0.91, tower + 3.45)
  for (let i = 0; i < 29; i++) {
    const x = 115 + i * 1.54,
      r = 0.83 + 0.44 * sin(i * 36)
    if (i % 5 === 0) {
      box(g, brick, x, -0.81, -5.4, 2.13, 2.98, 1.88)
      for (let d of [-1, 1]) {
        box(g, wood, x + d * 0.568, 1.01, -5.4, 1.52, 0.201, 2.28).rotation.z = -d * 0.56
        box(g, white, x + d * 0.568, 1.11, -5.4, 1.53, 0.144, 2.34).rotation.z = -d * 0.56
        for (const k of [-1, 1])
          box(g, warm, x + d * 0.503 + k * 0.099, -0.104, -4.44, 0.16, 0.551, 0.053)
      }
      cyl(g, wood, x - 0.669, 1.38, -5.33, 0.136, 1.24)
    } else {
      for (let k = 0; k < 5; k++) {
        const y = -1.46 + k * 0.718 * r,
          w = (1.57 - k * 0.23) * r
        cyl(g, teal, x, y, -5, 0.02, 1.91 * r, w, 9)
        cyl(g, white, x, y + 0.197 * r, -5, 0.02, 1.77 * r, w * 0.919, 9)
      }
    }
  }
  for (const x of [114.7, 119.76, 121.85, 133.76, 135.78, 142.54, 148.49, 149.94]) {
    cyl(g, iron, x, 0.99, -1.04, 0.067, 2.13)
    lamp(scene, x, 2.11, -1.04, 0.91)
    oval(g, white, x, 2.326, -1.04, 0.193, 0.081, 0.201)
    for (let i = 0; i < 3; i++)
      oval(g, white, x - 0.44 + i * 0.418, 0.013, -0.964, 0.49, i === 1 ? 0.291 : 0.168, 0.321)
  }
}
const board = (i) => [hut + 0.24 + ((i % 5) - 2) * 0.69, 2.616 - Math.floor(i / 5) * 0.576]
function beacon(g, scene) {
  const x = hut + 0.24
  box(g, wood, x, 1.576, -1.37, 4.84, 3.49, 0.34)
  box(g, blue, x, 1.753, -1.16, 4.521, 2.487, 0.112)
  for (const d of [-1, 1]) {
    box(g, teal, x + d * 2.341, 1.55, -1.087, 0.123, 3.51, 0.17)
    box(g, brass, x, 1.755 + d * 1.245, -1.071, 4.55, 0.048, 0.04)
  }
  box(g, white, x, 3.349, -1.307, 5.04, 0.147, 0.67, 0.055)
  sign(scene, x, 3.219, -0.86, 2.16, 0.325, 'LARCH BEACON')
  disc(g, fire, x - 1.994, 1.464, -0.982, 0.128, 0.09)
  star(scene, x + 2, 1.464, -0.925, 0.198)
  const parts = mirrors.map((n, i) => {
    const [u, y] = board(n)
    disc(g, teal, u, y, -1.044, 0.249, 0.06)
    const glass = box(scene, mirror, u, y, -0.958, 0.433, 0.072, 0.054, 0.018)
    const ring = halo(scene, fire, u, y, -0.977, 0.256, 0.017)
    sign(scene, u - 0.201, y + 0.166, -0.81, 0.152, 0.151, String(i + 1))
    return { glass, ring }
  })
  const lamps = lanterns.map((n) => {
    const [u, y] = board(n)
    halo(g, brass, u, y, -1.01, 0.162, 0.031)
    return disc(scene, iron, u, y, -0.992, 0.143, 0.097)
  })
  const beam = group(scene)
  let last = -1
  return (s) => {
    if (last !== s.bits) {
      last = s.bits
      parts.forEach(({ glass }, i) => (glass.rotation.z = (s.bits >> i) & 1 ? PI / 4 : -PI / 4))
      const path = trace(s.bits)
      lamps.forEach((o, i) => (o.material = path.cells.includes(lanterns[i]) ? fire : iron))
      const points = [[x - 1.99, 1.464], ...path.cells.map(board)]
      if (path.lit) points.push([x + 1.99, 1.464])
      for (const o of beam.children) o.geometry.dispose()
      beam.clear()
      for (let i = 1; i < points.length; i++)
        rod(beam, fire, [...points[i - 1], -0.927], [...points[i], -0.927], 0.024)
    }
    parts.forEach(({ ring }, i) => (ring.visible = s.stage === 'beam' && s.cursor === i))
  }
}
function viaduct(g, scene) {
  const links = []
  for (let i = 0; i < 6; i++) {
    const x = start + span * (i + 1),
      z = lanes[i] * 0.91
    cyl(g, teal, x, -1.72, z, 0.316, 3.31, 0.394, 10)
    box(g, brick, x, -0.144, z, 0.873, 0.277, 0.852, 0.039)
    box(g, white, x, -0.04, z, 0.877, 0.08, 0.856, 0.038)
    const target = halo(scene, fire, x, 0.016, z, 0.322, 0.035)
    target.rotation.x = PI / 2
    const link = group(scene, x - span / 2, 0, 0)
    box(link, teal, 0, -0.194, 0, span, 0.179, 0.664)
    for (let j = 0; j < 6; j++) box(link, wood, (j - 2.5) * 0.27, -0.076, 0, 0.26, 0.141, 0.754)
    links.push({ target, link })
  }
  const aim = group(scene)
  halo(aim, mirror, 0, 0, 0, 0.258, 0.031).rotation.x = PI / 2
  for (const d of [-1, 1]) box(aim, mirror, d * 0.083, 0, 0, 0.036, 0.036, 0.231).rotation.y = d * 0.787
  const guides = [-1, 0, 1].map(() => halo(scene, iron, 0, 0, 0, 0.228, 0.013))
  guides.forEach((o) => (o.rotation.x = PI / 2))
  const shields = halo(scene, mint, 0, 0, 0, 0.443, 0.024)
  return (s) => {
    const on = s.stage === 'gusts' && !s.hop
    aim.visible = on
    aim.position.set(s.p.x + span, 0.118, s.aim * 0.91)
    guides.forEach((o, i) => {
      o.visible = on && i - 1 !== lanes[s.step]
      o.position.set(s.p.x + span, 0.041, (i - 1) * 0.91)
    })
    shields.visible = on && s.shield
    shields.position.set(s.p.x, 0.514, s.p.z)
    links.forEach(({ target, link }, i) => {
      target.visible = s.step <= i
      target.material = i === s.step ? fire : brass
      const f =
        i < s.step
          ? 1
          : i === s.step && s.job === 1
            ? s.hop?.back
              ? 1 - ease(s.hop.u)
              : ease((s.hop?.u ?? 0) * 1.43)
            : 0
      link.position.y = -1.6 * (1 - f)
    })
  }
}
function goods(g, scene) {
  for (let i = 0; i < 30; i++) {
    const [x, z] = yardPos(i)
    box(g, i % 2 ? 0x52748a : 0x60859a, x, -0.128, z, 0.892, 0.251, 0.892, 0.024)
    if (posts.includes(i)) {
      cyl(g, teal, x, 0.279, z, 0.336, 0.545, 0.365, 8)
      cyl(g, brass, x, 0.41, z, 0.345, 0.083, 0.345, 8)
      oval(g, white, x, 0.542, z, 0.355, 0.149, 0.354)
    } else if (docks.includes(i)) {
      for (const d of [-1, 1]) box(g, fire, x, 0.024, z + d * 0.273, 0.804, 0.04, 0.068)
      halo(g, fire, x, 0.012, z, 0.251, 0.022).rotation.x = PI / 2
    }
    if (i === 17) star(scene, x, 0.022, z, 0.314).rotation.x = -PI / 2
  }
  box(g, iron, yard + 0.91 * 2.5, -0.469, 0, 5.48, 0.449, 4.58)
  const wagons = [0, 1].map(() => {
    const o = group(scene)
    box(o, red, 0, 0.28, 0, 0.684, 0.361, 0.582, 0.053)
    box(o, iron, 0, 0.461, 0, 0.604, 0.041, 0.497)
    for (let j = 0; j < 5; j++) oval(o, wood, (j - 2) * 0.109, 0.506, 0, 0.066, 0.062, 0.224)
    for (let d of [-1, 1])
      for (let h of [-1, 1]) disc(o, iron, d * 0.219, 0.124, h * 0.279, 0.123, 0.072)
    const band = box(o, brass, 0, 0.41, 0, 0.726, 0.074, 0.624)
    return { o, band }
  })
  return (s) =>
    wagons.forEach(({ o, band }, i) => {
      const [x, z] = yardPos(s.cargo[i]),
        [u, v] = yardPos(s.walk?.cargo[i] ?? s.cargo[i]),
        k = ease(s.walk?.u ?? 0)
      o.position.set(x + (u - x) * k, 0, z + (v - z) * k)
      band.material = docks.includes(s.cargo[i]) ? mint : brass
    })
}
function winch(g, scene) {
  const x = shop + 0.286
  for (let i = 0; i < 12; i++)
    box(g, i % 2 ? 0x264656 : 0x244353, x, 0.112 + i * 0.261, -1.569, 5.13, 0.258, 0.254)
  box(g, white, x, 3.158, -1.44, 5.35, 0.133, 0.599, 0.048)
  box(g, wood, x, 1.226, -0.863, 4.58, 0.158, 1.12)
  sign(scene, x, 3.115, -1.04, 2, 0.385, 'TOWER WINCH')
  const rods = [0, 1, 2].map((i) => {
    const u = x + (i - 1) * 1.459
    cyl(g, brass, u, 1.899, -0.822, 0.05, 1.249)
    oval(g, i === 2 ? fire : brass, u, 2.533, -0.822, 0.085)
    sign(scene, u, 1.101, -0.197, 0.267, 0.222, String(i + 1))
    return halo(scene, fire, u, 1.101, -0.164, 0.199, 0.024)
  })
  const gears = [0, 1, 2, 3].map((i) => {
    const o = group(scene)
    const r = 0.296 + i * 0.116
    cyl(o, [0xac3234, 0x378d93, 0xba7025, 0x1e5167][i], 0, 0, 0, r, 0.19, r, 32)
    cyl(o, brass, 0, 0.092, 0, r * 0.97, 0.025, r * 0.97, 32)
    for (let j = 0; j < 14; j++) {
      const a = (j * PI) / 7
      box(o, brass, r * sin(a), 0, r * cos(a), 0.105, 0.132, 0.119).rotation.y = a
    }
    return o
  })
  let last
  return (s, delta) => {
    const amount = s === last ? 1 - Math.exp(-delta * 16) : 1
    last = s
    rods.forEach((o, i) => (o.visible = s.stage === 'winch' && i === s.cursor))
    const lift = s.disks.indexOf(s.held)
    gears.forEach((o, i) => {
      const peg = s.disks[i],
        height = s.disks.slice(i + 1).filter((n) => n === peg).length
      o.position.lerp(
        vec(
          x + ((i === lift ? s.cursor : peg) - 1) * 1.459,
          i === lift ? 2.785 : 1.426 + height * 0.224,
          -0.822,
        ),
        amount,
      )
      o.rotation.y = s.job > 3 || (s.stage === 'lit' && s.job === 3) ? s.t * 1.65 : 0
    })
  }
}
function clockTower(g, scene) {
  const top = 8 * rise
  const y = top + 1.91
  box(g, blue, tower, 4.53, -2.61, 5.49, 10.64, 1.72)
  for (let i = 0; i < 16; i++) {
    box(g, i % 2 ? 0x724237 : 0x804839, tower + (i - 7.5) * 0.331, 4.95, -1.711, 0.322, 10.07, 0.124)
  }
  const cogs = []
  for (const d of [-1, 1]) {
    box(g, teal, tower + d * 2.616, 4.72, -1.57, 0.28, 10.25, 0.34)
    for (let i = 0; i < 7; i++) {
      box(g, brass, tower + d * 2.616, 0.44 + i * 1.505, -1.567, 0.32, 0.083, 0.371)
      box(g, teal, tower + d * 2.078, 0.61 + i * 0.925, -1.57, 0.63, 0.84, 0.188)
      for (let j of [-1, 1])
        box(g, warm, tower + d * 2.078 + 0.122 * j, 0.61 + i * 0.925, -1.466, 0.194, 0.72, 0.021)
    }
    box(g, teal, tower + d * 1.41, 10.51, -2.21, 3.43, 0.312, 3.06).rotation.z = -d * 0.52
    box(g, white, tower + d * 1.41, 10.69, -2.21, 3.46, 0.18, 3.15).rotation.z = -d * 0.52
    lamp(scene, tower + d * 2.13, y, -1, 0.94)
    for (let i = 0; i < 4; i++) {
      const gear = wheel(scene, 0.604, brass)
      gear.position.set(tower + d * 0.99, 0.845 + i * 1.51, -1.15)
      cogs.push(gear)
    }
  }
  box(g, teal, tower, 9.862, -1.437, 5.81, 0.271, 0.864)
  for (let i = 0; i < 3; i++) {
    const x = tower + (i - 1) * 1.21
    box(g, iron, x, 3.14, -1.381, 0.097, 6.27, 0.164)
  }
  disc(g, teal, tower, y, -1.31, 1.607, 0.356)
  const face = disc(scene, paint(0xb4a381), tower, y, -1.104, 1.432, 0.09)
  halo(g, brass, tower, y, -1.033, 1.482, 0.073)
  halo(g, wood, tower, y, -1.046, 1.174, 0.019)
  for (let i = 0; i < 60; i++) {
    const a = (2 * PI * i) / 60
    box(
      g,
      blue,
      tower + sin(a) * 1.307,
      y + cos(a) * 1.307,
      -1.024,
      i % 5 ? 0.021 : 0.061,
      i % 5 ? 0.064 : 0.209,
      0.037,
    ).rotation.z = -a
  }
  const hands = [0.704, 1.084].map((len) => {
    const o = group(scene, tower, y, -0.965)
    box(o, blue, 0, len * 0.46, 0, 0.085, len, 0.072)
    return o
  })
  disc(g, brass, tower, y, -0.89, 0.134, 0.109)
  const lift = group(scene, tower - 2.06, 0, 0)
  box(lift, teal, 0, -0.111, 0, 1.14, 0.222, 1.08, 0.043)
  box(lift, brass, 0, -0.1, 0.546, 1.121, 0.061, 0.031)
  for (let k of [-1, 1]) cyl(lift, iron, k * 0.477, 3.606, -0.519, 0.021, 7.24)
  const steps = ledges.map((u, i) => {
    const o = group(scene, tower + u * 1.21, 0, 0)
    box(o, teal, 0, -0.114, 0, 0.932, 0.218, 1.02, 0.03)
    box(o, wood, 0, -0.034, 0, 0.943, 0.077, 1.029)
    const stripe = box(o, brass, 0, -0.124, 0.522, 0.893, 0.069, 0.028)
    box(o, iron, 0, -0.15, -0.76, 0.312, 0.106, 0.64)
    for (let k of [-1, 1]) disc(o, brass, k * 0.377, -0.124, 0.541, 0.04, 0.029)
    return { o, stripe }
  })
  const landing = group(scene, tower, top, 0)
  box(landing, teal, 0.217, -0.14, 0, 3.46, 0.267, 1.4)
  box(landing, white, 0.217, -0.021, 0.67, 3.48, 0.134, 0.183, 0.042)
  const taps = halo(scene, fire, tower, y, -0.834, 0.18, 0.019)
  const shine = glow(scene, tower, y, -0.79, 5.7, 0xffba64, 0.41)
  return (s) => {
    const active = s.stage === 'ascent',
      h = s.hop && active ? ease(s.hop.u) : 0
    const v = s.ending
    const pulse = s.stage === 'chime' ? s.age - (s.age < 2.92 ? 2.55 : 2.92) : -1
    taps.visible = pulse >= 0 && pulse < 0.34
    if (taps.visible) taps.scale.setScalar(1 + pulse * 13)
    shine.material.opacity = v * 0.34 + (taps.visible ? 0.24 : 0)
    face.material = v > 0.45 ? warm : paint(0xb4a381)
    hands[0].rotation.z = 1.88
    hands[1].rotation.z = -4.18 - 0.01 * sin(7 * s.t) * v
    lift.position.y = (s.level + h) * rise
    cogs.forEach((o, i) => (o.rotation.z = (i < 4 ? 1 : -1) * 0.53 * s.timer))
    steps.forEach(({ o, stripe }, i) => {
      const next = i === s.level + 1
      o.visible = i !== 0 && i > s.level - 3 && (i !== 8 || !v)
      o.position.y = i * rise + tread(s, i) * 0.536 * (next ? 1 - h : 1)
      stripe.material = next && active ? (ready(s) || s.hop ? mint : fire) : brass
    })
    landing.visible = v > 0
    landing.scale.x = 0.27 + 0.73 * ease(v * 2)
  }
}
// Wind-driven, depth-tested streaks in addition to the flakes that fall on the summit.
function spindrift(scene) {
  const n = 856,
    data = new Float32Array(n * 6),
    geo = new T.BufferGeometry()
  const attr = new T.BufferAttribute(data, 3)
  geo.setAttribute('position', attr)
  const o = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ color: 0xe1f8ff, transparent: true, depthWrite: false }),
  )
  o.frustumCulled = false
  scene.add(o)
  const frac = (v) => v - Math.floor(v)
  return (s) => {
    o.visible = !!s
    if (!s) return
    o.material.opacity = (0.47 + 0.16 * sin(s.t * 1.57)) * s.weather * (1 - 0.72 * s.ending)
    for (let i = 0; i < n; i++) {
      const v = frac(i * 0.83745),
        speed = 3.45 + 4.31 * v
      const x = s.p.x - 8 + 16 * frac(i * 0.4389 - (s.t * speed) / 16 + 0.02 * sin(s.t + i))
      const y = s.height - 2 + 8 * frac(i * 0.52839 - s.t * speed * 0.048)
      const z = frac(i * 0.2329) * 9 - 6.53
      const j = i * 6
      data[j] = x
      data[j + 1] = y
      data[j + 2] = z
      data[j + 3] = x + 0.034 * speed
      data[j + 4] = y + 0.0091 * speed
      data[j + 5] = z
    }
    attr.needsUpdate = true
  }
}
export function stormSet(parent) {
  const scene = group(parent),
    g = group(scene)
  landscape(g, scene)
  const set = [beacon, viaduct, goods, winch, clockTower].map((fn) => fn(g, scene))
  merge(g, true)
  scene.position.y = high
  const wind = spindrift(scene),
    idle = stormStart()
  const balcony = Object.assign(stormStart(4), { stage: 'balcony', level: 8, ending: 1 })
  scene.visible = false
  return (s, delta) => {
    scene.visible = !!s && s.p.x > 104
    if (!scene.visible) return
    const state = s.id === 6 ? balcony : s.id === 5 ? s : idle
    for (const draw of set) draw(state, delta)
    wind(s.id === 5 || (s.id === 6 && s.weather > 0) ? s : null)
  }
}
export function stormRobin(s) {
  const { stage, p, step } = s
  let x = p.x + 0.89,
    y = 1.49,
    z = -0.28
  if (stage === 'squall') {
    x = s.ax + s.weather * 2.57
    y = 1.96 + 0.59 * sin(s.weather * PI)
    z = 0
  } else if (stage === 'beam') {
    const [, v] = board(mirrors[s.cursor])
    x = hut + 2.72
    y = v + 0.115
    z = -0.458
  } else if (stage === 'gusts') {
    x = p.x + (s.hop ? 1.12 : 0.57)
    y = s.shield ? 0.61 : 1.28
    z = s.shield ? p.z - 0.41 : (lanes[step] ?? 0) * 0.91
  } else if (stage === 'yard') {
    const target = docks.find((i) => !s.cargo.includes(i)) ?? 17
    const [u, v] = yardPos(target)
    x = u + 0.268
    y = 0.88
    z = v + (v > 0 ? -0.419 : 0.397)
  } else if (stage === 'winch') {
    x = shop + 0.286 + (s.cursor - 1) * 1.459
    y = s.held < 0 ? 2.826 : 3.156
    z = -0.164
  } else if (stage === 'ascent') {
    x = tower + ledges[s.level + 1] * 1.21 + 0.541
    y = (s.level + 1) * rise + 0.535 + tread(s, s.level + 1) * 0.54 + (s.hop ? 0.721 : 0)
    z = -0.187
  } else if (stage === 'lit' && s.job === 0) {
    x = hut + 2.72
    y = 1.84
    z = -0.458
  } else if (stage === 'chime' || stage === 'balcony') {
    x = tower + 1.14 - 0.29 * s.ending
    y = 8 * rise + 1.13 + 0.272 * sin(PI * s.ending)
    z = -0.279
  }
  return [x, y + high, z]
}
