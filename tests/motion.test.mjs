import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, step, dt } from '../src/physics.js'
import { advanceMotion, motionState, stride } from '../src/motion.js'
test('Planted foot cancels travel across the deck', () => {
  const initial = stride(0).z
  for (let k = 0; k <= 30; k++) {
    const phase = k / 100,
      foot = stride(phase)
    assert.equal(foot.lift, 0)
    assert.ok(Math.abs(foot.z + 0.64 * phase - initial) < 1e-9)
  }
  for (const k of ['z', 'lift', 'roll']) assert.ok(Math.abs(stride(0.999999)[k] - stride(0)[k]) < 1e-5)
})
test('Walking has shorter steps and the heading holds at rest', () => {
  function cross(walk) {
    const p = spawn(),
      m = motionState(0)
    let steps = 0
    for (let i = 0; i < 120; i++) {
      step(p, { walk, x: 1, z: 0 })
      if (advanceMotion(m, p, Math.PI / 2, '', p.vx * dt, 0, false)) steps++
    }
    assert.equal(p.vx, walk ? 1.03 : 2.62)
    for (let i = 0; i < 120; i++) advanceMotion(m, p, Math.PI / 2, '', 0, 0, false)
    assert.ok(Math.abs(m.yaw - Math.PI / 2) < 1e-5)
    assert.ok(m.pace < 0.001)
    return steps
  }
  const walk = cross(true),
    run = cross(false)
  assert.ok(walk >= 3 && walk < run)
})
test('Landing absorbs impact and the antenna, body and scarf settle', () => {
  const m = motionState(),
    p = spawn()
  let landed = false,
    compression = 0
  for (let i = 0; i < 360; i++) {
    const event = step(p, { x: 0, z: 0, pressed: i === 0, held: true })
    advanceMotion(m, p, 0, event, 0, 0, false)
    if (event === 'land') landed = true
    if (landed) compression = Math.min(compression, m.compress)
    assert.ok(Math.abs(m.sway) < 0.7)
  }
  assert.ok(landed && compression < -0.02 && compression > -0.06)
  assert.ok(Math.abs(m.compress) < 0.001 && Math.abs(m.sway) < 0.001 && Math.abs(m.tail - 0.17) < 0.001)
})
test('Shortest turn across the rear seam', () => {
  const m = motionState(Math.PI - 0.03)
  for (let i = 0; i < 60; i++) advanceMotion(m, spawn(), -Math.PI + 0.03, '', 0, 0, false)
  assert.ok(Math.abs(m.yaw - Math.PI - 0.03) < 0.0001)
})
