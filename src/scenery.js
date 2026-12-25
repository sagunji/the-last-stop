import * as T from 'three'
import { add, group, vec, box, cyl, mesh, oval, prop, brass, iron, paint, PI, sin, cos } from './art.js'
import { glow, plank, merge, sign } from './world.js'
import { lit } from './surface.js'
import { stops, stones, ferry } from './outings.js'
const timber = 0x643931,
  cedar = 0xad5740,
  navy = 0x163e47,
  bright = lit(5, 2.46, 0.48),
  gold = lit(2.5, 1.04, 0.23)
export function rod(g, m, a, b, r, r2 = r) {
  const v = vec(...b).sub(vec(...a)),
    mid = vec(...a).addScaledVector(v, 0.5)
  const o = cyl(g, m, ...mid.toArray(), r2, v.length(), r, 10)
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize())
  return o
}
export function disc(g, m, x, y, z, r, h) {
  const o = cyl(g, m, x, y, z, r, h, r, 32)
  o.rotation.x = PI / 2
  return o
}
export function halo(g, m, x, y, z, r, w) {
  return mesh(g, new T.TorusGeometry(r, w, 8, 48), m, x, y, z)
}
export function lamp(parent, x, y, z, scale = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(scale)
  cyl(g, iron, 0, 0.215, 0, 0.045, 0.129, 0.21)
  oval(g, brass, 0, 0.29, 0, 0.048)
  for (let d of [-1, 1]) {
    cyl(g, brass, 0, 0.145 * d, 0, 0.172, 0.03)
    if (d === 1) cyl(g, navy, 0, -0.177, 0, 0.17, 0.042, 0.13)
    for (let f of [-1, 1]) cyl(g, iron, 0.109 * d, 0, f * 0.109, 0.011, 0.31)
  }
  const bulb = cyl(g, bright, 0, 0, 0, 0.152, 0.27, 0.142, 12)
  const light = glow(g, 0, 0, 0.19, 1.16, 0xffb138, 0.67)
  return (on, pulse = false) => {
    bulb.material = on ? bright : paint(0x517087, 0.2)
    bulb.scale.y = pulse ? 1.08 : 1
    light.visible = on
    light.scale.setScalar(pulse ? 2 : 1.16)
    g.scale.setScalar(scale * (pulse ? 1.23 : 1))
  }
}
export function landscape(scene, dusk) {
  let seed = 420
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pick = (a) => a[Math.floor(rnd() * a.length)]
  const staticSet = group(scene),
    details = group(scene)
  const rock = new T.DodecahedronGeometry(1, 0)
  function lump(g, m, x, y, z, w, h, d) {
    const o = mesh(g, rock, m, x, y, z)
    o.scale.set(w, h, d)
    o.rotation.y = rnd() * 6
    return o
  }
  const leaf = prop(new T.Group(), 'maple').children[0].geometry.clone().center()
  const colors = [0xffbb45, 0xe05224, 0xd32e0d, 0xf18a26, 0xffcf65].map(
    (color) => new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
  )
  function tree(x, y, z, r) {
    const bark = dusk ? 0x302333 : 0x633734
    rod(staticSet, bark, [x, y - 1, z], [x + 0.08, y + 2.53 * r, z], 0.18 * r, 0.07 * r)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        dx = r * cos(a) * (0.5 + rnd() * 0.68),
        dz = r * sin(a),
        dy = r * (2.22 + rnd() * 1.34) + (x === 10.35 ? 1.19 : 0)
      rod(staticSet, bark, [x, y + 1.26 * r, z], [x + dx, y + dy, z + dz], 0.079 * r, 0.023 * r)
      for (let j = 0; j < 11; j++)
        lump(
          details,
          pick(dusk ? [0x733e44, 0x913f39, 0x4a354a] : [0xf89027, 0xdb3e16, 0xc04323, 0xffb831]),
          x + dx + r * (rnd() - 0.5),
          y + dy + r * (rnd() - 0.5),
          z + dz + r * (rnd() - 0.5),
          r * (0.27 + rnd() * 0.35),
          r * (0.23 + rnd() * 0.4),
          r * 0.58,
        )
    }
  }
  for (let i = 0; i < 15; i++) {
    const x = i * 2 - 4
    if (!dusk && x > 16) continue
    if (dusk) {
      const y = -1.6 + rnd() * 0.36,
        z = -5.4 - rnd() * 2
      box(details, pick([0x6e3540, 0x684254, 0x405266]), x, y, z, 1.72, 1.83, 1.3)
      for (let d of [-1, 1])
        box(details, 0x262034, x + 0.49 * d, y + 1.19, z, 1.24, 0.14, 1.6).rotation.z = -d * 0.62
      for (let j = -1; j <= 1; j++)
        for (let k = 0; k < 2; k++)
          box(
            details,
            rnd() > 0.4 ? gold : 0x413243,
            x + 0.48 * j,
            y + 0.37 - k * 0.6,
            z + 0.66,
            0.21,
            0.28,
            0.036,
          )
      box(details, 0x2e2333, x + 0.62, y + 1.35, z, 0.27, 0.89, 0.26)
    } else {
      lump(details, 0x627037, x, -1, -5.65, 2.9, 1.4, 2.3)
      for (let j = 0; j < 4; j++)
        lump(
          details,
          pick([0x9a602e, 0x596533, 0x907328]),
          x + rnd(),
          0.16,
          -5.86 + rnd() * 0.5,
          0.83,
          0.35 + rnd() * 0.46,
          0.53,
        )
    }
  }
  for (let x of dusk ? [-1, 7, 14, 22] : [-2, 0.73, 5.3, 10.66, 14])
    tree(x, dusk ? -1 : 0, dusk ? -3.8 : -5.07, 1.1 + rnd() * 0.45)
  const wood = plank()
  function pier(x, y, w) {
    for (let j = 0; j < 9; j++) box(scene, pick(wood), x, y - 0.08, -1 + j * 0.25, w, 0.16, 0.25, 0.014)
    for (let d of [-1, 1]) {
      box(staticSet, navy, x, y - 0.227, d * 0.94, w, 0.18, 0.22)
      box(staticSet, brass, x, y - 0.215, d * 1.06, w, 0.031, 0.02)
      for (let u = x - w / 2 + 0.21; u < x + w / 2; u += 1.31) {
        cyl(staticSet, timber, u, y - 1.26, d * 0.95, 0.121, 2.29)
        cyl(staticSet, iron, u, y - 0.38, d * 0.95, 0.13, 0.12)
        disc(staticSet, brass, u, y - 0.217, 1.1, 0.035, 0.026)
      }
    }
  }
  const motes = Array.from({ length: dusk ? 108 : 67 }, () => {
    const o = dusk ? mesh(scene, rock, bright) : mesh(scene, leaf, pick(colors))
    o.castShadow = false
    o.scale.setScalar(dusk ? 0.012 : 0.71 + rnd() * 0.51)
    return [o, rnd() * 28, rnd() * 4, rnd() * 5 - 3, 0.56 + rnd()]
  })
  // A second, faster current of leaves traces the slipstream of the express.
  const gust = dusk
    ? []
    : Array.from({ length: 31 }, (_, i) => {
        const o = mesh(scene, leaf, colors[i % colors.length])
        o.castShadow = false
        return [o, i * 0.043, 0.18 + ((i * 1.391) % 1.36), 0.36 * sin(i * 7)]
      })
  const animate = dusk ? line() : garden()
  merge(staticSet, true)
  merge(details, false)
  return (s, clock = s.t) => {
    const t = clock
    for (const [o, delay, height, z] of gust) {
      const age = s.t - delay
      o.visible = !!s.approach && age > 0 && age < 4.7
      if (o.visible) {
        o.position.set(
          -11 + age * 4.25,
          height + 0.37 * sin(4 * age + delay) - 0.08 * age,
          z + sin(age) * 0.28,
        )
        o.rotation.set(age * 4 + height, age * 7, delay + age)
        o.scale.setScalar(1.36 * Math.min(1, (4.7 - age) * 2.6))
      }
    }
    for (const [o, x, y, z, k] of motes) {
      if (dusk) {
        o.position.set(x - 4 + 0.31 * cos(k * t), y - 0.68 + 0.2 * sin(k * t + x), z)
        o.scale.setScalar(0.014 * (0.54 + 0.45 * sin(2 * t * k + x)))
      } else {
        o.position.set(
          ((x + t * k * 1.37) % 22) - 4,
          ((y + 4 - ((t * k * 0.46) % 4)) % 4) - 0.17,
          z + 0.27 * sin(t * k + x),
        )
        o.rotation.set(t * k, x + t * 0.65, 0.8 * sin(k * t + y))
      }
    }
    animate(s)
  }
  function garden() {
    pier(-1, 0, 5.68)
    pier(14.35, 0.05, 4.89)
    for (let x of [-2.8, -1.55, -0.3, 0.95, 12.4, 13.65, 14.9]) {
      box(staticSet, timber, x, 0.53, -1, 0.096, 1.12, 0.12)
      cyl(staticSet, brass, x, 1.1, -1, 0.092, 0.054)
      if (x !== -1.55 && x !== 0.95 && x !== 14.9 && x !== 13.65)
        for (let y of [0.41, 0.89]) box(staticSet, cedar, x + 0.625, y, -1, 1.25, 0.103, 0.08)
    }
    sign(scene, 0.29, 1.27, -0.88, 1.34, 0.32, 'MILL POND')
    for (let i = 0; i < 135; i++) {
      const x = rnd() * 4 - 2.26
      const o = mesh(details, leaf, pick(colors), x, 0.011, rnd() * 2 - 1)
      o.rotation.y = rnd() * 6
    }
    // A narrow service walk passes behind the mill to the other bank.
    box(staticSet, timber, 6.64, -0.11, -3.81, 14.3, 0.22, 1.17)
    for (let j = 0; j <= 14; j++) {
      const x = j - 0.35
      cyl(staticSet, timber, x, -0.48, -3.46, 0.086, 1.01)
      box(staticSet, cedar, x, 0.29, -4.35, 0.065, 0.63, 0.07)
    }
    box(staticSet, cedar, 6.64, 0.58, -4.35, 14.3, 0.07, 0.08)
    for (let x of [-0.54, 13.98]) box(staticSet, timber, x, -0.089, -2.18, 1.18, 0.178, 2.23)
    const water = paint(0x316e79, 0.18, 0.23)
    box(scene, water, 6.75, -0.49, 0, 21.5, 0.25, 13)
    const glints = group(scene)
    for (let i = 0; i < 650; i++) {
      box(
        glints,
        pick([0x8ec3bd, 0x3f888c, 0xf6c47e, 0x719593]),
        rnd() * 17 - 2,
        -0.361,
        rnd() * 8 - 4,
        0.045 + rnd() * 0.42,
        0.006,
        0.007 + rnd() * 0.03,
      )
    }
    merge(glints, false)
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 13,
        z = rnd() * 2 - 3.5
      lump(
        details,
        pick([0x686361, 0x544644, 0x40514c]),
        x,
        -0.39,
        z,
        0.27 + rnd() * 0.34,
        0.11 + rnd() * 0.48,
        0.46,
      )
      if (i % 3 === 0)
        for (let k = 0; k < 5; k++) {
          const u = x + 0.09 * k,
            h = 0.24 + rnd() * 0.45
          cyl(details, 0x859747, u, h / 2 - 0.26, z, 0.014, h + 0.2)
          cyl(details, 0x884230, u, h - 0.17, z, 0.034, 0.21)
        }
    }
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 12,
        z = 1 + rnd() * 2.3
      cyl(
        details,
        pick([0x67853d, 0x7d8e38, 0x498354]),
        x,
        -0.341,
        z,
        0.12 + rnd() * 0.23,
        0.022,
        0.18,
        11,
      )
      if (i % 4 === 0)
        for (let j = 0; j < 7; j++)
          lump(details, 0xffb69f, x + 0.061 * cos(j), -0.317, z + 0.061 * sin(j), 0.056, 0.063, 0.05)
    }
    for (let i = 0; i < 210; i++) {
      const x = 13 * rnd(),
        z = -2.98 + rnd() * 0.62,
        h = 0.15 + rnd() * 0.39
      const g = cyl(
        details,
        pick([0x5b6925, 0xe0a841, 0x926027]),
        x,
        h / 2 - 0.19,
        z,
        0.002,
        h,
        0.045,
        4,
      )
      g.rotation.z = rnd() - 0.5
    }
    const [x, y, z] = stones[1]
    cyl(staticSet, timber, x, y - 0.5, z, 0.49, 1, 0.56, 13)
    for (let i = 0; i < 4; i++)
      cyl(staticSet, i % 2 ? 0xd18e53 : 0xbb7648, x, y - 0.01 + i * 0.003, z, 0.464 - i * 0.083, 0.019)
    for (let i = 0; i < 14; i++)
      cyl(
        staticSet,
        0x77402b,
        x + 0.46 * cos(i * 0.45),
        y - 0.34,
        z + 0.46 * sin(i * 0.45),
        0.059,
        0.616,
        0.093,
        7,
      )
    const [u, v, w] = stones[2]
    cyl(staticSet, 0x655656, u, v - 0.57, w, 0.46, 1.11, 0.75, 9)
    cyl(staticSet, 0x82953e, u, v - 0.061, w, 0.487, 0.122, 0.55, 9)
    for (let i = 0; i < 17; i++)
      lump(
        details,
        pick([0x858931, 0xa1ac4c, 0x54642b]),
        u + 0.49 * cos(i * 2.4),
        v - 0.09,
        w + 0.49 * sin(i * 2.4),
        0.099,
        0.117,
        0.08,
      )
    // Painted mill, wheel hub, curved buckets and a pulley over the lock.
    box(staticSet, 0x893a2c, 7.4, 1.4, -3.34, 3.57, 3.65, 1.26)
    for (let j = 0; j < 22; j++)
      box(
        staticSet,
        pick([0xa54a35, 0xb36340, 0x904029]),
        7.4,
        j * 0.17 - 0.39,
        -2.66,
        3.6,
        0.163,
        0.11,
      )
    for (let x of [5.67, 7.4, 9.13]) box(staticSet, timber, x, 1.37, -2.57, 0.123, 3.58, 0.16)
    for (let x of [6.47, 8.37]) {
      box(staticSet, timber, x, 1.88, -2.54, 1.14, 1.62, 0.11)
      for (let j of [-1, 1])
        for (let k = -1; k <= 1; k++)
          box(staticSet, gold, x + j * 0.247, 1.88 + k * 0.48, -2.47, 0.415, 0.411, 0.06)
    }
    box(staticSet, navy, 7.4, 3.21, -3.2, 4.23, 0.32, 2.35)
    const wheel = group(scene)
    for (let j = 0; j < 14; j++) {
      const a = (2 * PI * j) / 14
      box(wheel, cedar, 1.26 * cos(a), 1.26 * sin(a), 0, 0.27, 0.088, 0.61).rotation.z = a
      for (let d of [-1, 1]) {
        box(wheel, timber, 0.64 * cos(a), 0.64 * sin(a), d * 0.226, 1.31, 0.094, 0.083).rotation.z = a
        disc(wheel, brass, 1.08 * cos(a), 1.08 * sin(a), d * 0.321, 0.037, 0.037)
      }
    }
    for (let d of [-1, 1]) {
      halo(wheel, timber, 0, 0, d * 0.23, 1.09, 0.093)
      halo(wheel, brass, 0, 0, d * 0.31, 1.09, 0.02)
    }
    disc(wheel, iron, 0, 0, 0, 0.23, 0.83)
    disc(wheel, brass, 0, 0, 0.44, 0.17, 0.06)
    merge(wheel, true)
    wheel.position.set(7.18, 1.05, -1.85)
    // A framed cradle rises under the pontoons at the end of the crossing.
    const cradle = group(scene, 8.5, 0, 0)
    for (let d of [-1, 1]) {
      const x = d * 0.59
      box(staticSet, navy, 8.5 + x, 0.18, -0.86, 0.113, 2.16, 0.128)
      cyl(staticSet, brass, 8.5 + x, 1.26, -0.86, 0.098, 0.092)
      box(cradle, timber, x, -0.37, 0, 0.17, 0.126, 1.78)
      box(cradle, iron, x, -0.113, -0.82, 0.19, 0.59, 0.18)
      box(cradle, brass, x, -0.37, 0.892, 0.146, 0.095, 0.021)
      rod(cradle, iron, [x, -0.73, -0.8], [x, -0.38, 0.54], 0.057)
    }
    box(cradle, navy, 0, -0.391, 0.766, 1.3, 0.13, 0.12)
    box(cradle, brass, 0, -0.381, 0.832, 1.26, 0.022, 0.014)
    const raft = group(scene)
    for (let j = 0; j < 7; j++)
      box(raft, wood[j % 4], 0, -0.066, j * 0.18 - 0.54, 1.38, 0.132, 0.178, 0.016)
    for (let d of [-1, 1]) {
      cyl(raft, navy, 0.47 * d, -0.21, 0, 0.174, 1.38).rotation.x = PI / 2
      box(raft, cedar, 0, -0.144, 0.64 * d, 1.4, 0.17, 0.055, 0.02)
      for (let k of [-1, 1]) disc(raft, brass, k * 0.56, -0.14, d * 0.679, 0.03, 0.03)
    }
    cyl(raft, iron, -0.58, 0.33, -0.53, 0.031, 0.72)
    lamp(raft, -0.58, 0.78, -0.53, 0.65)
    tree(10.35, -0.32, -1.31, 1.32)
    rod(staticSet, timber, [10.45, 0.48, -1.31], [11.53, 1.28, 0.08], 0.22, 0.108)
    for (let i of [4, 5]) {
      const [x, y, z] = stones[i]
      rod(staticSet, timber, [10.3, 0.34, -1.31], [x, y - 0.18, z], 0.147, 0.139)
      for (let d of [-1, 0, 1])
        box(scene, wood[2], x, y - 0.078, z + 0.246 * d, 1.01, 0.156, 0.244, 0.035)
      for (let d of [-1, 1]) box(staticSet, brass, x + d * 0.38, y - 0.129, z, 0.06, 0.23, 0.76)
    }
    return (s) => {
      glints.position.set(0.14 * sin(s.t * 1.23), 0, 0.18 * sin(s.t * 0.76))
      wheel.rotation.z = -s.drift * 1.58 - 0.028 * sin(s.t)
      raft.position.set(...ferry(s))
      cradle.position.y = raft.position.y
      raft.rotation.z = 0.017 * sin(s.t * 3.1)
    }
  }
  function line() {
    for (let d of [-1, 1]) {
      box(staticSet, iron, 10, -0.11, d * 0.39, 29, 0.135, 0.09)
      box(staticSet, 0xb7a6a2, 10, -0.017, d * 0.39, 29, 0.034, 0.124)
      box(staticSet, navy, 10, -0.45, d * 0.52, 29, 0.36, 0.24)
      box(staticSet, brass, 10, -0.37, d * 0.645, 29, 0.026, 0.01)
    }
    for (let i = -5; i < 62; i++) {
      box(staticSet, i % 2 ? timber : 0x78422d, i * 0.386, -0.227, 0, 0.224, 0.14, 1.6)
      for (let d of [-1, 1]) disc(staticSet, brass, i * 0.386, -0.48, d * 0.65, 0.028, 0.03)
      if (i % 5 === 0) {
        box(staticSet, iron, i * 0.386, -1.72, 0, 0.24, 2.34, 1.15)
        for (let d of [-1, 1])
          rod(staticSet, navy, [i * 0.386, -1.66, 0.49], [i * 0.386 + d * 0.94, -0.6, 0.49], 0.099)
      }
    }
    pier(21.95, 0.36, 4.1)
    for (let x of [-2, 1, 7, 13, 18, 21.65]) {
      cyl(staticSet, timber, x, 0.19, -1, 0.069, 4.7, 0.111)
      cyl(staticSet, brass, x, 2.43, -1, 0.102, 0.18)
      lamp(scene, x, 2.68, -1, 0.66)
    }
    function garland(left, right, base, sag, z) {
      let last = [left, base, z]
      const n = Math.ceil((right - left) * 4),
        bulbs = []
      for (let i = 1; i <= n; i++) {
        const u = i / n,
          x = left + u * (right - left),
          y = base - sag * 4 * u * (1 - u)
        rod(staticSet, iron, last, [x, y, z], 0.012)
        if (i % 2) {
          cyl(staticSet, iron, x, y - 0.068, z, 0.027, 0.133)
          const bulb = oval(scene, gold, x, y - 0.167, z, 0.052, 0.071, 0.052)
          const flare = glow(scene, x, y - 0.17, z + 0.075, 0.69, 0xff9834, 0.51)
          bulbs.push([bulb, flare])
        }
        last = [x, y, z]
      }
      return bulbs
    }
    const sets = [
      [1, 7],
      [7, 13],
      [13, 18],
      [18, 21.65],
    ].map(([a, b], j) => garland(a, b, j === 3 ? 2.42 : 2.7, j === 3 ? 0.17 : 0.39, -1.07))
    const welcome = garland(-2, 1, 2.32, 0.27, -1)
    garland(17.7, 22.75, 2.68, 0.56, -2.41)
    const lamps = []
    for (let i = 0; i < 3; i++) {
      const x = stops[i],
        set = []
      for (let d of [-1, 1]) {
        cyl(staticSet, navy, x + d * 1.43, 0.26, -0.69, 0.067, 3.86)
        for (let y of [0.1, 1.81, 2.12]) cyl(staticSet, brass, x + d * 1.43, y, -0.69, 0.085, 0.073)
        rod(staticSet, navy, [x + d * 1.43, 1.53, -0.69], [x + d * 0.94, 2.03, -0.69], 0.04)
      }
      box(staticSet, navy, x, 2.04, -0.69, 3.2, 0.121, 0.16)
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 0.779
        cyl(staticSet, brass, u, 1.82, -0.69, 0.023, 0.41)
        set.push(lamp(scene, u, 1.42, -0.69, 1.38))
        sign(scene, u, 1.91, -0.565, 0.37, 0.194, ['←', 'F', '→'][j + 1])
      }
      lamps.push(set)
    }
    sign(scene, 19.66, 1.88, -1, 1.24, 0.31, 'LARCH')
    sign(scene, -2.93, 1.73, -1.13, 1.59, 0.33, 'LANTERN LINE')
    cyl(staticSet, iron, -2.94, 0.82, -1.17, 0.045, 1.65)
    const cart = group(scene),
      wheels = []
    // Room for Arthur on the same inspection trolley, behind the controls.
    for (let j = -2; j <= 2; j++)
      box(cart, wood[(j + 2) % 4], -0.76, 0.312, j * 0.21, 2.65, 0.096, 0.21, 0.016)
    for (let d of [-1, 1]) {
      box(cart, 0x9b1d15, -0.76, 0.221, 0.47 * d, 2.7, 0.153, 0.109, 0.019)
      box(cart, brass, -0.76, 0.267, 0.53 * d, 2.71, 0.022, 0.015)
      box(cart, iron, -0.76 + d * 1.24, 0.48, -0.46, 0.06, 0.46, 0.06)
      for (let k of [-1, 1]) {
        const w = group(cart, -0.76 + 1.129 * d, 0.159, 0.412 * k)
        disc(w, iron, 0, 0, 0, 0.161, 0.125)
        disc(w, 0xb92e17, 0, 0, k * 0.068, 0.127, 0.022)
        disc(w, brass, 0, 0, k * 0.09, 0.052, 0.026)
        for (let a = 0; a < 3; a++)
          box(w, brass, 0, 0, 0.087 * k, 0.218, 0.019, 0.016).rotation.z = (a * PI) / 3
        wheels.push(w)
      }
    }
    box(cart, brass, -0.76, 0.721, -0.46, 2.56, 0.061, 0.061, 0.019)
    lamp(cart, 0.51, 0.52, 0.19, 0.54)
    const sparks = Array.from({ length: 33 }, (_, i) => {
      const o = mesh(scene, rock, bright)
      o.castShadow = false
      return [o, (i % 3) - 1, rnd() * PI * 2, rnd() * 0.32]
    })
    const lantern = add(cart, new T.PointLight(0xffac48, 1.02, 2.14, 1.62), 0.52, 0.71, 0.5)
    const pool = add(scene, new T.PointLight(0xffa84d, 0, 3.5, 1.6), 0, 1.4, 0.51)
    add(scene, new T.PointLight(0xffbd72, 1.71, 3.51, 1.5), 20.45, 1.81, 1.42)
    return (s) => {
      for (const [o, j, theta, delay] of sparks) {
        const life = s.age - delay
        o.visible = s.stage === 'shine' && life > 0 && life < 0.9
        if (o.visible) {
          o.position.set(
            s.p.x + 0.779 * j + life * 0.62 * cos(theta),
            1.48 + life * (sin(theta) * 0.62 + 0.91) - life * life * 0.77,
            -0.39 + delay,
          )
          o.scale.setScalar((0.9 - life) * 0.034)
        }
      }
      // The first lights lead them from the jetty onto the inspection trolley.
      welcome.forEach(([bulb, flare], i) => {
        const on = !s.departing || s.departing > 1.68 + i * 0.29
        bulb.material = on ? gold : iron
        flare.visible = on
      })
      cart.position.x = s.p.x
      for (let w of wheels) w.rotation.z = -s.p.x / 0.16
      lantern.intensity = 0.76 + 0.046 * sin(5 * s.t)
      pool.position.x = stops[s.at] + (s.lit - 1) * 0.84
      pool.intensity = s.lit >= 0 ? 1.69 : 0
      lamps.forEach((set, i) =>
        set.forEach((lamp, j) => {
          const pulse = i === s.at && j === s.lit
          lamp(i < s.at || (s.stage === 'shine' && i === s.at) || pulse, pulse)
        }),
      )
      sets.forEach((set, i) =>
        set.forEach(([bulb, flare], j) => {
          const on = i < s.at || (i === s.at && (i === 3 || (s.stage === 'shine' && s.age * 11 >= j)))
          bulb.material = on ? gold : iron
          flare.visible = on
        }),
      )
    }
  }
}
