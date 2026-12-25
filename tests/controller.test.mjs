import assert from 'node:assert/strict'
import test from 'node:test'
import { atPost, spawn, step, dt, platforms, overlaps } from '../src/physics.js'

const run = (p, n, data = {}) => {
  const events = []
  for (let i = 0; i < n; i++) events.push(step(p, { x: 0, z: 0, ...data }))
  return events
}
function peak(held) {
  const p = spawn()
  step(p, { pressed: true, held, x: 0, z: 0 })
  let top = 0
  for (let i = 0; i < 100; i++) {
    run(p, 1, { held })
    top = Math.max(top, p.y)
  }
  assert.equal(p.y, 0)
  assert.equal(p.ground, true)
  return top
}
test('tap clears the parcel, hold jumps higher, bell route needs a boost', () => {
  const short = peak(false),
    high = peak(true)
  assert.ok(short > 0.39 && short < high && high < 0.79)
})
test('cannot climb a platform by walking into it', () => {
  const p = spawn()
  p.x = -4.85
  run(p, 80, { z: -1 })
  assert.ok(p.z > -0.295 && p.z < -0.14)
  assert.equal(p.y, 0)
})
test('airborne jump cannot double-jump, but the last 140 ms buffer into landing', () => {
  const p = spawn(),
    j = { pressed: true, held: true, x: 0, z: 0 }
  assert.equal(step(p, j), 'jump')
  run(p, 20, { held: true })
  assert.equal(step(p, j), '')
  run(p, 40, { held: true })
  assert.equal(step(p, j), '')
  const events = run(p, 15, { held: true })
  assert.ok(events.indexOf('land') >= 0 && events.indexOf('jump') > events.indexOf('land'))
})
test('brief grace after stepping off a roof, then gravity wins', () => {
  const drop = () => Object.assign(spawn(), { x: 3.81, y: 1.87, z: 0, vx: 2.62 })
  for (const [ticks, result] of [
    [6, 'jump'],
    [17, ''],
  ]) {
    const p = drop()
    run(p, ticks, { x: 1 })
    assert.equal(step(p, { pressed: true, held: true, x: 1, z: 0 }), result)
  }
})
test('boost lands on first roof and both gaps can be cleared from rest', () => {
  let p = Object.assign(spawn(), { x: -1.55, z: 0.42, y: 0.58 })
  assert.equal(step(p, { x: 0, z: 0, pressed: true }, true), 'boost')
  run(p, 100)
  assert.equal(p.y, 1.18)
  for (const [i, n] of [
    [3, 74],
    [4, 77],
  ]) {
    step(p, { x: 1, z: 0, pressed: true, held: true })
    run(p, n - 1, { x: 1, held: true })
    run(p, 22)
    assert.ok(overlaps(p.x, p.z, platforms[i]))
    assert.equal(p.y, platforms[i][4])
  }
})
test('diagonal inputs are normalized and deck boundaries hold', () => {
  const p = spawn()
  run(p, 16, { x: 1, z: 1 })
  assert.ok(Math.hypot(p.vx, p.vz) < 2.621)
  run(p, 8 / dt, { x: 1, z: 1 })
  assert.equal(p.x, 7.61)
  assert.equal(p.z, 1.36)
})

test('Arthur can boost from the full POST approach, including against the middle of the wall', () => {
  const p = spawn()
  for (const x of [-2.5, -1.97, -1.52, -1.136]) {
    for (const z of [-1.36, -0.8, -0.14, 0.35, 0.9, 1.36]) assert.ok(atPost({ ...p, x, z }))
  }
  assert.ok(!atPost({ ...p, x: -3.71 }))
  assert.ok(!atPost({ ...p, x: -1.5, ground: false }))
})
test('one tap per roof lands safely with Right held, including walking speed', () => {
  for (const walk of [true, false]) {
    const p = Object.assign(spawn(), { x: -0.4, y: 1.18, z: 0.45 })
    for (const h of [1.53, 1.87]) {
      const key = { x: 1, z: 0, walk, held: false, guide: true }
      assert.equal(step(p, { ...key, pressed: true }), 'jump')
      run(p, 128, key)
      assert.equal(p.y, h)
      assert.equal(p.ground, true)
      assert.equal(p.vx, 0)
    }
    run(p, 2)
    run(p, 65, { x: 1, z: 0 })
    assert.ok(p.x > 3.85)
  }
})
