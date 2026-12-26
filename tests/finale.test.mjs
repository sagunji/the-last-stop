import { test } from 'node:test'
import assert from 'node:assert/strict'
import { repair, clockTick } from '../src/clock.js'
import {
  finale,
  finaleTick,
  finaleGuide,
  seat,
  stop,
  departureDistance,
  farewellDuration,
} from '../src/finale.js'
import { finalePlay } from '../tools/finale-play.mjs'
const silent = () => {}
function play(s, seconds, key, fx = silent) {
  for (let i = 0; i < Math.round(seconds * 120); i++) {
    const k = {
      action: key === 'f' && !i,
      jump: key === 'Space' && !i,
      x: key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0,
      direction: -1,
      pick: -1,
      heldDir: -1,
    }
    if (s.id === 6) {
      clockTick(s, k, fx)
      if (s.departing >= 1.14) s = finale(0, s)
    } else {
      finaleTick(s, k, fx)
      assert.ok(Object.values(s.m).every(Number.isFinite))
      assert.ok(Number.isFinite(s.p.x + s.p.y + s.p.z + s.ax))
    }
  }
  return s
}
const repaired = () => Object.assign(repair(4), { stage: 'ontime', ending: 1, beat: 5, done: true })
test('The train waits during the wave, then rolls clear of the platform before the title', () => {
  assert.equal(departureDistance(0.45), 0)
  let last = 0
  for (let i = 60; i <= farewellDuration * 120; i++) {
    const distance = departureDistance(i / 120)
    assert.ok(distance > last)
    last = distance
  }
  assert.ok(last > 25)
  assert.equal(departureDistance(farewellDuration + 1), last)
})
test('Clock, last train, two taps and an answered wave flow together', async () => {
  let s = repaired()
  const events = []
  await finalePlay(
    (t, k) => {
      s = play(s, t, k, (e) => events.push(e))
    },
    (stage) => {
      assert.equal(s.stage, stage)
      assert.equal(typeof finaleGuide(s)[0], 'string')
    },
    () => s,
  )
  assert.equal(s.journey, stop)
  assert.equal(events.filter((e) => e === 'knock').length, 4)
  assert.ok(events.includes('boost'))
  play(s, 1, 'f')
  assert.equal(s.stage, 'answer')
  play(s, 7.5)
  assert.equal(s.stage, 'farewell')
  play(s, 7.5)
  assert.equal(s.stage, 'end')
})
test('The train waits for two distinct bell rings even after a long pause', () => {
  const s = play(repaired(), 7)
  assert.equal(s.stage, 'close')
  play(s, 3, 'f')
  play(s, 3, 'ArrowRight')
  play(s, 10, 'f')
  assert.equal(s.stage, 'signal')
  assert.equal(s.rings, 1)
  play(s, 6, 'f')
  assert.equal(s.stage, 'hello')
})
test('Both boarding routes land on the same seat with no residual jump', () => {
  for (const key of ['f', 'Space']) {
    const s = finale(1)
    play(s, 1)
    play(s, 2.4, 'f')
    play(s, 0.59, key)
    assert.equal(s.assisted, key === 'f')
    if (s.assisted) assert.ok(Math.abs(s.p.y - 0.405) < 0.01)
    else assert.ok(s.p.y > 0.56)
    play(s, 5)
    assert.equal(s.stage, 'toys')
    assert.deepEqual([s.p.x, s.p.y, s.p.z], seat)
    assert.ok(s.p.ground && s.m.air < 0.001)
  }
})
test('The engine can roll either way and couples only once', () => {
  const s = finale(2)
  play(s, 1, 'ArrowRight')
  play(s, 2, 'ArrowLeft')
  assert.equal(s.engine, 0)
  for (let i = 0; i < 4; i++) play(s, 0.1, 'f')
  assert.equal(s.stage, 'coupled')
  play(s, 13, 'ArrowLeft')
  assert.equal(s.stage, 'window')
  assert.equal(s.engine, 1)
  play(s, 4, 'f')
  assert.equal(s.stage, 'window')
  assert.equal(s.rings, 1)
})
