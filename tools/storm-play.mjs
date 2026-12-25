import assert from 'node:assert/strict'
import { ready } from '../src/storm.js'
export async function stormPlay(run, look, state) {
  await run(3.11)
  await look('squall', 'squall')
  await run(3.41)
  await run(1.82, 'd')
  await look('trail', 'gale-path')
  await run(1.46, 'd')
  await run(0.52)
  await look('beam', 'beacon')
  const turn = async () => run(0.24, 'ArrowRight')
  for (let i = 0; i < 8; i++) {
    if (i) await turn()
    if (i !== 5 && i !== 6) await run(0.43, 'f')
  }
  await look('lit', 'beam-lit')
  await run(1.64)
  await run(2.8, 'd')
  await run(0.45)
  await look('gusts', 'viaduct')
  for (const [i, d] of [-1, 0, -1, 0, 1, -1].entries()) {
    if (i === 2 || i === 4) await run(0.47, 'f')
    if (d) await run(0.34, d === 1 ? 'ArrowDown' : 'ArrowUp')
    if (i === 2) await look('gusts', 'shield')
    await run(0.4, 'Space')
    if (i === 4) await look('gusts', 'wind-leap')
    await run(0.82)
  }
  await look('lit', 'across')
  await run(2)
  await run(2.13, 'd')
  await run(0.75)
  await look('yard', 'yard')
  for (const d of '112211000222330010121')
    await run(0.448, ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][d])
  await look('lit', 'shunted')
  await run(3.36)
  await run(2.27, 'd')
  await run(0.6)
  await look('winch', 'winch')
  let cursor = 0
  for (const [i, n] of [...'010212012021010212102012010212'].entries()) {
    const target = Number(n)
    if (cursor !== target)
      await run(0.205, (target + 3 - cursor) % 3 === 1 ? 'ArrowRight' : 'ArrowLeft')
    cursor = target
    await run(0.335, 'f')
    if (i === 14) await look('winch', 'transfer')
  }
  await look('lit', 'wound')
  await run(2.12)
  await run(3.11, 'd')
  await run(0.52)
  await look('ascent', 'tower')
  for (let i = 0; i < 8; i++) {
    if (i === 2 || i === 6) await run(0.32, 'f')
    for (let j = 0; j < 40 && !ready(await state()); j++) await run(0.09)
    await run(0.36, 'Space')
    if (i === 3 || i === 6) await look('ascent', 'climb' + i)
    await run(0.68)
    assert.equal((await state()).level, i + 1)
  }
  await look('chime', 'chime')
  await run(5.34)
  await look('balcony', 'balcony')
}
