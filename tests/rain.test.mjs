import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rainPlay } from '../tools/rain-play.mjs'
import {
  rainStart,
  rainTick,
  rainGuide,
  clue,
  flip,
  relayHint,
  flow,
  pipeGoal,
  canJump,
} from '../src/rain.js'
test('Complete the wet route starting at the photograph', async () => {
  const s = rainStart(0, { t: 49 })
  let elapsed = -3.9
  const run = (seconds, key) => {
    const x = ['ArrowRight', 'd'].includes(key) ? 1 : ['ArrowLeft', 'a'].includes(key) ? -1 : 0
    for (let i = 0; i < Math.round(seconds * 120); i++) {
      elapsed += 1 / 120
      if (elapsed < 0) continue
      rainTick(
        s,
        {
          x,
          choice: i === 0 && x ? 1 + x : -1,
          action: !i && key === 'f',
          jump: !i && key === 'Space',
          held: key === 'Space',
        },
        () => {},
      )
      assert.ok(rainGuide(s)[0] !== undefined)
      assert.ok(Number.isFinite(s.p.x + s.p.y + s.m.yaw + s.ax))
    }
  }
  await rainPlay(run, (stage, name) =>
    assert.equal(
      s.stage,
      stage,
      name + ' ' + JSON.stringify([s.p.x, s.age, s.tiles, s.bins, s.locked]),
    ),
  )
  assert.ok(s.done)
})

function tap(s, key, seconds = 0.1) {
  for (let i = 0; i < Math.round(seconds * 120); i++)
    rainTick(
      s,
      {
        x: key === 'right' ? 1 : 0,
        choice: i === 0 && key === 'right' ? 2 : -1,
        action: i === 0 && key === 'f',
        jump: i === 0 && key === 'jump',
      },
      () => {},
    )
}
test('A miss at the receiver gives a direction. Slow tuning captures the signal.', () => {
  const s = rainStart()
  tap(s, 'f')
  assert.ok(rainGuide(s)[0].includes('right'))
  tap(s, 'jump')
  tap(s, 'right', 3)
  tap(s, 'f')
  assert.equal(s.locked, 1)
})
test('A submerged float cannot drop Pip. A lit float stays up on landing.', () => {
  const s = rainStart(1)
  assert.ok(!canJump(s))
  tap(s, 'jump')
  assert.ok(!s.hop)
  for (let i = 0; i < 40 && !canJump(s); i++) tap(s, '', 0.07)
  tap(s, 'jump', 0.73)
  assert.equal(s.step, 1)
  assert.equal(s.p.y, 0.36)
})
test('All six couplings must be connected before the drain opens', () => {
  for (let state = 0; state < 4096; state++) {
    const tiles = pipeGoal.map((_, i) => (state >> (2 * i)) & 3)
    const f = flow(tiles)
    if (f.open) assert.deepEqual(tiles, pipeGoal)
  }
  assert.ok(flow(pipeGoal).open)
})
test('Occupied bays reject a drop and preserve the crate on the magnet', () => {
  const s = rainStart(3)
  tap(s, 'f', 1)
  tap(s, 'right', 0.33)
  tap(s, 'f', 1)
  assert.equal(s.load, 3)
  assert.deepEqual(s.bins, [0, 1, 2, 0])
  assert.ok(clue(s).includes('diamond'))
})
test('The relay hint leads out of every reachable switch combination', () => {
  for (let mask = 0; mask < 32; mask++) {
    let lights = 21
    for (let i = 0; i < 5; i++) if (mask & (1 << i)) lights = flip(lights, i)
    for (let i = 0; i < 5 && lights !== 31; i++) {
      assert.ok(relayHint(lights) >= 0)
      lights = flip(lights, relayHint(lights))
    }
    assert.equal(lights, 31)
  }
})
