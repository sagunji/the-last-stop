import * as T from 'three'
import { group, vec, add, paint, box, oval, cyl, brass, iron, PI, sin, cos, pip } from './art.js'
import { merge, sign, plank, shade, glow } from './world.js'
import { rod, disc, halo, lamp } from './scenery.js'
import { lit } from './surface.js'
import { locomotive } from './clock-art.js'
import { robin } from './robin.js'
import { geometry } from './rig.js'
import { snowflakes } from './winter-art.js'
import { clamp } from './physics.js'
import { motionState } from './motion.js'
import { ease } from './outings.js'
import { stop, departureDistance, farewellDuration } from './finale.js'
import data from '../assets/finale.json'
import bytes from '../assets/finale.bin'

const snow = 0xe1efff,
  red = 0xb42b1c,
  wood = 0x7d4235,
  cream = 0xffdfa4,
  teal = 0x0c5054,
  ink = 0x122836
const amber = lit(2.3, 0.87, 0.18),
  gold = lit(3.5, 1.77, 0.48)
const mix = (a, b, u) => a + (b - a) * u
const next = vec(),
  q = new T.Quaternion(),
  r = new T.Quaternion()
function sample(node, a, b, u, w = 1) {
  node.position.lerp(next.set(mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)), w)
  node.quaternion.slerp(q.fromArray(a, 3).slerp(r.fromArray(b, 3), u), w)
}
// Use the film's hesitation, glance, leap and double wave on the game rig.
function answer(robot, seconds) {
  const f = clamp(seconds * 24, 0, data.answer.length - 1)
  const i = Math.floor(f),
    u = f - i
  const a = data.answer[i],
    b = data.answer[Math.min(i + 1, data.answer.length - 1)]
  const w = ease(seconds / 0.27) * (1 - ease((seconds - 5.42) / 0.86))
  for (const { joint, key } of Object.values(robot.bones)) sample(joint, a[key], b[key], u, w)
  const eyes = robot.eyes.morphTargetInfluences
  for (let j = 0; j < 3; j++) eyes[j] = mix(eyes[j], mix(a.eyes[j], b.eyes[j], u), w)
}
function theo(parent) {
  const o = group(parent, 2.97, 1.17, -1.49)
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
  const part = (k) => add(o, new T.Mesh(geometry(bytes, data[k], false), cloth))
  const head = part('head')
  part('coat')
  // Reparent the coat-local meshes without changing the Blender bind pose.
  function joint(key, parent, base) {
    const pivot = vec(...data.armPivots[key])
    const bone = group(parent)
    bone.position.copy(pivot)
    if (base) bone.position.sub(vec(...data.armPivots[base]))
    const mesh = part(key)
    bone.add(mesh)
    mesh.position.copy(pivot).negate()
    return bone
  }
  const shoulder = joint('upper', o)
  const elbow = joint('sleeve', shoulder, 'upper')
  const wrist = joint('hand', elbow, 'sleeve')
  const swing = new T.Quaternion()
  const rest = data.headMotion.at(-1)
  return (s) => {
    const { stage, age, t } = s
    const hello = stage === 'hello' || stage === 'offer'
    // Raise the arm as the train brakes. The two taps lead straight into
    // the film's wave, even when the player responds mid-gesture.
    const time =
      stage === 'arrival'
        ? s.arrival - 5.75
        : hello
          ? s.atWindow - 0.75
          : stage === 'answer'
            ? age - 2.63
            : stage === 'farewell'
              ? age - 0.61
              : 5
    const lift =
      ease((time + (hello || stage === 'arrival' ? 1.41 : 0.61)) / 0.59) *
      (1 - ease((time - 2.01) / 0.64))
    const f = clamp(time * 24, 0, 54)
    const i = Math.floor(f),
      j = Math.min(i + 1, 54)
    const weight = ease((time + 0.51) / 0.51) * (1 - ease((time - 2.02) / 0.3))
    sample(head, rest, rest, 0)
    sample(head, data.headMotion[i], data.headMotion[j], f - i, weight)
    const gesture = (at) => ease((age - at + 0.17) / 0.17) * (1 - ease((age - at) / 0.16))
    const knock = stage === 'hello' ? gesture(0.34) + gesture(0.71) : 0
    const nod = stage === 'coupled' ? sin(PI * clamp(age / 0.76)) : 0
    const lean = hello ? ease(s.atWindow / 0.31) * (1 - ease((s.atWindow - 1.62) / 0.82)) : 0
    o.position.z = -1.49 + 0.103 * lean
    head.rotation.y -= 0.16 * lean
    head.position.y -= 0.026 * nod
    // Share the original wrist arc with the elbow. Keep the cuff attached
    // and let the forearm fold across the coat between greetings.
    swing.fromArray(data.handMotion[i], 3).slerp(q.fromArray(data.handMotion[j], 3), f - i)
    const down = 1 - lift
    shoulder.rotation.set(
      -0.08 * knock,
      0.16 * knock + 0.12 * down - 0.17 * lift,
      0.3 * down + 0.035 * lift,
    )
    elbow.rotation.set(0.36 * knock + 0.38 * down, 0.14 * down, -1.88 * down + 0.115 * lift)
    elbow.quaternion.multiply(q.identity().slerp(swing, 0.35 * weight))
    wrist.rotation.set(0.11 * knock, -0.18 * down, -0.19 * down)
    wrist.quaternion.multiply(q.identity().slerp(swing, 0.65 * weight))
    head.rotation.z += 0.032 * sin(t * 2.36)
    head.rotation.x +=
      0.022 * sin(t * 1.8) +
      0.12 * nod +
      (stage === 'toys'
        ? 0.14 * ease(age / 0.46)
        : stage === 'coupled'
          ? 0.14 * (1 - ease(age / 0.52))
          : 0)
  }
}
function ticketOffice(parent) {
  const office = group(parent, -5.52, 0, -1.51),
    g = group(office)
  for (let i = 0; i < 18; i++) box(g, i % 2 ? wood : 0x8a4836, 0, 0.085 + i * 0.17, 0, 5, 0.167, 0.33)
  box(g, ink, 0, 3.06, 0.18, 5.42, 0.23, 1.53, 0.053)
  box(g, snow, 0, 3.21, 0.18, 5.47, 0.16, 1.56, 0.072)
  for (const d of [-1, 1]) {
    box(g, teal, d * 2.24, 1.5, 0.27, 0.19, 3, 0.24)
    lamp(office, d * 1.86, 1.94, 0.51, 0.94)
    for (let j = 0; j < 4; j++)
      box(
        g,
        amber,
        d * (0.29 + 0.57 * (j % 2)),
        1.11 + 0.54 * Math.floor(j / 2),
        0.196,
        0.53,
        0.51,
        0.057,
      )
  }
  box(g, teal, 0, 0.79, 0.32, 2.64, 0.14, 0.52, 0.025)
  sign(office, 0, 2.48, 0.265, 2.14, 0.54, 'LARCH')
  const shutter = group(office, 0, 2, 0.32)
  for (let i = 0; i < 12; i++) box(shutter, teal, 0, -0.096 * (i + 0.5), 0, 2.37, 0.096, 0.068)
  const plaque = group(office, 0, 1.41, 0.46)
  sign(plaque, 0, 0, 0, 1.02, 0.29, 'CLOSED')
  const pass = group(office, 0.52, 0.91, 0.56)
  box(pass, cream, 0, 0, 0, 0.48, 0.21, 0.031, 0.012)
  sign(pass, 0, 0, 0.02, 0.403, 0.16, 'PIP')
  merge(g, true)
  return (s) => {
    const u = s.stage === 'close' ? 0 : s.stage === 'shut' ? ease(s.age / 0.98) : 1
    shutter.scale.y = 0.02 + 0.98 * u
    plaque.visible = u > 0.74
    plaque.rotation.z = 0.19 * sin(12 * (u - 0.74)) * (1 - u) * 3
    pass.visible = u < 0.98
    pass.position.y = 0.95 + 0.28 * sin(PI * u) - u * 0.57
    pass.position.z = 0.56 + u * 1.13
    pass.rotation.z = -0.21 + u * 2.9
  }
}
function landscape(parent) {
  const deck = group(parent),
    g = group(deck)
  const boards = plank()
  for (let i = 0; i < 16; i++) box(g, boards[i % 4], 9, -0.076, -0.78 + i * 0.21, 40, 0.15, 0.208)
  box(g, wood, 9, -0.34, 0.81, 40, 0.48, 3.37)
  box(g, brass, 9, -0.09, 2.48, 40, 0.055, 0.038)
  for (let i = 0; i < 70; i++) {
    const x = -11 + 0.66 * i,
      h = 1.74 + 0.75 * sin(i * 2) + 0.6 * cos(i * 6)
    const tree = group(g, x, 0, -5.35 - 0.65 * cos(i))
    cyl(tree, wood, 0, 0.24, 0, 0.085, 0.63)
    for (let j = 0; j < 3; j++) {
      cyl(tree, 0x204853, 0, h * (0.34 + j * 0.245), 0, 0.025, h * 0.65, h * (0.31 - 0.05 * j), 9)
      cyl(tree, snow, 0, h * (0.394 + j * 0.245), 0, 0.006, h * 0.58, h * (0.286 - 0.05 * j), 9)
    }
    if (i % 3 === 1) oval(g, snow, x, -0.13, 2.28, 0.91, 0.215, 0.254)
    oval(g, snow, x, -0.06, -3.27, 0.89, 0.54 + 0.33 * sin(i), 0.63)
  }
  for (const x of [-8.15, -2.79, 5.96, 11.55, 16.41, 23.79, 29]) {
    cyl(g, iron, x, 1.19, -0.54, 0.05, 2.4)
    cyl(g, brass, x, 0.25, -0.54, 0.087, 0.51, 0.14)
    lamp(deck, x, 2.56, -0.54, 1.04)
    oval(g, snow, x, 2.83, -0.54, 0.238, 0.106, 0.238)
  }
  const arch = group(deck, stop + 4.4, 0, 1.01)
  box(arch, wood, 0, 0.22, 0, 1.41, 0.44, 0.76, 0.036)
  box(arch, snow, 0, 0.46, 0, 1.46, 0.071, 0.81, 0.03)
  for (const d of [-1, 1]) box(arch, iron, d * 0.52, 0.21, 0.388, 0.078, 0.42, 0.031)
  merge(g, true)
  const office = ticketOffice(deck)
  const village = valleyStop(deck)
  const bell = group(deck, 0.03, 1.95, 0.15)
  const shell = group(bell)
  rod(shell, brass, [0, 0, 0], [0, -0.23, 0], 0.047)
  cyl(shell, brass, 0, -0.28, 0, 0.098, 0.292, 0.222)
  cyl(shell, brass, 0, -0.427, 0, 0.252, 0.045, 0.27)
  oval(shell, ink, 0, -0.484, 0, 0.059)
  for (const d of [-1, 1]) rod(bell, iron, [0, 0.03, 0], [d * 0.095, 1.93, 0], 0.018)
  const board = group(bell, 0, 0.39, 0.103)
  sign(board, 0, 0, 0, 1.95, 0.42, '8:40   •   Last train')
  return (s) => {
    office(s)
    village(s)
    deck.position.x = -s.journey
    bell.position.y = 1.95 + 3.4 * ease(s.arrival / 1.23)
    shell.rotation.z = 0.8 * sin(13 * s.tap) * Math.exp(-2.68 * s.tap)
  }
}

