import test from 'node:test'
import assert from 'node:assert/strict'
import { motionState } from '../src/motion.js'
import { afterExpress, pond, line, duskAt, walk, companion, inTransit } from '../src/journey.js'
import { start, update } from '../src/outings.js'
function position(s) {
  const origin = s.id === 1 ? pond : line
  return ['x', 'y', 'z'].map((axis, i) => s.p[axis] + origin[i])
}
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
function follow(s) {
  const motion = s.m
  let prev = position(s),
    light = duskAt(s)
  let count = 0
  const events = []
  while (inTransit(s)) {
    assert.ok(count++ < 600)
    assert.ok(Number.isFinite(companion(s).x))
    s = walk(s, (event) => events.push(event))
    assert.equal(s.m, motion)
    const next = position(s)
    assert.ok(distance(next, prev) < 0.06, 'Pip moved more than six centimetres in one tick')
    const dusk = duskAt(s)
    assert.ok(dusk >= light && dusk - light < 0.003)
    prev = next
    light = dusk
  }
  return { s, events }
}
test('The train leads onto the pier without resetting the motion rig', () => {
  const s = afterExpress(motionState(Math.PI), { x: 5.22, z: -0.68 }, { x: 4.39, z: -0.58 })
  assert.ok(distance(position(s), [5.22, 0, -0.68]) < 1e-6)
  const trip = follow(s)
  assert.equal(trip.s.stage, 'bank')
  assert.deepEqual(position(trip.s), pond)
  assert.equal(trip.events.filter((e) => e === 'gust').length, 1)
})
test('Reunion leads to one boarding jump and a continuous change of coordinates at dusk', () => {
  const s = start(1)
  Object.assign(s, { stage: 'home', at: 6, drift: 4.65, detour: 8 })
  Object.assign(s.p, { x: 12.164, y: 0.05, z: 0.13 })
  for (let i = 0; i < 251; i++) update(s, { choice: -1, x: 0 }, () => {})
  assert.equal(s.stage, 'board')
  const trip = follow(s)
  assert.equal(trip.s.stage, 'roll')
  assert.equal(trip.s.id, 2)
  assert.deepEqual(
    trip.events.filter((e) => ['jump', 'land'].includes(e)),
    ['jump', 'land'],
  )
  assert.equal(duskAt(trip.s), 1)
  assert.ok(distance(position(trip.s), [line[0], 0.41, line[2]]) < 1e-6)
})
