import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rainStart, sites } from '../src/rain.js'
import {
  snowfall,
  shedFlight,
  scarfPose,
  scarfDuration,
  winterTick,
  winterGuide,
  slide,
  iceHint,
  balanceHint,
  totals,
  options,
  completion,
  edges,
  trail,
  finish,
  high,
  stops,
} from '../src/snow.js'
import { snowPlay } from '../tools/snow-play.mjs'

function play(s, seconds, key) {
  const direction = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(key)
  const x = direction === 1 || key === 'd' ? 1 : direction === 3 ? -1 : 0
  for (let i = 0; i < Math.round(seconds * 120); i++)
    winterTick(
      s,
      {
        x,
        choice: !i && x ? x + 1 : -1,
        direction: i ? -1 : direction,
        action: !i && key === 'f',
        jump: !i && key === 'Space',
        undo: !i && key === 'q',
        hint: !i && key === 'h',
      },
      () => {},
    )
  assert.equal(typeof winterGuide(s)[0], 'string')
  assert.ok(Number.isFinite(s.p.x + s.p.y + s.p.z + s.ax + s.m.yaw))
}
test('Robin clears the telegraph and waits beyond the shelf even when Pip turns back', () => {
  const s = snowfall(0, rainStart(4))
  const shelf = sites[4] + 0.27 + 0.943
  // Allow for the full wing stroke on both sides of the wooden shelf.
  const margin = 0.667 / 2 + 0.56
  while (s.stage === 'flakes') {
    const [x, y, z] = shedFlight(s)
    if (Math.abs(x - shelf) < margin) assert.ok(z > 0.5 || y > 2.3)
    play(s, 1 / 120)
  }
  const hover = shedFlight(s)
  assert.deepEqual(hover, shedFlight({ ...s, stage: 'flakes', age: 2.35 }))
  assert.ok(hover[0] > shelf + margin)
  assert.ok(hover[4] < 0)
  for (const [key, frames] of [
    ['ArrowRight', 120],
    ['ArrowLeft', 144],
  ]) {
    for (let i = 0; i < frames; i++) {
      play(s, 1 / 60, key)
      assert.ok(shedFlight(s)[0] > shelf + margin)
    }
  }
  assert.equal(s.p.x, sites[4])
  assert.equal(shedFlight(s)[0], hover[0])
})

