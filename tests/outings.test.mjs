import test from 'node:test'
import assert from 'node:assert/strict'
import { start, update, guide, ferry, codes, stops } from '../src/outings.js'

function play(state, seconds, input = {}) {
  for (let i = 0; i < Math.round(120 * seconds); i++) {
    const key = { x: input.x ?? 0, choice: -1 }
    if (!i) Object.assign(key, input)
    update(state, key, () => {})
    assert.ok(guide(state)?.[0] !== undefined)
    assert.ok([state.p.x, state.p.y, state.p.z, state.p.vy].every(Number.isFinite))
  }
}
test('A short hop and a reversal can both recover on the bank', () => {
  const s = start(1)
  play(s, 0.7, { jump: true })
  assert.equal(s.stage, 'bank')
  play(s, 1, { x: 1 })
  play(s, 0.75, { jump: true })
  play(s, 0.12, { jump: true, x: -1 })
  play(s, 0.63)
  assert.equal(s.stage, 'bank')
  assert.equal(s.p.x, 1.58)
})
test('Ferry holds Pip, including after a return hop. Early jump waits for the cap.', () => {
  const s = start(1)
  play(s, 1, { x: 1 })
  for (let i = 0; i < 3; i++) play(s, 0.76, { jump: true })
  assert.equal(s.stage, 'raft')
  play(s, 2, { action: true })
  assert.deepEqual([s.p.x, s.p.y, s.p.z], ferry(s))
  play(s, 3)
  play(s, 0.75, { jump: true })
  play(s, 0.75, { jump: true, x: -1 })
  assert.equal(s.stage, 'up')
  for (let i = 0; i < 2; i++) play(s, 0.75, { jump: true })
  assert.equal(s.stage, 'cap')
  play(s, 0.1, { action: true })
  play(s, 0.2, { jump: true })
  assert.equal(s.stage, 'got')
  play(s, 3)
  assert.equal(s.done, false)
  assert.equal(s.stage, 'home')
  assert.ok(Math.abs(s.p.y - 0.05) < 0.0001)
})
test('Signal playback, retry hints, and photo retakes work from a fresh trolley', () => {
  const s = start(2)
  for (let i = 0; i < codes.length; i++) {
    play(s, 6, { x: 1 })
    assert.equal(s.p.x, stops[i])
    assert.equal(s.stage, 'answer')
    play(s, 0.3, { choice: (codes[i][0] + 1) % 3 })
    assert.equal(s.stage, 'retry')
    play(s, 5)
    assert.ok(s.miss)
    play(s, 4, { jump: true })
    for (const choice of codes[i]) play(s, 0.15, { choice })
    assert.equal(s.stage, 'shine')
    play(s, 2)
    assert.equal(s.at, i + 1)
  }
  play(s, 3, { x: 1 })
  assert.equal(s.stage, 'photo')
  play(s, 3.1, { action: true })
  assert.ok(s.done)
  play(s, 0.8, { action: true })
  assert.ok(!s.done)
  play(s, 2.25, { jump: true })
  assert.equal(s.stage, 'print')
  assert.ok(s.p.y > 0.72)
})
