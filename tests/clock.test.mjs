import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  repair,
  clockTick,
  swing,
  clockHands,
  clockGuide,
  door,
  floor,
  solve,
  shunt,
  turn,
  travel,
  trackStart,
  startDials,
  entry,
  swapped,
  step,
} from '../src/clock.js'
import { clockPlay } from '../tools/clock-play.mjs'
import { stormStart } from '../src/storm.js'
function play(s, seconds, key, extra = {}) {
  const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(key)
  const x = dir === 1 || key === 'd' ? 1 : dir === 3 ? -1 : 0
  for (let i = 0; i < Math.round(seconds * 120); i++) {
    clockTick(
      s,
      {
        x,
        heldDir: x > 0 ? 1 : dir,
        direction: i ? -1 : dir,
        pick: -1,
        action: !i && key === 'f',
        jump: !i && key === 'Space',
        held: key === 'Space',
        undo: !i && key === 'q',
        hint: !i && key === 'h',
        ...(!i ? extra : {}),
      },
      () => {},
    )
    assert.ok(Number.isFinite(s.p.x + s.p.y + s.ax + s.m.yaw))
  }
  assert.equal(typeof clockGuide(s)[0], 'string')
}
test('The hands read 8:40 after winding and the bob settles to one tick per half swing', () => {
  const s = Object.assign(repair(4), { stage: 'ontime', ending: 1, beat: 5, phase: Math.PI / 2 })
  const [hour, minute] = clockHands(s)
  assert.ok(Math.abs(hour + (13 * Math.PI) / 9) < 1e-9)
  assert.ok(Math.abs(minute + (10 * Math.PI) / 3) < 1e-9)
  play(s, 2)
  assert.ok(Math.abs(swing(s) - 0.24) < 1e-9)
  play(s, 1.01)
  assert.ok(Math.abs(swing(s) + 0.24) < 0.001)
  assert.ok(Math.abs(clockHands(s)[2] + Math.PI / 10) < 1e-9)
})
test('Stay with the same cast from the balcony to the first tick', async () => {
  const storm = stormStart(4)
  storm.p.y = floor
  const s = repair(0, storm)
  assert.equal(s.m, storm.m)
  assert.equal(s.p.x, door)
  assert.equal(s.p.y, floor)
  await clockPlay(
    (seconds, key) => play(s, seconds, key),
    (stage, name) => assert.equal(s.stage, stage, name),
    () => s,
  )
  assert.ok(s.done)
  assert.equal(s.p.y, floor + 6 * step)
})
test('Held travel input stops at the first selection until released', () => {
  const s = repair(0, stormStart(4))
  s.height = s.p.y = floor
  play(s, 2.65, 'd')
  assert.equal(s.stage, 'points')
  assert.equal(s.cursor, 0)
  play(s, 0.04)
  play(s, 0.58, 'd')
  assert.equal(s.cursor, 3)
})
test('Carriages move forward only. A blocked route can be undone and solved', () => {
  const s = repair()
  assert.equal(solve(0, entry).length, 15)
  assert.equal(shunt(entry, 0), undefined)
  play(s, 0.1, '', { pick: 2 })
  play(s, 0.1, '', { pick: 1 })
  assert.equal(solve(0, s.boards[0]), null)
  assert.match(s.hint, /stuck/)
  play(s, 0.1, 'q')
  for (const pick of solve(0, s.boards[0])) play(s, 0.08, '', { pick })
  assert.equal(s.boards[0], swapped)
  assert.equal(s.job, 1)
})
test('Every reachable spring setting and twin engine position has a complete hint path', () => {
  for (const [j, initial, f, n, length] of [
    [1, startDials, turn, 3, 9],
    [3, trackStart, travel, 4, 13],
  ]) {
    const queue = [initial],
      seen = new Set([String(initial)])
    assert.equal(solve(j, initial).length, length)
    for (const state of queue) {
      const path = solve(j, state)
      assert.ok(path)
      const end = path.reduce(f, state)
      assert.deepEqual(end, j === 3 ? [3, 0] : [0, 0, 0])
      for (let i = 0; i < n; i++) {
        const next = f(state, i)
        if (!seen.has(String(next))) {
          queue.push(next)
          seen.add(String(next))
        }
      }
    }
    assert.ok(seen.size > 100)
  }
})
test('A wall holds only the engine that touches it. Undo restores both.', () => {
  const s = repair(3)
  play(s, 0.55, 'ArrowUp')
  assert.deepEqual(s.boards[3], [0, 7])
  play(s, 0.1, 'q')
  assert.deepEqual(s.boards[3], [4, 7])
  play(s, 0.1, 'h')
  assert.match(s.hint, /next/)
})
test('A tapped piston waits for its low point and remembers the next lane during flight', () => {
  const s = repair(2)
  play(s, 0.05, '', { pick: 1 })
  for (let t = 0; t < 60 && !s.hop; t++) play(s, 0.04)
  assert.ok(s.hop)
  play(s, 0.12, 'ArrowUp')
  play(s, 0.55)
  assert.equal(s.lane, -1)
  play(s, 3, 'Space')
  assert.equal(s.index, 2)
  assert.equal(s.p.y, floor + 2 * step)
})
test('Missing the pendulum preserves catches and slow motion can be toggled', () => {
  const s = repair(4)
  play(s, 0.1, 'f')
  assert.equal(s.beat, 1)
  play(s, 0.36, 'h')
  assert.equal(s.slow, true)
  play(s, 0.08, 'Space')
  assert.equal(s.beat, 1)
  assert.ok(s.notice)
})
