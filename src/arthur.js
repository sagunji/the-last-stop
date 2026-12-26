import { handRig, greetingWeight } from './hands.js'
import * as T from 'three'
import { group, vec, sin, cos } from './art.js'
import { clamp } from './physics.js'
import data from '../assets/arthur.json'
import bytes from '../assets/arthur.bin'

import { geometry, skeleton } from './rig.js'
const uniform = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.63 })
const crown = geometry(bytes, data.hat, false)
export function cap(parent) {
  const hat = new T.Mesh(crown, uniform)
  hat.castShadow = hat.receiveShadow = true
  parent.add(hat)
  return hat
}

// Both performances share one frame clock. Interpolate even on fast displays.
const keys = new Int16Array(bytes.buffer, data.offset)
const stride = 7 * (data.bones.length + data.pip.length) + 5
const point = vec(),
  q = new T.Quaternion(),
  next = new T.Quaternion()
function sample(seconds, offset) {
  const frame = clamp(seconds * data.fps, 0, data.frames - 1)
  const i = Math.floor(frame),
    u = frame - i
  let a = i * stride + offset,
    b = Math.min(i + 1, data.frames - 1) * stride + offset
  const value = () => (keys[a++] * (1 - u) + keys[b++] * u) / 16384
  function joint(node, weight) {
    if (!node || !weight) {
      a += 7
      b += 7
      return
    }
    point.set(value(), value(), value())
    node.position.lerp(point, weight)
    q.fromArray(keys, a).normalize().slerp(next.fromArray(keys, b).normalize(), u)
    node.quaternion.slerp(q, weight)
    a += 4
    b += 4
  }
  return { joint, value }
}
export function arthur(scene) {
  const root = group(scene)
  const model = new T.SkinnedMesh(geometry(bytes, data.body, true), uniform)
  root.add(model)
  model.castShadow = model.receiveShadow = true
  model.frustumCulled = false
  const { bones, rest, joints } = skeleton(model, data.bones)
  // Origin at the head pivot so the same hat can take flight at the mill.
  const hat = cap(bones.Cap)
  hat.position.subVectors(rest.Head, rest.Cap)
  const shoulder = group(bones['Arm.R'], -0.058, 0.073, 0)
  const hands = [handRig(bones, -1), handRig(bones, 1)]
  let gait = 0,
    wavingSide = -1
  function animate(t, dt, pace, greeting, boost, look, turn, both, catching = false) {
    for (const { bone, position } of joints) {
      bone.position.copy(position)
      bone.quaternion.identity()
    }
    gait += pace * dt * 9
    const crouch = clamp(boost)
    const wave = greetingWeight(greeting)
    // Keep the same hand raised if he turns partway through a greeting.
    if (!wave || greeting <= dt) wavingSide = sin(root.rotation.y) < 0 ? 1 : -1
    const bend = 0.94 * crouch
    bones.Hips.position.y +=
      0.007 * sin(t * 2.7) +
      pace * 0.017 * Math.abs(cos(gait)) -
      0.548 * (1 - cos(bend)) -
      0.104 * sin(bend)
    bones.Chest.rotation.x = 0.04 + crouch * 0.42 + wave * 0.017 * sin(greeting * 10)
    bones.Head.rotation.set(
      look - 0.42 * crouch + 0.018 * sin(t * 2.2),
      turn,
      0.04 * sin(2 * t) + 0.08 * wave,
    )
    for (const d of [-1, 1]) {
      const k = d === -1 ? '.R' : '.L'
      const step = d * sin(gait) * pace,
        time = greeting - (both && d === 1 ? 0.067 : 0),
        w = d === wavingSide || both ? greetingWeight(time) : 0
      bones['Eye' + k].scale.y = 1 - 0.94 * Math.pow(Math.max(0, cos(t * 1.6)), 140)
      bones['Brow' + k].position.y += 0.008 * w
      bones['Whisker' + k].rotation.z = d * (0.06 * w + 0.014 * sin(t * 2.7))
      bones['Thigh' + k].rotation.x = -step * 0.39 - bend
      const knee = 0.26 * Math.max(0, d * cos(gait)) * pace
      bones['Shin' + k].rotation.x = 2 * bend + knee
      bones['Boot' + k].rotation.x = -bend - 0.52 * knee
      hands[d === 1 ? 1 : 0](step, time, w, crouch, catching, dt)
    }
  }
  function tuck(robot, shot) {
    const { time, weight, rise } = shot
    const clip = sample(time, 0)
    // Reverse only the weight transfer when standing up, keeping his hands
    // clear of Pip and letting them settle from the last authored pose.
    const stand = rise > 0 ? sample((1 - rise) * 1.96, 0) : null
    for (const { name, bone } of joints) {
      clip.joint(bone, weight)
      if (stand) {
        const lower = /^(Hips|Thigh|Shin|Boot)/.test(name)
        stand.joint(bone, lower ? shot.planted : 0)
      }
    }
    // Shift from the trailing boot to the leading boot as he steps in.
    // Running the step in reverse keeps the backward stride in sync too.
    if (shot.near > 0 && shot.near < 1) {
      for (const side of ['.R', '.L']) {
        const d = side === '.R' ? -1 : 1
        const lift = Math.max(0, d * sin(shot.near * 2 * Math.PI))
        const angle = d * 0.37 * sin(Math.PI * shot.near)
        const influence = clamp(shot.pace * 3)
        const stride = (name, pitch) => {
          const leg = bones[name + side].rotation
          leg.x += (pitch - leg.x) * influence
        }
        stride('Thigh', angle - 0.18 * lift)
        stride('Shin', 0.38 * lift)
        stride('Boot', -angle - 0.2 * lift)
      }
    }
    const pip = sample(time, data.bones.length * 7)
    for (const key of data.pip) pip.joint(robot.bones[key]?.joint, weight)
    const open = pip.value()
    for (const d of ['.R', '.L']) {
      const eye = bones['Eye' + d]
      eye.scale.y += (open - eye.scale.y) * weight
    }
    robot.tuck(weight, pip.value(), pip.value(), pip.value(), pip.value())
  }
  return { root, hat, shoulder, animate, tuck }
}
