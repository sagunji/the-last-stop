import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import data from '../assets/finale.json' with { type: 'json' }
import { theoArm } from '../src/theo.js'
import { answerDuration } from '../src/finale.js'

// Track the tip of the mitten in coat space, independently of camera movement.
function trackMitten() {
  const [shoulder, elbow, wrist] = ['upper', 'sleeve', 'hand'].map((key) => {
    const joint = new Group()
    joint.position.fromArray(data.armPivots[key])
    return joint
  })
  wrist.position.sub(elbow.position)
  elbow.position.sub(shoulder.position)
  shoulder.add(elbow)
  elbow.add(wrist)
  const pose = theoArm(shoulder, elbow, wrist)
  return (state) => {
    pose(state)
    return wrist.localToWorld(new Vector3(-0.031, 0.26, -0.008))
  }
}

test('Theo taps twice, waves beside his face and rests on the sill', () => {
  const tip = trackMitten()
  const hello = (atWindow) => tip({ stage: 'hello', atWindow })
  const between = hello(0.52)
  for (const time of [0.34, 0.71]) assert.ok(hello(time).z > between.z + 0.12)
  assert.ok(hello(1.3).x < hello(1.7).x - 0.17)
  assert.ok(hello(2.1).x < hello(2.5).x - 0.12)
  for (let i = 0; i <= 216; i++) {
    const time = 0.88 + i / 120
    const p = hello(time)
    assert.ok(p.y > 0.5 && p.x < -0.29)
    assert.ok(p.distanceTo(tip({ stage: 'offer', atWindow: time })) < 1e-6)
  }
  assert.ok(hello(3.6).distanceTo(tip({ stage: 'toys' })) < 1e-6)
})

test('The returning wave continues as the train begins to move', () => {
  const tip = trackMitten()
  let previous = tip({ stage: 'noticed' })
  for (let i = 0; i < 120 * 11; i++) {
    const t = i / 120
    const p = tip(
      t <= answerDuration
        ? { stage: 'answer', age: t }
        : { stage: 'farewell', age: t - answerDuration },
    )
    assert.ok(previous.distanceTo(p) < 0.02, 'jump in the wave at ' + t)
    if (t > 2.75 && t < 9.4) assert.ok(p.y > 0.47 && p.x < -0.29, 'lost the wave at ' + t)
    previous = p
  }
})