// At the second platform the passing windows gradually reveal the valley.
function valleyStop(deck) {
  const village = group(deck)
  const g = group(village)
  const smoke = []
  const windowLight = lit(2.32, 1.12, 0.29)
  for (let i = 0; i < 10; i++) {
    const x = stop - 7 + i * 2.21,
      z = -8.3 - 1.3 * sin(3.76 * i)
    const h = 1.25 + 0.48 * cos(i * 4.13)
    const house = group(g, x, h, z)
    box(house, i % 2 ? 0x633641 : 0x314464, 0, -1.18, 0, 1.65, 2.27, 1.34)
    box(house, wood, 0.51, 0.26, 0, 0.19, 1.01, 0.24)
    box(house, snow, 0.51, 0.78, 0, 0.25, 0.088, 0.29)
    for (const d of [-1, 1]) {
      box(house, ink, d * 0.48, 0.16, 0, 1.225, 0.153, 1.74).rotation.z = -d * 0.58
      box(house, snow, d * 0.48, 0.277, 0, 1.25, 0.149, 1.8, 0.069).rotation.z = -d * 0.58
      for (const side of [-1, 1])
        box(house, windowLight, 0.4 * d + side * 0.075, -0.51, 0.682, 0.122, 0.334, 0.021)
    }
    if (i % 2)
      for (let j = 0; j < 5; j++)
        smoke.push([glow(village, x, h, z, 0.61, 0xf3eaff, 0.19), x + 0.51, h + 0.8, j / 5 + i])
  }
  for (const z of [-1.18, -2.39]) box(g, iron, stop + 3, -0.48, z, 29, 0.143, 0.09)
  box(g, snow, stop + 3, -0.67, -3.6, 29, 0.21, 6.3)
  for (let i = 0; i < 47; i++) box(g, wood, stop - 10 + i * 0.583, -0.566, -1.76, 0.165, 0.12, 2)
  // Only merge local coordinates, before the deck starts moving.
  merge(g, true)
  return (s) => {
    village.visible = s.journey > 5
    if (!village.visible) return
    for (const [p, x, y, offset] of smoke) {
      const u = (s.t * 0.28 + offset) % 1
      p.position.x = x + 0.82 * u * u + 0.06 * sin(s.t + offset)
      p.position.y = y + 1.49 * u
      p.scale.setScalar(0.3 + u * 1.16)
      p.material.opacity = 0.22 * sin(PI * u)
    }
  }
}