test('Keep the shed positions and play all five adventures without loading checkpoints', async () => {
  const shed = rainStart(4)
  const s = snowfall(0, shed)
  assert.equal(s.p.x, shed.p.x)
  assert.equal(s.p.y, shed.p.y)
  assert.equal(s.ax, shed.ax)
  assert.equal(s.m, shed.m)
  let delay = 1.6
  await snowPlay(
    (seconds, key) => {
      play(s, seconds - delay, key)
      delay = 0
    },
    (stage, name) => assert.equal(s.stage, stage, name),
  )
  assert.equal(s.next, trail.length)
  assert.equal(s.path.length, edges.length + 1)
  assert.equal(s.ending, 1)
  assert.ok(s.done)
})
test('The summit wave leads into one uninterrupted tuck and a grounded storm handoff', () => {
  const s = Object.assign(snowfall(4), { stage: 'together', ending: 1 })
  play(s, 3.3, 'f')
  assert.equal(s.stage, 'together')
  play(s, 0.2)
  assert.equal(s.stage, 'scarf')
  const events = []
  const input = { x: 1, action: true, jump: true, direction: 1 }
  while (s.age < scarfDuration) {
    winterTick(s, input, (event) => events.push(event))
    assert.deepEqual([s.p.x, s.p.y, s.p.z, s.p.ground], [stops[4], high, 0, true])
    assert.equal(s.m.air, 0)
    assert.deepEqual(winterGuide(s), ['', []])
  }
  assert.deepEqual(events, ['tap', 'chirp'])
  for (const t of [0, scarfDuration]) {
    const shot = scarfPose(t)
    assert.deepEqual([shot.weight, shot.near, shot.shoulder, shot.camera], [0, 0, 0, 0])
  }
  for (const frame of [69, 87, 122, 131, 149, 189]) {
    const shot = scarfPose(1 + (frame - 1) / 24)
    assert.equal(shot.weight, 1)
    assert.equal(shot.near, 1)
  }
})
test('A missed chime or a replay keeps correct bells', () => {
  const s = snowfall()
  play(s, 4.6)
  play(s, 0.1, 'ArrowRight')
  play(s, 0.1, 'f')
  play(s, 0.1, 'f')
  assert.ok(s.notice)
  play(s, 4.7, 'Space')
  assert.deepEqual(s.reply, [1])
  play(s, 0.1, 'h')
  assert.match(s.hint, /bell 4/)
})
test('Every reachable ice stop can reach the exit with all three lights', () => {
  const visited = new Set(),
    queue = [[12, 0]]
  assert.equal(iceHint(12, 0).length, 10)
  for (const [p, g] of queue) {
    if (visited.has(8 * p + g)) continue
    visited.add(8 * p + g)
    let step = { pos: p, got: g }
    for (const move of iceHint(p, g)) step = slide(step.pos, step.got, move)
    assert.equal(step.pos, 17)
    assert.equal(step.got, 7)
    for (let d = 0; d < 4; d++) {
      const { pos, got } = slide(p, g, d)
      queue.push([pos, got])
    }
  }
  assert.ok(visited.size > 50)
})
test('Undo a slide restores both position and stars', () => {
  const s = snowfall(1)
  play(s, 0.9, 'ArrowDown')
  assert.equal(s.got, 2)
  play(s, 0.9, 'q')
  assert.equal(s.got, 0)
  assert.equal(s.pos, 12)
  assert.equal(s.p.x, stops[1])
  assert.equal(s.p.z, 0)
})
test('Lift advice balances all 192 load and perch combinations', () => {
  for (let mask = 0; mask < 64; mask++)
    for (const perch of [-1, 0, 1]) {
      let m = mask,
        p = perch
      for (const next of balanceHint(m, p)) {
        if (typeof next === 'number') m ^= 1 << next
        else p = next === 'left' ? -1 : 1
      }
      assert.equal(m.toString(2).replaceAll('0', '').length, 3)
      assert.deepEqual(totals(m, p), [16, 16])
    }
})
test('Sled retries only the missed obstacle and supports slow motion', () => {
  const s = snowfall(3)
  play(s, 1, 'f')
  play(s, 0.8, 'Space')
  assert.equal(s.next, 1)
  play(s, 1.03)
  assert.ok(s.rewind)
  play(s, 0.81, 'h')
  assert.ok(s.slow)
  assert.equal(s.p.y, high)
  assert.equal(s.next, 1)
  play(s, 1.1)
  play(s, 1, 'f')
  assert.equal(s.next, 2)
})
test('A last-frame sled jump lands before the summit walk at either speed', () => {
  for (const slow of [false, true]) {
    const s = snowfall(3)
    s.slow = slow
    play(s, 1 / 120, 'f')
    s.next = trail.length
    s.p.x = finish - 0.005
    play(s, 1 / 120, 'Space')
    assert.equal(s.p.x, finish)
    assert.ok(!s.p.ground && s.p.y > high)
    const takeoff = s.p.y
    play(s, 0.28)
    assert.ok(s.p.y > takeoff)
    play(s, 3)
    assert.equal(s.stage, 'path')
    assert.equal(s.hop, 0)
    assert.equal(s.p.y, high)
    assert.ok(s.p.ground && s.m.air < 0.001)
    play(s, 1, 'd')
    assert.ok(s.p.x > finish && s.p.ground && s.p.y === high)
    play(s, 1.6, 'd')
    assert.equal(s.stage, 'stars')
  }
})
test('Robin can backtrack out of a dead end, then trace the remaining lines once', () => {
  const s = snowfall(4)
  for (let i = 0; i < 5; i++) play(s, 0.7, 'f')
  assert.equal(completion(s.path), null)
  play(s, 0.1, 'h')
  assert.match(s.hint, /Undo/)
  play(s, 0.6, 'q')
  const tail = completion(s.path)
  for (const n of tail) {
    const index = options(s.path).indexOf(n)
    assert.ok(index >= 0)
    for (let i = 0; i < index; i++) play(s, 0.09, 'ArrowRight')
    play(s, 0.7, 'f')
  }
  assert.equal(s.stage, 'aurora')
})
