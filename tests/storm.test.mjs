import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stormPlay } from '../tools/storm-play.mjs'
import { snowfall, high } from '../src/snow.js'
import {
  stormStart,
  stormTick,
  stormGuide,
  trace,
  beamHint,
  winchHint,
  transfer,
  yardHint,
  ready,
  stations,
  rise,
} from '../src/storm.js'

function play(s, seconds, key, fx = () => {}) {
  const direction = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(key)
  const x = direction === 1 || key === 'd' ? 1 : direction === 3 ? -1 : 0
  for (let i = 0; i < Math.round(seconds * 120); i++) {
    stormTick(
      s,
      {
        x,
        direction: i ? -1 : direction,
        choice: !i && x ? 1 + x : -1,
        action: !i && key === 'f',
        jump: !i && key === 'Space',
        undo: !i && key === 'q',
        hint: !i && key === 'h',
      },
      fx,
    )
    assert.ok(Number.isFinite(s.p.x + s.p.y + s.p.z + s.ax + s.m.yaw))
  }
  assert.equal(typeof stormGuide(s)[0], 'string')
}
test('Continue from the summit through all five stops and hear two knocks at the clock', async () => {
  const summit = snowfall(4)
  summit.t = 321
  const s = stormStart(0, summit)
  assert.equal(s.m, summit.m)
  assert.equal(s.t, summit.t)
  assert.equal(s.p.x, summit.p.x)
  assert.equal(s.p.y, summit.p.y)
  assert.equal(s.ax, summit.ax)
  let wait = 1.8,
    knocks = 0
  await stormPlay(
    (seconds, key) => {
      play(s, seconds - wait, key, (event) => {
        if (s.stage === 'chime' && event === 'knock') knocks++
      })
      wait = 0
    },
    (stage, name) => assert.equal(s.stage, stage, name),
    () => s,
  )
  assert.equal(s.p.y, high + 8 * rise)
  assert.equal(s.p.x, stations[4])
  assert.equal(knocks, 2)
  assert.equal(s.charge, 0)
  assert.ok(s.done)
})
test('Only one mirror arrangement lights all four lamps and reaches the star', () => {
  let solutions = 0
  for (let bits = 0; bits < 256; bits++) {
    if (trace(bits).lit) solutions++
    const end = beamHint(bits).reduce((n, i) => n ^ (1 << i), bits)
    assert.ok(trace(end).lit)
  }
  assert.equal(solutions, 1)
})
test('Off-course jumps leave Pip safe and a reverse jump restores Robin’s shield', () => {
  const s = stormStart(1)
  play(s, 1, 'Space')
  assert.equal(s.step, 0)
  assert.ok(s.notice > 0)
  play(s, 0.2, 'f')
  play(s, 1, 'Space')
  assert.equal(s.shields, 1)
  assert.equal(s.step, 1)
  play(s, 1, 'q')
  assert.equal(s.p.x, stations[1])
  assert.equal(s.p.z, 0)
  assert.equal(s.step, 0)
  assert.equal(s.shields, 2)
  assert.equal(s.history.length, 0)
})
test('The freight yard detects a stranded wagon and undo restores a solvable layout', () => {
  const s = stormStart(2)
  assert.equal(yardHint(s.pos, s.cargo).length, 21)
  for (const d of ['Down', 'Right', 'Up', 'Up']) play(s, 0.42, 'Arrow' + d)
  assert.equal(yardHint(s.pos, s.cargo), null)
  play(s, 0.2, 'h')
  assert.match(s.hint, /trapped/)
  play(s, 0.4, 'q')
  assert.ok(yardHint(s.pos, s.cargo))
  assert.deepEqual(s.cargo, [7, 16])
})
test('Winch hints work for all 81 legal stacks and take 15 moves from the start', () => {
  assert.equal(winchHint([0, 0, 0, 0]).length, 15)
  for (let n = 0; n < 81; n++) {
    let disks = Array.from(n.toString(3).padStart(4, '0'), Number)
    for (const [a, b] of winchHint(disks)) {
      disks = transfer(disks, a, b)
      assert.ok(disks)
    }
    assert.deepEqual(disks, [2, 2, 2, 2])
  }
})
test('A larger gear stays in the air over a smaller gear until cancelled or placed', () => {
  const s = stormStart(3)
  for (const key of ['f', 'ArrowRight', 'f', 'ArrowLeft', 'f', 'ArrowRight', 'f']) play(s, 0.1, key)
  assert.deepEqual(s.disks, [1, 0, 0, 0])
  assert.equal(s.held, 0)
  play(s, 0.1, 'q')
  assert.equal(s.held, -1)
  play(s, 0.1, 'q')
  assert.deepEqual(s.disks, [0, 0, 0, 0])
})
test('Arthur brakes one high step and slow motion works after the charges are gone', () => {
  const s = stormStart(4)
  play(s, 0.01, 'Space')
  assert.equal(s.hop, null)
  play(s, 0.3, 'f')
  assert.ok(ready(s))
  assert.equal(s.charge, 1)
  play(s, 0.9, 'Space')
  assert.equal(s.level, 1)
  play(s, 0.3, 'f')
  assert.equal(s.charge, 0)
  play(s, 1, 'Space')
  play(s, 0.2, 'h')
  assert.equal(s.slow, true)
  for (let i = 2; i < 8; i++) {
    for (let j = 0; j < 60 && !ready(s); j++) play(s, 0.13)
    play(s, 0.89, 'Space')
    assert.equal(s.level, i + 1)
  }
})