function carriage(parent) {
  const car = group(parent),
    g = group(car)
  const lacquer = paint(0x126061, 0.27, 0.42)
  const edge = paint(0xa74a2a, 0.19, 0.44)
  // The door and the large picture window open into the same compartment.
  box(g, wood, 0, 1.64, -2.71, 18, 3, 0.12)
  for (let i = 0; i < 12; i++) {
    box(g, i % 2 ? 0xb66a3e : 0x9a5434, 1, 0.68 + 0.192 * i, -2.6, 16, 0.186, 0.034)
  }
  box(g, ink, 0, 0.43, -1.72, 18, 0.25, 1.93)
  box(g, 0x211b22, 0, 0.04, -1.63, 18, 0.63, 1.11)
  box(g, iron, 0, 0.22, -1.13, 18, 0.136, 0.19)
  for (const x of [-7, -5.92, -2.34, -1.34, 1.26, 2.26, 6, 7]) {
    disc(g, ink, x, -0.091, -1.028, 0.41, 0.15)
    halo(g, iron, x, -0.091, -0.932, 0.355, 0.041)
    disc(g, brass, x, -0.091, -0.91, 0.106, 0.05)
  }
  box(g, ink, 0, 3.12, -1.72, 18, 0.282, 2.15, 0.078)
  box(g, snow, 0, 3.28, -1.72, 18, 0.118, 2.22, 0.051)
  for (const [left, right] of [
    [-9, -0.55],
    [0.55, 9],
  ]) {
    const x = (left + right) / 2,
      w = right - left
    box(g, lacquer, x, 0.665, -0.865, w, 0.758, 0.177)
    box(g, lacquer, x, 2.916, -0.865, w, 0.29, 0.177)
    for (const y of [0.378, 0.866, 1.031, 2.772, 2.958]) box(g, brass, x, y, -0.756, w, 0.034, 0.05)
    for (let i = 0; i < 23; i++) oval(g, brass, left + ((i + 0.5) * w) / 23, 0.453, -0.763, 0.017)
  }
  for (let x of [-8.56, -6.51, -4.46, -2.41, -0.565, 0.568, 4.19, 6.59, 8.9]) {
    box(g, lacquer, x, 1.88, -0.868, 0.18, 1.92, 0.185)
    box(g, brass, x, 1.91, -0.767, 0.038, 1.73, 0.042)
    if (x < -0.65 || x > 4) {
      const w = x < 0 ? 1.91 : 2.28
      box(g, lit(1.6, 0.62, 0.118), x + w / 2, 1.91, -1.34, w + 0.15, 1.79, 0.077)
      box(g, wood, x + w / 2, 2.49, -0.92, w, 0.08, 0.12)
      box(g, teal, x + w / 2, 1.94, -0.92, 0.08, 1.65, 0.12)
      oval(g, 0x69362d, x + w * 0.55, 1.62, -1.08, 0.226, 0.283, 0.12)
      oval(g, 0x613128, x + w * 0.55, 1.15, -1.08, 0.42, 0.316, 0.18)
    }
  }
  for (const d of [-1, 1]) {
    box(g, edge, d * 0.48, 1.79, -0.88, 0.094, 2.48, 0.19)
    rod(g, brass, [d * 0.53, 0.87, -0.61], [d * 0.53, 1.88, -0.61], 0.031)
    for (const y of [0.87, 1.88]) rod(g, brass, [d * 0.53, y, -0.61], [d * 0.53, y, -0.86], 0.036)
    for (let i = 0; i < 4; i++) {
      const drape = group(g, 2.38 + d * (1.62 - i * 0.08), 2.72, -1.03)
      oval(drape, i % 2 ? 0x90201b : 0xc23828, 0, -0.28, 0.014 * i, 0.093, 0.45, 0.064).rotation.z =
        d * 0.36
    }
    box(g, edge, 2.38 + 1.7 * d, 1.88, -0.971, 0.076, 1.86, 0.217)
  }
  box(g, edge, 2.38, 2.69, -0.922, 3.48, 0.127, 0.19, 0.027)
  box(g, wood, 2.38, 1.067, -0.94, 3.65, 0.087, 1.1, 0.03)
  box(g, brass, 2.38, 1.066, -0.383, 3.66, 0.04, 0.018)
  box(g, wood, 1.94, 1.157, -1.41, 0.77, 0.12, 0.54)
  box(g, red, 2.4, 1.22, -2.27, 3.71, 0.96, 0.34, 0.08)
  for (let i = 0; i < 13; i++) oval(g, brass, 0.85 + i * 0.254, 1.51, -2.083, 0.024)
  for (let i = 0; i < 21; i++) {
    const x = 0.83 + i * 0.155,
      y = 2.54 - 0.174 * sin((PI * i) / 20)
    oval(g, i % 3 ? gold : red, x, y, -2.1, 0.044)
    if (i) rod(g, ink, [x - 0.155, 2.54 - 0.174 * sin((PI * (i - 1)) / 20), -2.1], [x, y, -2.1], 0.011)
  }
  box(g, brass, 0, 0.53, -0.834, 1.016, 0.05, 0.51)
  box(g, iron, 0, 0.29, -0.716, 1.016, 0.088, 0.43)
  box(g, brass, 0, 0.348, -0.716, 1.016, 0.03, 0.43)
  // Rear buffers, a pair of tail lamps and a pool of light that follows
  // each window along the planks during the departure.
  box(g, ink, -9, 1.69, -1.75, 0.12, 2.83, 1.92)
  for (const y of [0.74, 2.66]) {
    disc(g, brass, -8.85, y, -0.69, 0.113, 0.085)
    disc(g, lit(4, 0.105, 0.028), -8.85, y, -0.626, 0.082, 0.068)
    glow(car, -8.85, y, -0.53, 0.9, 0xff3917, 0.78)
  }
  const reflections = []
  for (const x of [-7.6, -5.5, -3.45, -1.49, 2.35, 5.3, 7.72]) {
    const pool = glow(car, x, 0.031, -0.225, 1.55, 0xff9a3a, 0.32)
    pool.scale.set(2.87, 0.45, 1)
    reflections.push(pool)
  }
  const door = group(car)
  box(door, edge, 0, 1.808, -0.966, 0.933, 2.506, 0.109)
  box(door, brass, 0, 2.12, -0.879, 0.716, 1.28, 0.036, 0.015)
  box(door, amber, 0, 2.12, -0.846, 0.63, 1.194, 0.035)
  box(door, teal, 0, 1.017, -0.871, 0.709, 0.607, 0.052)
  oval(door, brass, 0.32, 1.43, -0.811, 0.054)
  const nameplate = group(car)
  sign(nameplate, 2.37, 0.679, -0.744, 2.03, 0.32, 'Larch Valley Railway')
  const child = theo(car)
  lamp(car, 1.98, 2.175, -2.22, 0.62)
  merge(g, true)
  return (s) => {
    car.position.x = -24 * (1 - clamp(s.arrival / 5)) ** 2
    for (const light of reflections)
      light.material.opacity = 0.21 + 0.063 * sin(3 * s.t + light.position.x)
    door.position.x = -(1 - s.door) * 1.036
    const caption =
      s.stage === 'aboard'
        ? ease((s.age - 2.64) / 0.68)
        : s.job === 2
          ? 1 - (s.stage === 'ride' ? ease(s.age / 0.83) : 0)
          : 0
    nameplate.position.z = -0.26 * caption
    child(s)
  }
}

