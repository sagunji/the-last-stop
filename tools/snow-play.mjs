import { trail } from '../src/snow.js'
export async function snowPlay(run, look) {
  await run(2.88)
  await look('flakes', 'flakes')
  await run(2.15)
  await run(1.61, 'd')
  await look('path', 'snow-path')
  await run(1.4, 'd')
  await run(1.01)
  await look('bells', 'bells')
  await run(3.54)
  for (const [i, seq] of [
    [1, 3, 0, 2],
    [1, 0, 2, 1, 3],
  ].entries()) {
    let cursor = 0
    for (const n of seq) {
      while (cursor !== n) {
        const delta = (n + 4 - cursor) % 4 === 3 ? -1 : 1
        await run(0.23, delta === 1 ? 'ArrowRight' : 'ArrowLeft')
        cursor = (cursor + delta + 4) % 4
      }
      await run(0.46, 'f')
    }
    if (!i) {
      await run(5.84)
      await look('bells', 'reverse')
    }
  }
  await run(1.59)
  await run(2.06, 'd')
  await run(0.71)
  await look('ice', 'lake')
  for (const d of [2, 1, 2, 1, 3, 0, 1, 2, 1, 2])
    await run(1.04, ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][d])
  await look('success', 'stars-found')
  await run(2.91)
  await run(2.18, 'd')
  await run(0.59)
  await look('balance', 'parcels')
  for (let i = 1; i <= 4; i++) {
    await run(0.32, 'ArrowRight')
    await run(0.58, 'f')
  }
  await look('balance', 'perch')
  await run(1.63, 'Space')
  await look('success', 'lift')
  await run(1.88)
  await run(2.38, 'd')
  await run(0.72)
  await look('sled', 'ready-sled')
  await run(0.12, 'f')
  let elapsed = 14
  for (const [offset, action] of trail) {
    const tick = Math.round(((offset - 1.1) * 120) / 2.92)
    await run((tick - elapsed) / 120)
    await run(0.34, action === 'wave' ? 'f' : 'Space')
    if (offset === 4 || offset === 7.9) await look('riding', 'sled-' + action)
    elapsed = tick + 41
  }
  await run(1.15)
  await run(0.33, 'Space')
  await look('riding', 'sled-stop')
  await run(0.57)
  await look('success', 'summit')
  await run(1.65)
  await run(1.12, 'd')
  await look('path', 'summit-walk')
  await run(1.34, 'd')
  await run(0.79)
  await look('stars', 'stars')
  for (const idx of [0, 0, 0, 0, 1, 0, 0, 0, 0]) {
    for (let i = 0; i < idx; i++) await run(0.26, 'ArrowRight')
    await run(0.85, 'f')
  }
  await look('aurora', 'lit')
  await run(5.1)
  await look('together', 'together')
}
