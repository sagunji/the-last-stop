// Fixed-clock keyboard walkthrough shared by the Chrome checks and preview.
export async function rainPlay(run, look) {
  const hit = async (key = 'f', n = 0.4) => run(n, key)
  await run(4.89)
  await look('drops', 'first-rain')
  await run(1.01)
  await run(1.41, 'd')
  await look('tune', 'receiver')
  await hit('d', 1.09)
  await look('tune', 'needle')
  await hit()
  await hit('a', 0.94)
  await hit()
  await hit('d', 0.71)
  await hit()
  await look('solved', 'shed-signal')
  await run(2.33)
  await hit('d', 1.23)
  await look('crossing', 'flood')
  await hit('Space', 3)
  await look('crossing', 'midwater')
  await hit('Space', 4.8)
  await run(3.55)
  await hit('d', 1.36)
  await look('pump', 'pump')
  for (const [i, n] of [1, 2, 0, 2, 2, 1].entries()) {
    if (i) await hit('ArrowRight')
    for (let j = 0; j < n; j++) await hit()
    if (i === 3) await look('pump', 'piping')
  }
  await look('solved', 'draining')
  await run(2.41)
  await hit('d', 3)
  await look('crane', 'hoist')
  let pos = 0
  for (const bay of [0, 3, 1, 0, 2, 1, 3, 2]) {
    while (pos !== bay) {
      const d = (bay + 4 - pos) % 4 === 3 ? -1 : 1
      await hit(d === 1 ? 'ArrowRight' : 'ArrowLeft', 0.31)
      pos = (pos + d + 4) % 4
    }
    await hit('f', 0.94)
    if (bay === 0) await look('crane', 'magnet')
  }
  await look('solved', 'loaded')
  await run(1.97)
  await hit('d', 1.31)
  await look('approach', 'enter-shed')
  await hit('d', 1.74)
  await look('relay', 'clock')
  await hit()
  await hit('ArrowRight')
  await hit()
  await hit('ArrowRight')
  await hit()
  await run(2.42)
  await look('bird', 'robin')
  await hit('f', 1.84)
  await look('flight', 'fly')
  await run(2.49)
  await look('shelter', 'shelter')
}