function toys(parent) {
  const engine = locomotive(parent, red)
  const coach = group(parent)
  box(coach, teal, 0, 0.202, 0, 0.58, 0.278, 0.24, 0.028)
  box(coach, brass, 0, 0.36, 0, 0.62, 0.052, 0.27, 0.017)
  for (let i = -1; i <= 1; i++) box(coach, amber, i * 0.173, 0.222, 0.13, 0.117, 0.123, 0.031)
  for (let d of [-1, 1]) {
    disc(coach, iron, d * 0.173, 0.048, 0.12, 0.093, 0.062)
    disc(coach, brass, d * 0.173, 0.048, 0.16, 0.044, 0.031)
  }
  box(coach, brass, -0.319, 0.092, 0, 0.13, 0.047, 0.08)
  merge(coach, true)
  const sparks = Array.from({ length: 12 }, () => glow(parent, 0, 0, 0, 0.12, 0xffdb72, 0.9))
  return (s) => {
    const u = s.stage === 'aboard' ? ease((s.age - 0.84) / 1.02) : +(s.job >= 2)
    const joined = s.stage === 'coupled' ? ease(s.age / 1.42) : +(s.stage === 'ride' || s.job === 3)
    const scale = 0.63
    const right = 3.46 - 0.59 * joined
    engine.scale.set(-scale, scale, scale)
    coach.scale.setScalar(scale)
    coach.visible = s.arrival > 0
    coach.position.set(right - 24 * (1 - clamp(s.arrival / 5)) ** 2, 1.145, -0.603)
    engine.position.set(
      mix(
        s.job === 1 && (s.stage === 'board' || s.stage === 'aboard') ? 0.13 : s.p.x + 0.49,
        1.29 + (right - 0.41 - 1.29) * s.engine,
        u,
      ),
      mix(0.052, 1.145, u) + 0.438 * sin(PI * u),
      mix(0.603, -0.603, u),
    )
    engine.rotation.z = 0.16 * sin(2 * PI * u)
    for (const [i, spark] of sparks.entries()) {
      const a = i * 2.4
      const u = s.stage === 'coupled' ? (s.age - 0.018 * i) / 0.87 : 0
      spark.visible = u > 0 && u < 1
      if (!spark.visible) continue
      spark.position.set(
        right - 0.205 + sin(a) * u * 0.42,
        1.22 + (0.45 + 0.32 * cos(a)) * u - 0.34 * u * u,
        -0.45 + 0.18 * u * sin(a * 3),
      )
      spark.scale.setScalar((0.06 + (i % 3) * 0.036) * sin(PI * u))
    }
    return engine.position
  }
}

