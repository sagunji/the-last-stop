import assert from 'node:assert/strict'
import { inZone } from '../src/clock.js'
export async function clockPlay(run, look, state) {
  await run(1.32)
  await run(1.09, 'd')
  await look('inside', 'hatch')
  await run(1.18, 'd')
  await look('points', 'siding')
  let cursor = 0
  async function use(n) {
    while (cursor !== n) {
      const dir = Math.sign(n - cursor)
      await run(0.192, dir > 0 ? 'ArrowRight' : 'ArrowLeft')
      cursor += dir
    }
    await run(0.325, 'f')
  }
  for (const n of [2, 4, 5, 3, 1, 0, 2, 4, 6, 5, 3, 1, 2, 4, 3]) await use(n)
  await look('hall', 'freed')
  await run(2.48, 'd')
  await look('winders', 'drums')
  cursor = 0
  for (const n of [0, 0, 0, 0, 0, 1, 1, 2, 2]) await use(n)
  await look('hall', 'wound-up')
  await run(2.18, 'd')
  await run(0.46)
  await look('cams', 'cams')
  let lane = 0
  for (const [i, n] of [0, -1, 0, 1, -1, 1].entries()) {
    while (n !== lane) {
      const dir = Math.sign(n - lane)
      await run(0.175, dir > 0 ? 'ArrowDown' : 'ArrowUp')
      lane += dir
    }
    for (let j = 0; j < 42 && !(await state()).hop; j++) await run(0.082, 'Space')
    await run(0.27)
    if (i === 2) await look('cams', 'piston-leap')
    await run(0.519)
    assert.equal((await state()).index, i + 1)
  }
  await run(1.94, 'd')
  await run(0.5)
  await look('twins', 'twin-tracks')
  for (const d of '0002121011000')
    await run(0.303, ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][d])
  await look('hall', 'joined')
  await run(2.94, 'd')
  await look('pendulum', 'pendulum')
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 85; j++) {
      const s = await state()
      if (!s.cooldown && inZone(s)) break
      await run(0.05)
    }
    if (i === 3) await look('pendulum', 'catch-time')
    await run(0.41, 'f')
    assert.equal((await state()).beat, i + 1)
  }
  await run(2.43)
  await look('running', 'repaired')
  await run(3.25)
  await look('ontime', 'on-time')
}
