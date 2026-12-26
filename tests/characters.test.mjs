import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Bone, Vector3 } from 'three'
import { handRig, greetingWeight } from '../src/hands.js'

const asset = (name) => readFileSync(new URL('../assets/' + name, import.meta.url))
function arm(d) {
  const bones = {},
    rest = {}
  for (const [name, parent, x, y, z] of JSON.parse(asset('arthur.json')).bones) {
    const bone = (bones[name] = new Bone())
    rest[name] = new Vector3(x, y, z)
    bone.position.copy(rest[name])
    if (parent) {
      bone.position.sub(rest[parent])
      bones[parent].add(bone)
    }
  }
  const pose = handRig(bones, d)
  const side = d === 1 ? '.L' : '.R'
  return { bones, pose, side, palm: bones['Palm' + side] }
}
test('Arthur turns his open palm forward and a repeated wave cannot snap his wrist', () => {
  for (const rate of [24, 60, 120])
    for (const d of [-1, 1]) {
      const { bones, pose, side, palm } = arm(d)
      const joints = ['Arm', 'Forearm', 'Palm'].map((name) => bones[name + side])
      const prev = joints.map((j) => j.quaternion.clone())
      for (let i = 0; i < rate * 3; i++) {
        const t = i / rate - (i >= rate ? 1 : 0)
        pose(0, t, greetingWeight(t), 0, false, 1 / rate)
        for (const [j, bone] of joints.entries()) {
          if (i) assert.ok(prev[j].angleTo(bone.quaternion) <= 6.1 / rate + 0.00001)
          prev[j].copy(bone.quaternion)
        }
        if (i === rate - 1) {
          const q = palm.getWorldQuaternion(palm.quaternion.clone())
          assert.ok(new Vector3(-d, 0, 0).applyQuaternion(q).z > 0.84)
          assert.ok(new Vector3(0, -1, 0).applyQuaternion(q).y > 0.84)
        }
      }
    }
})
test('Both cupped palms support the boots at the platform and mill', () => {
  for (const d of [-1, 1])
    for (const catching of [false, true]) {
      const { bones, pose, palm } = arm(d)
      bones.Chest.rotation.x = 0.46
      bones.Hips.position.y = 0.645 - 0.548 * (1 - Math.cos(0.94)) - 0.104 * Math.sin(0.94)
      pose(0, 5, 0, 1, catching, 1 / 60)
      const contact = palm.localToWorld(new Vector3(-d * 0.044, -0.078, 0))
      assert.ok(Math.abs(contact.y - (catching ? 0.43 : 0.39)) < 0.02)
      assert.ok(Math.abs(contact.z - (catching ? 0.75 : 0.66)) < 0.035)
      assert.ok(Math.abs(contact.x - d * 0.074) < 0.015)
    }
})
test('Robin has a folded pose, a complete flight cycle and both feather fans', () => {
  const data = JSON.parse(asset('robin.json')),
    bytes = asset('robin.bin')
  assert.equal(data.offset + 8 * (data.cycle + 1) * data.bones.length, bytes.length)
  for (const part of ['Fan.R', 'Wing.L', 'Fan.L', 'Wing.R', 'Foot.L', 'Foot.R', 'Head', 'Tail']) {
    const i = data.bones.findIndex(([name]) => name === part)
    assert.ok(i >= 0)
    const rotations = []
    for (let j = 0; j <= data.cycle; j++) {
      const start = data.offset + 8 * (i + j * data.bones.length)
      const q = [0, 2, 4, 6].map((offset) => bytes.readInt16LE(start + offset) / 32767)
      assert.ok(Math.abs(Math.hypot(...q) - 1) < 0.001)
      rotations.push(q.join(','))
    }
    assert.notEqual(rotations[0], rotations[1])
    if (/Wing|Fan/.test(part)) assert.ok(new Set(rotations).size > 4)
  }
})