export function lastStop(scene, actors, robot, friend, shadow, target, eye, station) {
  const stageSet = group(scene)
  stageSet.visible = false
  const setting = landscape(stageSet)
  const train = group(stageSet)
  const coach = carriage(train)
  const join = toys(train)
  const weather = snowflakes(stageSet)
  const bird = robin(train),
    light = glow(train, 0, 0, 0, 0.47, 0xffad33, 0.57)
  const fill = add(stageSet, new T.PointLight(0xffb672, 3.54, 5.87, 1.6), 0, 2.33, 1.33)
  add(train, new T.PointLight(0xff9b3e, 2.47, 3.7, 1.4), 2.3, 2.3, -1.82)
  const other = pip(stageSet),
    m = motionState(-2.24)
  for (const [name, bone] of Object.entries(other.bones)) {
    bone.joint.traverse((o) => {
      if (!o.isMesh || !o.material.color) return
      const color = o.material.color.getHex()
      if (name === 'Scarf' || color === 0xffad12 || color === 0xe78b08) {
        o.material = o.material.clone()
        o.material.color.setHex(name === 'Scarf' ? 0xffb026 : 0x45b6bd)
      }
    })
  }
  const foot = shade(stageSet, 0, 1.02, 0.85)
  stageSet.position.x = 34
  const a = friend.root
  function draw(s, delta, camera, present, snap) {
    stageSet.visible = true
    friend.hat.visible = true
    const { stage, age, t, p, journey } = s
    const finished = stage === 'end' || (stage === 'rewind' && age < 0.23)
    const farewell = stage === 'farewell' ? age : finished ? farewellDuration : 0
    const distance = departureDistance(farewell)
    const sway = stage === 'ride' ? sin(PI * clamp(age / 7)) : sin((PI * farewell) / farewellDuration)
    train.position.set(distance, 0.011 * sway * sin(9 * t), 0)
    actors.position.copy(stageSet.position).add(train.position)
    const aboard = stage === 'aboard'
    const inside = s.job >= 2
    const reunion = inside ? 1 : aboard ? ease((age - 0.38) / 1.93) : 0
    const travel = stage === 'ride' ? ease(age / 2.55) : +(s.job === 3)
    const answerTime = stage === 'answer' ? age : farewell > 0 ? 7.55 + farewell : 0
    const close = ease(answerTime / 2.56) * (1 - ease((answerTime - 4.5) / 1.68))
    setting(s)
    coach(s)
    const toy = join(s)
    shadow.visible = !inside
    shadow.position.set(p.x, 0.015, p.z)
    shadow.material.opacity = 0.69 / (1 + 3 * p.y)
    robot.animate(p, t, s.m, s.wave, 0, false)
    if (answerTime) answer(robot, answerTime)
    if (stage === 'window' || stage === 'noticed') {
      const tap = Math.max(0, 1 - Math.abs(s.tap - 0.135) / 0.135)
      const raised =
        ease((stage === 'window' ? age : 1) / 0.36) *
        (stage === 'noticed' ? 1 - ease((age - 0.2) / 0.6) : 1)
      robot.body.position.z += raised * (0.085 + 0.052 * tap)
      robot.bones['Casing origin'].joint.rotateX(-0.13 * tap)
      for (const joint of ['Shoulder.L', 'Elbow.L', 'Mitten.L']) {
        const bone = robot.bones[joint]
        sample(bone.joint, bone.frames[53], bone.frames[56], tap, raised)
      }
    }
    const walk = aboard ? ease((age - 0.6) / 2.2) : +inside
    const threshold = aboard ? ease((age - 0.53) / 0.64) - ease((age - 1.79) / 0.8) : 0
    a.position.set(
      s.ax,
      aboard ? 0.56 * ease((age - 0.91) / 0.63) + 0.08 * ease((age - 1.7) / 0.5) : 0.64 * walk,
      s.az,
    )
    a.rotation.y = mix(mix(1.02 + 0.4 * s.crouch, -0.09, walk), PI, threshold)
    const nod = stage === 'board' && s.assisted ? sin(PI * clamp((age - 0.29) / 0.53)) : 0
    const glance = stage === 'answer' ? ease(age / 0.76) * (1 - ease((age - 2.68) / 1.03)) : 0
    friend.animate(
      t,
      delta,
      s.pace,
      s.greeting,
      s.crouch,
      0.25 - 0.19 * walk - 0.31 * s.crouch + 0.086 * nod + 0.14 * glance,
      0.41 * glance + 0.23 * nod,
      false,
    )
    const lead = clamp((p.x + 5.36) / 4)
    // Robin picks up the engine after Pip lands and delivers it to the sill.
    const catchToy = aboard ? ease(age / 0.83) : +inside
    const fly = aboard ? ease((age - 1.86) / 1.39) : +inside
    const watch = ease((s.arrival - 1.57) / 1.43) * (1 - ease((s.arrival - 3.81) / 1.04))
    const bx = s.job === 1 ? 1.36 : p.x + 1.08 + 0.64 * lead - 1.91 * watch
    bird.o.position.set(bx, 1.47 + 0.228 * lead + 0.063 * sin(t * 3), 0.24)
    bird.o.position.y += 0.66 * watch
    bird.o.position.lerp(vec(toy.x, toy.y + 0.43, toy.z), catchToy)
    bird.o.position.lerp(vec(3.72, 1.69 + 0.063 * sin(t * 3), -1.33), fly)
    bird.o.position.y += 0.61 * sin(PI * fly)
    bird.o.position.z += 0.53 * sin(PI * fly)
    const flutter = sin(PI * ease(farewell / 2.88))
    bird.o.position.y += 0.34 * flutter
    bird.o.position.x -= 0.23 * flutter
    bird.o.rotation.y = -0.68 + 0.18 * sin(t * 2.57) + 1.74 * sin(PI * fly)
    bird.o.scale.setScalar(0.81 - 0.21 * catchToy)
    bird.animate(t, 1, light)
    const waiting = stage === 'noticed' || answerTime > 0 || stage === 'rewind'
    const turn = stage === 'noticed' ? ease((age - 0.12) / 0.74) : +waiting
    const reply = ease((answerTime - 5.45) / 0.62)
    // Follow the moving window, then watch the red tail lights vanish.
    const follow = ease(farewell / 1.43)
    m.yaw = mix(-0.67 - 1.51 * turn + 1.12 * reply, -PI - Math.atan2(distance - 2.46, 2.28), follow)
    // After the train passes, a small look up and a smile in the moonlight.
    const memory = ease((farewell - 5.21) / 1.72)
    m.yaw -= 0.96 * memory
    m.look = 0.14 - 0.45 * turn + 0.22 * ease(farewell / 4.1) - 0.2 * memory
    const hop = stage === 'answer' ? 0.24 * sin(PI * clamp((age - 6.05) / 0.64)) : 0
    m.air = clamp(hop * 6)
    const x = stop + 4.4 - journey
    foot.position.set(x, 0.505, 1.02)
    other.animate(
      { x, y: 0.5 + hop, z: 1.02, vy: 0 },
      t,
      m,
      stage === 'answer'
        ? answerTime - 5.84
        : farewell > 0
          ? farewell < 4.94
            ? (farewell + 0.19) % 1.88
            : 5
          : stage === 'ride'
            ? t % 3.16
            : 5,
      0,
      false,
    )
    other.body.scale.setScalar(1.22)
    if (memory) {
      other.eyes.morphTargetInfluences[0] *= 1 - memory
      other.eyes.morphTargetInfluences[2] = memory
      other.bones['Casing origin'].joint.rotateZ(0.12 * memory)
    }
    let cx = p.x + 0.12,
      cy = 1.05,
      d = 5.94,
      h = 0.39,
      side = 0.12
    if (stage === 'arrival' || stage === 'hello' || stage === 'offer' || stage === 'board' || aboard) {
      const arrival = ease((s.arrival - 2.91) / 1.89)
      const offer = stage === 'offer' ? ease((age - 0.72) / 1.16) : +(stage === 'board' || aboard)
      cx = mix(-0.29, 1.04, arrival) - 1.72 * offer
      cy = 1.11 - 0.43 * offer
      d = 6.49 + 1.21 * arrival - 3.85 * offer
      h = 0.37 - 0.05 * offer
      if (stage === 'board' || aboard) {
        const rise = aboard ? 1 : ease((age - (s.assisted ? 0.65 : 0)) / 0.47)
        cy += 0.395 * rise
        d += 0.64 * rise
      }
    }
    const reaction =
      stage === 'window'
        ? ease(age / 1.36)
        : stage === 'rewind' && !finished
          ? 1
          : stage === 'noticed'
            ? 1
            : stage === 'answer'
              ? 1 - ease(age / 1.22)
              : 0
    cx = mix(cx, 2.36 + 0.48 * travel - 0.53 * close + 1.05 * reaction, reunion)
    cy = mix(cy, 1.66 - 0.44 * travel + 0.46 * close - 0.15 * reaction, reunion)
    d = mix(d, 3.89 + 1.68 * travel - 2.04 * close - 1.62 * reaction, reunion)
    h = mix(h, 0.22 + 0.46 * travel - 0.39 * close, reunion)
    side = mix(side, 0.04 + 0.41 * travel + 1.39 * reaction, reunion)
    const f = snap ? 1 : 1 - Math.exp(-delta * 5.4)
    let z = -0.91 * reunion + 0.94 * travel - 0.94 * close + 0.58 * reaction
    // Pick up the red mitten as the carriage brakes. Let Theo's wave
    // finish across the cut back to Arthur offering both hands.
    const mitten = ease((s.arrival - 4.09) / 1.05) * (1 - ease((s.atWindow - 1.02) / 1.02))
    if (mitten > 0) {
      cx = mix(cx, 2.94, mitten)
      cy = mix(cy, 1.66, mitten)
      d = mix(d, 2.14, mitten)
      z = mix(z, -1.22, mitten)
      side = mix(side, -0.23 + 0.34 * ease(s.atWindow / 2), mitten)
      h = mix(h, -0.1, mitten)
    }
    const coupling =
      stage === 'toys'
        ? ease((s.engine - 0.28) / 0.72)
        : stage === 'coupled'
          ? 1 - ease((age - 0.16) / 1.42)
          : 0
    cx = mix(cx, toy.x + 0.19, coupling)
    cy = mix(cy, 1.48, coupling)
    z = mix(z, -0.63, coupling)
    side = mix(side, -0.34, coupling)
    d = mix(d, 1.86, coupling)
    h = mix(h, 0.34, coupling)
    // Follow the window briefly, then crane back and leave the platform
    // in view as the last carriage clears the frame.
    const wide = ease((farewell - 0.45) / 5.99)
    cx += 1.01 * ease(farewell / 2.6) - 1.11 * wide
    cy += 0.98 * wide
    h += 0.86 * sin(PI * wide) - 0.61 * wide
    side += 1.28 * sin(PI * wide) - 0.28 * wide
    d += 3.16 * wide
    target.lerp(vec(cx + 34, cy, z), f)
    eye.lerp(vec(cx + 34 + side, cy + h, z + d * Math.max(1, 1.62 / camera.aspect)), f)
    camera.position.copy(eye)
    camera.lookAt(target)
    fill.position.x = cx
    fill.intensity = 3.32 - 1.4 * reunion + 1.46 * mitten + 0.88 * coupling
    station.timeOfDay(target.x, 1, 0, 1, 0.52 + 0.48 * wide, t, 0)
    weather(s, stageSet.worldToLocal(eye.clone()))
    present(scene, eye.distanceTo(target), 0.56 + 0.86 * mitten + 1.1 * coupling + 0.22 * close)
  }
  return {
    draw,
    hide: () => {
      stageSet.visible = false
    },
  }
}
