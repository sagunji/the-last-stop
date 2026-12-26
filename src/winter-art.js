import { workshop, clockBird } from './clock-art.js'
import { stormSet, stormRobin } from './storm-art.js'
import * as T from 'three'
import { group, vec, add, paint, mesh, box, oval, cyl, brass, iron, PI, sin, cos } from './art.js'
import { glow, merge, sign, plank } from './world.js'
import { rod, disc, halo, lamp } from './scenery.js'
import { lit } from './surface.js'
import { clamp } from './physics.js'
import { ease } from './outings.js'
import { robin, perch as capPerch } from './robin.js'
import {
  stops,
  scarfPose,
  weights,
  totals,
  posts,
  sparks,
  cell,
  onIce,
  trail,
  upcoming,
  finish,
  base,
  high,
  nodes,
  edges,
  options,
  bells,
  snowfall,
} from './snow.js'
const gold = lit(3.38, 1.65, 0.38),
  mint = lit(0.28, 2.18, 2.14),
  ice = paint(0x80b5d4, 0.23, 0.16),
  snow = 0xe2f2ff,
  teal = 0x104154,
  cedar = 0x8c4937,
  wood = 0x5d3630,
  red = 0xad3126
const dim = lit(0.22, 0.51, 0.68)
const starOutline = new T.Shape()
for (let j = 0; j < 10; j++) {
  const r = j % 2 ? 0.46 : 1,
    a = (j * PI) / 5
  if (j === 0) starOutline.moveTo(0, 1)
  else starOutline.lineTo(r * sin(a), r * cos(a))
}
starOutline.closePath()
const starForm = new T.ExtrudeGeometry(starOutline, { depth: 0.12, bevelEnabled: false })
function star(parent, x, y, z, r, m = gold) {
  const o = mesh(parent, starForm, m, x, y, z)
  o.scale.setScalar(r)
  return o
}
function arch(g, x, w, top) {
  for (const d of [-1, 1]) {
    const u = x + (d * w) / 2
    box(g, teal, u, (top + 0.22) / 2, -1.12, 0.138, top - 0.22, 0.17)
    box(g, brass, u, top - 0.69, -1.12, 0.171, 0.047, 0.19)
    rod(g, teal, [u, top - 0.58, -1.12], [u - 0.54 * d, top, -1.12], 0.057)
    cyl(g, brass, u, top + 0.118, -1.12, 0.122, 0.27, 0.051)
    oval(g, snow, u, top + 0.24, -1.12, 0.141, 0.059, 0.154)
  }
  box(g, wood, x, top, -1.12, w + 0.46, 0.17, 0.22)
  box(g, snow, x, top + 0.107, -1.12, w + 0.49, 0.073, 0.266, 0.03)
}
function firstBells(scene, g) {
  const x = stops[0] + 0.39
  arch(g, x, 3.51, 2.62)
  sign(scene, x, 2.75, -0.91, 1.74, 0.329, 'FROST BELLS')
  const row = []
  for (let i = 0; i < 4; i++) {
    const u = x + (i - 1.5) * 0.757
    const o = group(scene, u, 2.41, -1.05)
    cyl(o, brass, 0, -0.16, 0, 0.021, 0.45)
    oval(o, brass, 0, -0.439, 0, 0.174, 0.176, 0.174)
    cyl(o, brass, 0, -0.561, 0, 0.17, 0.269, 0.237)
    cyl(o, brass, 0, -0.713, 0, 0.276, 0.047)
    const band = cyl(o, teal, 0, -0.654, 0, 0.239, 0.062, 0.25)
    oval(o, snow, 0, -0.331, 0, 0.172, 0.079, 0.177)
    oval(o, iron, 0, -0.791, 0, 0.067)
    sign(scene, u, 1.299, -1, 0.287, 0.24, String(i + 1))
    const light = glow(scene, u, 1.76, -0.701, 1.43, 0xffb246, 0.82)
    const ring = halo(scene, gold, u, 1.3, -0.91, 0.217, 0.017)
    row.push({ o, band, light, ring })
  }
  const gate = group(scene, x + 2.31, 0.58, -0.96)
  for (let i = 0; i < 9; i++)
    box(gate, i % 2 ? red : snow, 0, 0.04, 0.1 + i * 0.21, 0.082, 0.153, 0.211)
  cyl(g, teal, x + 2.31, 0.49, -0.96, 0.104, 0.99)
  return (s) => {
    const open = s.job > 0 || s.stage === 'success'
    gate.rotation.x = -PI * 0.503 * (s.job > 0 ? 1 : open ? ease(s.age / 1.12) : 0)
    row.forEach(({ o, band, light, ring }, i) => {
      const hit = s.job === 0 && s.lit === i
      ring.visible = s.stage === 'bells' && !s.playing && s.cursor === i
      o.rotation.z = hit ? 0.19 * sin(18 * s.t) : 0
      band.material = hit || open ? gold : paint(teal)
      light.visible = hit || open
      light.material.opacity = hit ? 0.85 : 0.28
    })
  }
}
function lake(scene, g) {
  const x = stops[1] + 2.5 * cell
  const retract = []
  box(g, 0x204d69, x, -0.05, 0, 5.57, 0.66, 4.77)
  for (let i = 0; i < 30; i++) {
    const [u, z] = onIce(i)
    box(g, ice, u, base - 0.051, z, cell - 0.012, 0.102, cell - 0.012, 0.014)
    if (posts.includes(i)) {
      const pillar = group(scene)
      if (i === 15 || i === 16) retract.push(pillar)
      cyl(pillar, teal, u, 0.652, z, 0.244, 0.59, 0.287, 10)
      cyl(pillar, brass, u, 0.775, z, 0.269, 0.091, 0.269, 10)
      oval(pillar, snow, u, 0.946, z, 0.28, 0.117, 0.275)
    }
    if (i === 17) {
      mesh(g, new T.TorusGeometry(0.319, 0.034, 8, 32), gold, u, 0.387, z).rotation.x = PI / 2
      star(g, u, 0.389, z, 0.213, gold).rotation.x = -PI / 2
    }
  }
  for (let j of [-1, 1]) {
    box(g, snow, x, 0.363, 2.274 * j, 5.59, 0.139, 0.138, 0.052)
    for (let d of [-1, 1]) box(g, snow, x + 2.722 * j, 0.363, 1.375 * d, 0.128, 0.143, 1.82, 0.042)
  }
  sign(scene, x, 1.01, -2.65, 1.8, 0.364, 'MIRROR LAKE')
  for (let d of [-1, 1]) cyl(g, wood, x + 0.65 * d, 0.61, -2.71, 0.067, 0.75)
  const coins = sparks.map((i) => {
    const [u, z] = onIce(i),
      o = group(scene, u, 0.6, z)
    star(o, 0, 0, 0, 0.229)
    glow(o, 0, 0, 0.031, 0.89, 0xffb330, 0.54)
    return o
  })
  const bridge = group(scene, x, 0, 0)
  for (let j = -8; j <= 8; j++)
    box(bridge, j % 2 ? 0x86dfed : 0xbfeafd, j * 0.312, 0, 0, 0.305, 0.112, 0.697, 0.014)
  return (s) => {
    coins.forEach((o, i) => {
      o.visible = !(s.got & (1 << i))
      o.position.y = 0.66 + 0.049 * sin(3 * s.t + i)
      o.rotation.x = -0.81
      o.rotation.z = 0.121 * sin(s.t + i)
    })
    bridge.position.y = 0.092 + 0.286 * s.thaw
    // The released bridge retracts the two bollards in the middle lane.
    retract.forEach((o) => (o.position.y = -s.thaw * 0.87))
    bridge.visible = s.thaw > 0
  }
}
function parcelLift(scene, g) {
  const x = stops[2] + 0.22
  const car = group(scene)
  arch(car, x, 4.04, 2.84)
  sign(car, x, 3.01, -0.92, 1.91, 0.36, 'PARCEL LIFT')
  const balance = group(car, x, 2.32, -0.84)
  box(balance, brass, 0, 0, 0, 3.62, 0.053, 0.084)
  disc(balance, iron, 0, 0, 0.061, 0.102, 0.068)
  for (let j = -1; j <= 1; j++) star(car, x + j * 0.24, 0.896, -0.83, 0.093)
  const trays = []
  for (let d of [-1, 1]) {
    const tray = group(balance, d * 0.977, 0, 0)
    for (let k of [-1, 1]) rod(tray, brass, [0.551 * k, 0, 0], [0.799 * k, -0.997, 0], 0.016)
    box(tray, teal, 0, -1, 0, 1.67, 0.101, 0.55, 0.027)
    box(tray, brass, 0, -1.03, 0.277, 1.68, 0.028, 0.025)
    trays.push(tray)
  }
  const crates = weights.map((w, i) => {
    const o = group(car)
    box(o, [red, teal, cedar][i % 3], 0, 0, 0, 0.422, 0.38, 0.33, 0.03)
    box(o, brass, 0, 0, 0, 0.052, 0.394, 0.339)
    sign(o, 0, 0, 0.184, 0.266, 0.213, String(w))
    const cursor = halo(o, gold, 0, 0, 0.237, 0.222, 0.019)
    return { o, cursor }
  })
  const platform = group(scene, x - 0.67, 0, 0)
  box(platform, teal, 0, -0.157, 0, 3.339, 0.272, 2.12, 0.054)
  box(platform, cedar, 0, -0.021, 0, 3.338, 0.042, 2.11)
  for (let i = -6; i <= 6; i++)
    box(platform, i % 2 ? brass : iron, i * 0.24, -0.161, 1.067, 0.159, 0.222, 0.02).rotation.z = -0.29
  for (let u of [x - 2.12, x + 1.09]) cyl(platform, iron, u - x + 0.67, -1.8, 0, 0.116, 3.49)
  // The landing rises with the car so both scales are visible from below.
  box(platform, teal, 2.55, -0.161, 0, 1.76, 0.26, 2.02)
  box(platform, cedar, 2.55, -0.044, 0, 1.76, 0.088, 2.02)
  box(platform, snow, 2.55, -0.064, 1.031, 1.754, 0.143, 0.185, 0.04)
  return (s) => {
    const [left, right] = totals(s.mask, s.perch),
      angle = clamp((left - right) * 0.026, -0.167, 0.167)
    car.position.y = s.height - base
    balance.rotation.z = angle
    const stacks = [0, 0],
      count = weights.filter((_, j) => s.mask & (1 << j)).length
    for (const tray of trays) tray.rotation.z = -angle
    crates.forEach(({ o, cursor }, i) => {
      const d = s.mask & (1 << i) ? 0 : 1,
        k = stacks[d]++,
        side = d ? 1 : -1
      const n = d ? 6 - count : count
      o.position.set(
        x +
          side * 0.977 * cos(angle) +
          ((k % 3) - (Math.min(3, n - 3 * Math.floor(k / 3)) - 1) / 2) * 0.481,
        1.568 + side * 0.977 * sin(angle) + Math.floor(k / 3) * 0.407,
        -0.78,
      )
      cursor.visible = s.stage === 'balance' && s.cursor === i
    })
    platform.position.y = s.job < 2 ? base : s.height
  }
}
function express(scene, g) {
  const begin = stops[3],
    span = finish - begin
  for (let d of [-1, 1]) {
    box(g, 0x9eaeb7, begin + span / 2 - 0.81, high - 0.41, d * 0.43, span + 2.93, 0.132, 0.113)
    box(g, teal, begin + span / 2 - 0.81, high - 0.69, d * 0.48, span + 2.93, 0.254, 0.212)
  }
  for (let i = -5; i < 90; i++) {
    const x = begin + i * 0.38
    box(g, wood, x, high - 0.523, 0, 0.25, 0.106, 1.55)
    box(g, snow, x, high - 0.48, 0.687, 0.268, 0.067, 0.238)
    if (i % 6 === 0) {
      box(g, teal, x, -0.113, 0, 0.222, 2.54, 1.16)
      for (let d of [-1, 1]) rod(g, teal, [x, 0.06, 0.504], [x + d * 1.12, high - 0.745, 0.504], 0.071)
    }
  }
  const sled = group(scene)
  box(sled, red, 0, -0.096, 0, 2.841, 0.179, 1.163, 0.037)
  box(sled, brass, 0, -0.099, 0.59, 2.827, 0.037, 0.022)
  box(sled, cedar, 0, -0.018, 0, 2.84, 0.036, 1.15)
  const wheels = []
  for (let d of [-1, 1]) {
    box(sled, iron, d * 1.21, 0.246, -0.512, 0.066, 0.518, 0.064)
    const wheel = group(sled, d * 1.05, -0.197, 0.464)
    disc(wheel, iron, 0, 0, 0, 0.172, 0.174)
    disc(wheel, brass, 0, 0, 0.091, 0.114, 0.019)
    box(wheel, teal, 0, 0, 0.107, 0.204, 0.036, 0.023)
    wheels.push(wheel)
  }
  box(sled, brass, 0, 0.5, -0.516, 2.476, 0.044, 0.055)
  lamp(sled, 1.256, 0.174, 0.26, 0.588)
  const props = trail.map(([offset, kind]) => {
    const x = begin + offset,
      o = group(scene, x, high, 0)
    if (kind === 'jump') {
      for (let i = -1; i <= 1; i++) oval(o, snow, i * 0.219, 0.061, 0, 0.266, i ? 0.213 : 0.337, 0.536)
      const arrow = cyl(o, mint, 0, 0.64, 0, 0, 0.282, 0.146, 4)
      arrow.rotation.y = 0.79
      box(o, mint, 0, 0.481, 0, 0.109, 0.183, 0.071)
    } else {
      cyl(o, teal, 0, 0.716, -0.974, 0.067, 2.66)
      const haloRing = halo(o, brass, 0, 1.131, -0.96, 0.369, 0.044)
      disc(o, teal, 0, 1.131, -0.966, 0.359, 0.071)
      sign(o, 0, 1.13, -0.886, 0.42, 0.44, 'F')
      const light = glow(o, 0, 1.14, -0.772, 1.62, 0xffac35, 0.477)
      return (passed) => {
        haloRing.material = passed ? mint : brass
        light.material.opacity = passed ? 1 : 0.36
      }
    }
    return (passed) => (o.visible = !passed)
  })
  return (s) => {
    const x = clamp(s.p.x, begin, finish)
    sled.position.set(x - 0.744, high, 0)
    wheels.forEach((w) => (w.rotation.z = -x / 0.17))
    props.forEach((update, i) => update(s.next > i))
  }
}
function crown(scene, g) {
  const x = stops[4] + 0.19
  const marks = nodes.map(([u, v], i) => {
    const o = group(scene, x + u, v + high, -0.81)
    disc(o, teal, 0, 0, 0, 0.195, 0.045)
    const ring = halo(o, gold, 0, 0, 0.016, 0.201, 0.026)
    sign(o, 0, 0, 0.063, 0.222, 0.211, String(i + 1))
    return { o, ring }
  })
  const strings = edges.map(([a, b]) =>
    rod(
      scene,
      dim,
      [x + nodes[a][0], high + nodes[a][1], -0.81],
      [x + nodes[b][0], high + nodes[b][1], -0.81],
      0.026,
    ),
  )
  for (let d of [-1, 1]) {
    cyl(g, wood, x + d * 1.932, high + 1.33, -1.27, 0.074, 2.75)
    lamp(scene, x + d * 1.932, high + 2.84, -1.27, 0.78)
  }
  return (s) => {
    const moves = options(s.path)
    marks.forEach(({ o, ring }, i) => {
      const current = i === s.path.at(-1),
        selected = i === moves[s.cursor]
      ring.material = current ? mint : selected || s.ending ? gold : dim
      o.scale.setScalar(selected && !s.flight ? 1.21 + 0.074 * sin(4 * s.t) : 1)
      o.position.y = high + nodes[i][1] + s.ending * 3.9
    })
    strings.forEach((o, i) => {
      const edge = edges[i]
      o.material = s.path.some((v, j) => j && edge.includes(v) && edge.includes(s.path[j - 1]))
        ? gold
        : dim
      o.position.y = high + (nodes[edge[0]][1] + nodes[edge[1]][1]) / 2 + s.ending * 3.9
    })
  }
}
function snowflakes(scene) {
  const geo = new T.SphereGeometry(1, 5, 4)
  const snowfalls = add(
    scene,
    new T.InstancedMesh(
      geo,
      new T.MeshBasicMaterial({ color: 0xe0f5ff, transparent: true, depthWrite: false }),
      1032,
    ),
  )
  const tmp = new T.Object3D()
  snowfalls.frustumCulled = false
  const fract = (v) => v - Math.floor(v)
  return (s, lens) => {
    snowfalls.visible = !!s
    if (!s) return
    snowfalls.material.opacity = (s.id === 6 ? s.weather : 1) * 0.84 * ease((s.season - 0.48) / 2.49)
    for (let i = 0; i < 1032; i++) {
      const x = fract(i * 0.34451),
        speed = 0.33 + 0.61 * fract(i * 0.65374)
      const u =
        ((x * 23 + s.t * 0.237 + 23000 - s.p.x) % 23) + s.p.x - 11.5 + 0.33 * sin(s.t * speed + i)
      const z = fract(i * 0.75663) * 10.43 - 7.19
      const v = fract(i * 0.35811 - (s.t * speed) / 6.72)
      tmp.position.set(u, s.height + 6.72 * v - 1.27, z)
      tmp.scale.setScalar(
        u < 50.64 && z > -1.66 && z < 1.59 ? 0 : 0.008 + 0.018 * fract(i * 0.43672) ** 3,
      )
      // A flake passing through the lens must never cover the characters.
      tmp.scale.multiplyScalar(ease((tmp.position.distanceToSquared(lens) - 0.28) / 1.65))
      tmp.updateMatrix()
      snowfalls.setMatrixAt(i, tmp.matrix)
    }
    snowfalls.instanceMatrix.needsUpdate = true
  }
}
function skyline(scene, g) {
  let seed = 7744
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const boulder = new T.DodecahedronGeometry(1, 0)
  function mound(x, y, z, r, h) {
    const o = mesh(g, boulder, snow, x, y, z)
    o.scale.set(r, h, r * 0.76)
    o.rotation.y = random() * PI
  }
  function pine(x, y, z, r) {
    cyl(g, wood, x, y + 0.67 * r, z, 0.089 * r, 1.69 * r, 0.137 * r, 7)
    for (let j = 0; j < 4; j++) {
      const w = (0.87 - j * 0.138) * r,
        top = y + (1.06 + j * 0.542) * r
      cyl(g, j % 2 ? 0x194853 : 0x153948, x, top, z, 0.021, r * 1.44, w, 9)
      cyl(g, snow, x, top + 0.177 * r, z, 0.016, r * 1.26, w * 0.89, 9)
    }
  }
  for (let i = 0; i < 42; i++) {
    const x = 49 + i * 1.64
    const y = (x < 68 ? -0.52 : -1.03) + 0.23 * sin(x)
    mound(x, y, -5.71, 2.52, 0.64)
    if (i % 4 === 0 || x > 104) {
      const h = y + 0.96
      box(g, i % 2 ? teal : cedar, x, h, -5.79, 1.99, 1.66, 1.88)
      for (let d of [-1, 1]) {
        box(g, wood, x + d * 0.565, h + 1.084, -5.76, 1.42, 0.185, 2.35).rotation.z = -d * 0.622
        box(g, snow, x + d * 0.565, h + 1.206, -5.76, 1.447, 0.137, 2.397).rotation.z = -d * 0.622
        for (let k of [-1, 1])
          box(g, gold, x + 0.484 * d + 0.093 * k, h + 0.089, -4.836, 0.152, 0.456, 0.049)
      }
      cyl(g, wood, x + 0.59, h + 1.47, -5.63, 0.133, 0.97)
    } else pine(x, y, -4.9 - random() * 2, 0.66 + random() * 0.87)
    if (i % 3 === 0 && Math.abs(x + 0.94 - 60) > 1.95) pine(x + 0.94, y, -3.21, 0.69 + random() * 0.59)
  }
  for (let i = 0; i < 138; i++) {
    const x = 50.38 + random() * 64
    const y = x < 68 ? 0.18 : 1.37
    if ((x > 56.65 && x < 63.39) || (x > 64.1 && x < 105.43)) continue
    mound(x, y, -1.31, 0.47 + random() * 0.49, 0.21 + random() * 0.26)
  }
  const boards = plank()
  function deck(a, b, y) {
    const w = b - a,
      x = (a + b) / 2
    for (let j = -4; j <= 4; j++)
      box(scene, boards[(j + 4) % 4], x, y - 0.065, 0.231 * j, w, 0.13, 0.229, 0.009)
    for (let d of [-1, 1]) {
      box(g, snow, x, y - 0.073, d * 1.01, w, 0.18, 0.236, 0.068)
      box(g, teal, x, y - 0.257, d * 0.943, w, 0.223, 0.206)
      box(g, brass, x, y - 0.219, d * 1.056, w, 0.019, 0.026)
      for (let k = a + 0.25; k < b; k += 1.62) cyl(g, wood, k, y - 1.799, d * 0.829, 0.13, 3.2)
    }
  }
  deck(50.1, 57.37, base)
  deck(62.68, 64.53, base)
  deck(105.48, 114.14, high)
  for (const x of [51.42, 56.34, 63.24, 106.2, 113.44]) {
    const y = x < 65 ? base : high
    cyl(g, teal, x, y + 0.925, -1.01, 0.052, 1.87)
    lamp(scene, x, y + 1.96, -1.01, 0.81)
    oval(g, snow, x, y + 2.16, -1.01, 0.17, 0.072, 0.172)
  }
  cyl(g, teal, 69.57, high + 0.858, -1.02, 0.06, 1.88)
  sign(scene, 69.57, high + 1.46, -0.894, 1.39, 0.288, 'NORTHBOUND')
}
export function winterSet(parent, cap, shoulder) {
  const scene = group(parent),
    g = group(scene)
  skyline(scene, g)
  const controls = [
    firstBells(scene, g),
    lake(scene, g),
    parcelLift(scene, g),
    express(scene, g),
    crown(scene, g),
  ]
  merge(g, true)
  const weather = snowflakes(scene)
  const bird = robin(scene)
  const light = add(parent, new T.PointLight(0xffb565, 0, 4.45, 1.54))
  const gleam = glow(scene, 0, 0, 0, 0.79, 0xffb33d, 0.33)
  const gale = stormSet(parent)
  const inside = workshop(parent)
  const summit = snowfall(4)
  summit.ending = 1
  const resting = snowfall()
  let previous = null
  const wanted = vec()
  return (s, delta, x, eye) => {
    scene.visible = x > 71
    light.intensity = s ? 2.41 * ease(s.season / 2.39) : 0
    gale(s, delta)
    inside(s, delta)
    if (!scene.visible) return
    weather(s, parent.worldToLocal(eye.clone()))
    bird.o.visible = gleam.visible = !!s
    controls.forEach((f) => f(s?.id >= 5 ? summit : (s ?? resting)))
    if (!s) return
    const { stage, t, age, p, job } = s
    const shot = stage === 'scarf' ? scarfPose(age) : null
    const warm = shot?.camera ?? 0
    light.position.set(p.x + 0.91 - warm * 0.82, s.height + 1.18, 1.271)
    light.intensity += 0.69 * warm
    light.color.setHex(s.id === 6 ? 0xffc279 : 0xffb565)
    if (s.id === 6) light.intensity += 1.38 * (1 - s.weather)
    const o = bird.o
    let tx = p.x + 0.96,
      ty = s.height + 1.48,
      tz = -0.29,
      fly = 1,
      turn = -0.56
    if (s.id === 6) {
      ;[tx, ty, tz] = clockBird(s)
    } else if (s.id === 5) {
      ;[tx, ty, tz] = stormRobin(s)
      if (stage === 'squall') {
        fly = s.weather
        turn = 0.4 + 0.79 * s.weather
      }
    } else if (stage === 'flakes') {
      const u = ease((age - 0.48) / 1.75)
      tx = s.ax + u * 2.46
      ty = 2.29 + 0.456 * sin(PI * u) - 0.353 * u
      tz = 0
      fly = u
      turn = 0.4 + 0.95 * u
    } else if (stage === 'bells') {
      const i = clamp(Math.floor((age - 0.29) / 0.88), 0, bells[s.round].length - 1)
      tx = stops[0] + 0.39 + ((s.playing ? bells[s.round][i] : s.cursor) - 1.5) * 0.757
      ty = 2.285 - (s.lit >= 0 ? 0.14 : 0)
      tz = -0.44
    } else if (stage === 'ice') {
      const i = sparks.findIndex((v, j) => !(s.got & (1 << j)))
      const [u, z] = onIce(i === -1 ? 17 : sparks[i])
      tx = u + 0.32
      ty = 0.91
      tz = z < 0 ? z + 0.5 : z - 0.41
    } else if (stage === 'balance') {
      const [l, r] = totals(s.mask, s.perch)
      tx = stops[2] + 0.22 + s.perch * 0.977
      ty = 2.59 + s.perch * 0.977 * sin(clamp((l - r) * 0.026, -0.167, 0.167))
      tz = -0.77
      fly = 0
    } else if (stage === 'riding' || stage === 'sled') {
      const next = upcoming(s)
      tx = p.x + clamp(next?.gap ?? 1.56, 1.06, 2.42)
      ty = high + (next?.kind === 'wave' ? 1.67 : 1.12)
      tz = -0.13
    } else if (stage === 'stars') {
      const from = nodes[s.flight?.from ?? s.path.at(-1)],
        to = nodes[s.path.at(-1)]
      const u = ease(s.flight?.u ?? 1)
      tx = stops[4] + 0.19 + from[0] + u * (to[0] - from[0])
      ty = high + from[1] + u * (to[1] - from[1]) + 0.44 + 0.146 * sin(PI * u)
      tz = -0.47
    } else if (stage === 'aurora' || stage === 'together' || stage === 'scarf') {
      const v = s.ending
      tx = p.x - 0.77 - 0.79 * v
      ty = high + 1.61 + sin(PI * v) * 0.87 + 0.545 * v
      tz = 0.01 + 0.079 * v
      turn = 0.4 * v
      fly = 1 - v
    }
    wanted.set(tx, ty, tz)
    const perchWeight =
      stage === 'flakes' ? 1 - fly : s.id === 6 ? 0 : s.id === 5 ? 1 - s.weather : s.ending
    if (perchWeight) {
      // Settle back onto the same cap the robin landed on inside the shed.
      const perch = capPerch(parent, cap)
      wanted.lerp(perch, ease((perchWeight - 0.57) / 0.43))
    }
    const visit = shot?.shoulder ?? 0
    const flap = sin(PI * visit)
    o.scale.setScalar(1 - 0.4 * visit)
    if (visit > 0) {
      const landing = parent.worldToLocal(shoulder.getWorldPosition(vec()))
      landing.y += 0.145
      wanted.lerp(landing, visit)
      wanted.x -= 0.31 * flap
      wanted.y += 0.41 * flap
      turn += 0.54 * visit
      fly = flap
    }
    if (shot) {
      // Lift clear of the cap before the camera closes in. Return from the
      // lamppost side as Arthur turns his eyes toward the approaching wings.
      const away = ease((age - 0.31) / 1.12) - ease((shot.time - 6.74) / 1.1)
      wanted.x -= 2.43 * away
      wanted.y += 0.64 * away + 0.32 * sin(PI * away)
      wanted.z -= 0.72 * away
      fly = Math.max(fly, away)
      turn -= 1.2 * away
    }
    const distance = o.position.distanceTo(wanted)
    o.position.lerp(
      wanted,
      previous !== s || shot ? 1 : 1 - Math.exp(-delta * (stage === 'stars' ? 22 : 9)),
    )
    previous = s
    if (!shot) fly = Math.max(fly, clamp(distance * 2.5))
    o.position.y += 0.009 * fly * sin(t * 4) * Math.min(1, delta * 60)
    o.rotation.y = turn + 0.13 * sin(t * 3)
    const land = shot ? Math.exp(-(((shot.time - 7.88) / 0.112) ** 2)) : 0
    bird.animate(t, fly, gleam, 0, land)
  }
}
