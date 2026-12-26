import { finish, lit } from './surface.js'
import { stride } from './motion.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import data from '../assets/scene.json'
import bytes from '../assets/art.bin'
import { clamp } from './physics.js'
export const { sin, cos, PI } = Math
export const vec = (...a) => new T.Vector3(...a)
export function add(parent, o, x = 0, y = 0, z = 0) {
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
export const group = (p, ...a) => add(p, new T.Group(), ...a)
const materials = new Map()
export function paint(color, metalness = 0, roughness = 0.75, emissive = 0) {
  if (color.isMaterial) return color
  const k = [color, metalness, roughness, emissive].join('/')
  if (!materials.has(k))
    materials.set(k, new T.MeshStandardMaterial({ color, metalness, roughness, emissive }))
  return materials.get(k)
}
export function mesh(p, g, m, ...v) {
  let o = add(p, new T.Mesh(g, paint(m)), ...v)
  o.castShadow = o.receiveShadow = true
  return o
}
const cube = new T.BoxGeometry(),
  orb = new T.SphereGeometry(1, 24, 16)
export function box(p, m, x, y, z, w, h, d, r = 0) {
  const o = mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube, m, x, y, z)
  if (!r) o.scale.set(w, h, d)
  return o
}
export function oval(p, m, x, y, z, w, h = w, d = w) {
  const o = mesh(p, orb, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export const cyl = (p, m, x, y, z, r, h, b = r, n = 20) =>
  mesh(p, new T.CylinderGeometry(r, b, h, n), m, x, y, z)
export const brass = paint(0xe6a452, 0.55, 0.31),
  iron = paint(0x294049, 0.27, 0.47)
const palette = {
  '01': finish(paint(0xffad12, 0.21, 0.345), 'enamel'),
  '02': 0xe78b08,
  '03': brass,
  '04': iron,
  '05': paint(0xd8d5be, 0.6, 0.24),
  '06': 0x252534,
  '07': 0x241b1c,
  '08': finish(paint(0x864528, 0.09, 0.41), 'leather'),
  '09': paint(0x0f090d, 0.21, 0.42),
  10: lit(3.46, 1.63, 0.617),
  red: finish(paint(0xde170c, 0, 0.91), 'wool'),
  'Old-growth cedar': 0x914d30,
  'Deep sea • lacquer': finish(paint(0x164356, 0.24, 0.49), 'steel'),
  'Smoke stained eaves': 0x422933,
  'Blue iron': iron,
  'Antique brass': brass,
  Gaslight: lit(4.6, 2, 0.65),
  'Worn steel': 0x848584,
  'Tungsten 1': lit(2.2, 0.88, 0.31),
  'Tungsten 3': lit(2.8, 1.14, 0.48),
  'Tungsten 2': lit(2.2, 0.82, 0.25),
  Pinstripe: brass,
  Copper: 0xb47545,
  Carmine: 0x942619,
  Moquette: 0x6b3429,
  'Frosted transom': 0xf9ab59,
  'Ivory leaves': 0xe6ce9c,
  'Copper silhouette': 0x93573d,
  Plaits: 0x352236,
  'Ink wool': 0x252232,
  Felt: 0x4e2d39,
}
const parts = {}
for (const [name, key, n, count, offset] of data.groups) {
  let geo = new T.BufferGeometry(),
    pos = new Float32Array(3 * n),
    norm = new Int8Array(3 * n)
  const floats = new Float32Array(bytes.buffer, offset, n * 4),
    signed = new Int8Array(bytes.buffer, offset, n * 16)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 3; j++) {
      pos[i * 3 + j] = floats[4 * i + j]
      norm[i * 3 + j] = signed[16 * i + 12 + j]
    }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.BufferAttribute(norm, 3, true))
  geo.setIndex(new T.BufferAttribute(new Uint32Array(bytes.buffer, offset + n * 16, count), 1))
  if (data.morphs[name]) {
    geo.morphAttributes.position = data.morphs[name].map(
      (start) => new T.BufferAttribute(new Float32Array(bytes.buffer, start, n * 3), 3),
    )
  }
  const m = palette[key] ?? (key.startsWith('Compartment') ? lit(1.62, 0.592, 0.217) : 0x312c35)
  mesh((parts[name] ??= new T.Group()), geo, m)
}
export const prop = (p, name, ...v) => add(p, parts[name].clone(), ...v)
const rot = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z))
export function pip(scene) {
  const body = group(scene),
    bones = {}
  for (const [key, frames] of Object.entries(data.motion)) {
    if (!parts[key]) continue
    const pivot = vec().fromArray(frames[0]),
      joint = group(body)
    prop(joint, key, ...pivot.clone().negate().toArray())
    bones[key] = { key, pivot, joint, frames }
  }
  const head = bones['Casing origin'],
    neck = bones.Scarf,
    ant = bones.Antenna
  // Give the rolled wool a little clearance around the shoulder pivots.
  const clearance = vec(1.075, 1.08, 1.115)
  const eyes = prop(head.joint, 'eyes', ...head.pivot.clone().negate().toArray()).children[0]
  const scarf = group(neck.joint, -0.106, 0, -0.02)
  const tail = prop(scarf, 'tail', ...neck.pivot.clone().negate().sub(scarf.position).toArray())
    .children[0]
  const antennaBase = ant.pivot.clone().sub(head.pivot)
  const neckBase = vec().fromArray(data.motion['Head • tilt'][0])
  const down = vec(0, -1, 0),
    temp = vec(),
    qa = new T.Quaternion(),
    qb = new T.Quaternion()
  const fade = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const idleBlink = (t) => {
    const r = t % 11.7
    return Math.max(...[2.77, 5.32, 5.61, 9.89].map((n) => Math.max(0, 1 - Math.abs(n - r) / 0.09)))
  }
  function animate(p, t, m, wave, arrived, passing) {
    body.position.set(p.x, p.y + 0.001, p.z)
    body.rotation.y = m.yaw
    body.scale.setScalar(1)
    neck.joint.scale.copy(clearance)
    scarf.scale.setScalar(1)
    scarf.position.set(-0.106, 0, -0.02)
    const { pace, air, compress, travel, turn } = m
    const theta = travel * PI * 2
    const bob = 0.004 * sin(2.85 * t) + compress - pace * 0.013 * cos(2 * theta - 1.75) + pace * 0.009
    const shift = 0.014 * pace * cos(theta - 0.95)
    const pitch = 0.115 * pace + 0.035 * air
    const tilt = clamp(-turn * 0.009, -0.09, 0.09) + 0.035 * pace * cos(theta)
    const torso = rot(pitch, -0.1 * pace * sin(theta), tilt)
    const offset = vec(shift, bob, 0)
    const anchor = bones.Torso.pivot
    const local = (v) => v.sub(anchor).applyQuaternion(torso).add(anchor).add(offset)
    for (const k of ['Torso', 'Scarf']) {
      const { joint, pivot } = bones[k]
      local(joint.position.copy(pivot))
      joint.quaternion.copy(torso)
    }
    const glance = 0.095 * sin(t * 1.43) + 0.052 * sin(t * 2.29)
    const pitchHead = m.look + 0.025 * sin(2.8 * t) - 0.024 * p.vy + 0.67 * compress
    head.joint.rotation.set(
      pitchHead + 0.062 * pace,
      glance * (1 - pace) + turn * 0.025,
      tilt + 0.052 * sin(t * 1.85),
    )
    head.joint.position
      .copy(head.pivot)
      .sub(neckBase)
      .applyQuaternion(head.joint.quaternion)
      .add(local(temp.copy(neckBase)))
    for (const side of ['L', 'R']) {
      const dir = side === 'L' ? 1 : -1
      const hip = bones['Hip.' + side],
        boot = bones['Boot.' + side]
      const step = stride(travel + (dir < 0 ? 0.5 : 0))
      const leg = hip.joint,
        foot = boot.joint
      foot.position.copy(boot.pivot)
      foot.position.z += step.z * pace + dir * 0.067 * air
      foot.position.y +=
        (0.046 * step.lift + 0.008 * Math.abs(step.roll)) * pace + (0.032 + dir * 0.013) * air
      foot.rotation.x = step.roll * pace - air * dir * 0.46
      // Keep the bellows connected instead of translating the hip with the boot.
      local(leg.position.copy(hip.pivot))
      temp.copy(foot.position).sub(leg.position)
      leg.scale.y = clamp(temp.length() / (hip.pivot.y - boot.pivot.y), 0.38, 1.95)
      leg.quaternion.setFromUnitVectors(down, temp.normalize())
      const shoulder = bones['Shoulder.' + side],
        elbow = bones['Elbow.' + side],
        hand = bones['Mitten.' + side]
      const swing = dir * cos(theta + 0.49) * pace
      local(shoulder.joint.position.copy(shoulder.pivot))
      shoulder.joint.quaternion
        .copy(torso)
        .multiply(rot(swing * 0.76, 0, dir * (0.86 * air + 0.058 * sin(t * 3))))
      elbow.joint.position
        .copy(elbow.pivot)
        .sub(shoulder.pivot)
        .applyQuaternion(shoulder.joint.quaternion)
        .add(shoulder.joint.position)
      elbow.joint.quaternion
        .copy(shoulder.joint.quaternion)
        .multiply(rot(-0.39 * pace - 0.19 * air, 0, dir * 0.31 * air))
      hand.joint.position
        .copy(hand.pivot)
        .sub(elbow.pivot)
        .applyQuaternion(elbow.joint.quaternion)
        .add(elbow.joint.position)
      hand.joint.quaternion.copy(elbow.joint.quaternion).multiply(rot(-0.16 * swing, 0, 0))
    }
    // Follow the animator's anticipation and recovery. Blend out the lower body
    // during locomotion, so a wave can continue while Pip runs.
    const u = clamp(wave / 1.42)
    const frame =
      passing && wave > 0.8
        ? 56 + 11 * sin(((wave - 0.8) * 4 * PI) / 4.75)
        : 24 + clamp(wave / 1.16) * 46
    const i = Math.floor(frame),
      a = frame - i
    const weight = passing
      ? fade(wave * 4) * fade((6.31 - wave) * 2.65)
      : fade(u * 7) * fade((1 - u) * 5)
    if (weight > 0) {
      for (const { key, frames, joint } of Object.values(bones)) {
        if (/Boot|Hip/.test(key)) continue
        const partWeight = weight * (key.endsWith('.L') ? 1 : 1 - 0.69 * Math.max(air, pace))
        temp
          .fromArray(frames[i])
          .lerp(wavePos.fromArray(frames[i + 1]), a)
          .add(offset)
        joint.position.lerp(temp, partWeight)
        qa.fromArray(frames[i], 3).slerp(qb.fromArray(frames[i + 1], 3), a)
        joint.quaternion.slerp(qa, partWeight)
      }
    }
    if (passing) {
      // The film rig looks off axis. Follow the moving coaches with the visor.
      head.joint.rotateY(0.16 + 0.09 * sin(2.36 * wave))
      head.joint.rotateX(-0.085)
    }
    ant.joint.position.copy(antennaBase).applyQuaternion(head.joint.quaternion).add(head.joint.position)
    ant.joint.quaternion.copy(head.joint.quaternion)
    ant.joint.rotateX(m.sway)
    ant.joint.rotateZ(0.08 * sin(t * 3.7) + 0.085 * pace * sin(theta) - turn * 0.019)
    scarf.rotation.x = 0.07 * sin(t * 4.7) + 0.28 * clamp(m.tail) + 0.18 * m.sway
    scarf.rotation.z = 0.05 * sin(t * 3.4) - 0.08
    scarf.rotation.y = 0.075 * sin(t * 4) + 0.025 * turn
    tail.morphTargetInfluences[0] = clamp(
      m.tail + 0.085 * sin(t * 4.82) + 0.06 * sin(t * 8.02) + weight * 0.39,
    )
    const smile = passing
      ? fade((wave - 3.53) / 0.23) * fade((5.58 - wave) / 0.31)
      : fade((wave - 0.39) / 0.17) * fade((1.26 - wave) / 0.22)
    const blink = idleBlink(t) * (1 - smile)
    eyes.morphTargetInfluences[0] = blink
    eyes.morphTargetInfluences[1] =
      (1 - blink) * (1 - smile) * clamp(0.51 * air + 0.27 * weight + 0.32 * arrived)
    eyes.morphTargetInfluences[2] = smile
  }
  const wavePos = vec()
  function tuck(weight, blink, wonder, smile, still) {
    // Restore the film proportions for the fingertip and scarf contacts.
    body.scale.setScalar(1 + 0.16 * weight)
    body.rotation.y += (-PI / 4 - body.rotation.y) * weight
    body.position.y += 0.001 * weight
    // Leave room for the shoulders under the collar while keeping the
    // free end in the exact space used to key Arthur's pinch.
    neck.joint.scale.lerp(temp.set(1.135, 1.1, 1.155), weight)
    const inverse = temp.setScalar(1).divide(neck.joint.scale)
    scarf.scale.lerp(inverse, weight)
    scarf.position.multiply(scarf.scale)
    scarf.quaternion.slerp(qa.identity(), weight)
    const mix = (values, i, target) => {
      values[i] += (target - values[i]) * weight
    }
    mix(tail.morphTargetInfluences, 0, still)
    mix(eyes.morphTargetInfluences, 0, blink)
    mix(eyes.morphTargetInfluences, 1, wonder)
    mix(eyes.morphTargetInfluences, 2, smile)
  }
  return { body, animate, bones, tuck, eyes }
}
