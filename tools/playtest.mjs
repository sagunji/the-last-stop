import { adventures } from './outings.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
mkdirSync('checks', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('External request ' + r.url())
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text().slice(0, 600))
  })
  await page.goto(pathToFileURL('Good Morning Larch.html').href + '#test')
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family)
  })
  assert.ok(fonts.includes('Fraunces') && fonts.includes('Nunito'), 'Both fonts load offline')
  const press = (key) => page.keyboard.press(key)
  const run = async (seconds, ...keys) => {
    for (const k of keys) await page.keyboard.down(k)
    await page.evaluate((seconds) => {
      for (let i = 0; i < Math.round(seconds * 120); i += 12)
        sim.advance(Math.min(12, Math.round(seconds * 120) - i) / 120)
    }, seconds)
    for (const k of keys) await page.keyboard.up(k)
  }
  const state = () => page.evaluate(() => sim.state())
  const phases = {
    start: 0,
    hello: 1,
    shutters: 1,
    running: 1,
    leap: 2,
    parcel: 1,
    luggage: 1,
    open: 2,
    ready: 2,
    hands: 2,
    first: 2,
    second: 2,
    bell: 2,
    watch: 4,
    train: 5,
    portrait: 5,
    end: 6,
  }
  const shot = async (name) => {
    const s = await state()
    assert.ok(Object.values(s.motion).every(Number.isFinite))
    if (name === 'leap') assert.ok(s.motion.air > 0.9)
    if (name === 'running') assert.ok(s.motion.pace > 0.85)
    assert.equal(s.phase, phases[name], name)
    if (name === 'ready') assert.ok(s.ready)
    if (name === 'open') assert.equal(s.shutter, 1)
    const heights = { parcel: 0.39, luggage: 0.79, first: 1.18, second: 1.53, bell: 1.87 }
    if (name in heights) assert.equal(s.p.y, heights[name])

    console.log(
      name,
      await page.evaluate(() => {
        let { p, phase, ready, a } = sim.state()
        return [phase, p.x, p.y, p.z, ready, a.x, a.z].join(' ')
      }),
    )
    await page.screenshot({ path: 'checks/' + name + '.jpg', quality: 92 })
  }
  await run(0.3)
  await shot('start')
  await press('f')
  await run(0.65)
  await shot('hello')
  await run(1)
  await shot('shutters')
  await run(0.3, 'a')
  await shot('running')
  await run(0.37, 'a')
  await run(0.13)
  await run(0.46, 'w', 'Space')
  await run(0.16)
  await shot('parcel')
  await run(0.415, 'd', 'Space')
  await run(0.17)
  await shot('luggage')
  await press('f')
  await run(2.4)
  await shot('open')
  await run(0.39, 's')
  await run(1.27, 'd')
  await run(0.3)
  await shot('ready')
  await run(0.34, 'Space')
  await shot('hands')
  await run(0.95)
  await shot('first')
  await page.keyboard.down('Space')
  await page.keyboard.down('d')
  await run(0.29)
  await shot('leap')
  await run(0.33)
  await page.keyboard.up('Space')
  await page.keyboard.up('d')
  await run(0.16)
  await shot('second')
  await run(0.64, 'Space', 'd')
  await run(0.16)
  await shot('bell')
  await press('f')
  await run(1.3)
  await run(0.86, 'd')
  await run(0.32, 'w')
  await run(4.9)
  await shot('watch')
  await press('f')
  await run(3.14)
  await shot('train')
  await run(1.14)
  await shot('portrait')
  await run(5.36)
  await shot('end')
  await adventures(page, run, press, state)
  await press('r')
  await run(0.1)
  assert.equal((await state()).phase, 0)
  await press('Escape')
  assert.ok((await state()).paused)
  await press('Escape')
  assert.ok(!(await state()).paused)
  await run(0.35, 'Shift', 'd')
  assert.equal((await state()).p.vx, 1.03)
  // Approach the wall dead centre, outside the former .61 m boost circle.
  await press('Escape')
  await page.locator('#practice').click()
  await run(0.6)
  assert.ok((await state()).ready)
  await run(0.19, 'ArrowUp')
  await run(0.6, 'ArrowRight')
  await run(0.12)
  assert.ok(Math.abs((await state()).p.z + 0.14) < 0.06)
  assert.ok((await state()).ready)
  await page.screenshot({ path: 'checks/wall.jpg' })
  await page.keyboard.down('ArrowRight')
  for (const [height, duration] of [
    [1.18, 1.75],
    [1.53, 1.1],
    [1.87, 1.1],
  ]) {
    await press('Space')
    await run(duration)
    const { p } = await state()
    assert.equal(p.y, height)
    assert.ok(p.ground)
  }
  await page.keyboard.up('ArrowRight')
  await press('f')
  await run(0.43)
  assert.equal((await state()).phase, 3)
  assert.ok((await state()).bell > 0.26)
  console.log('Direct wall boost, held-right jumps and bell passed')
  // Smoke test ordinary requestAnimationFrame mode on a second viewport.
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto(pathToFileURL('Good Morning Larch.html').href)
  await page.getByText('Wave good morning to Arthur', { exact: true }).waitFor({ timeout: 12000 })
  await press('f')
  await page.getByText('Jump onto the parcel on the left', { exact: true }).waitFor({ timeout: 12000 })
  await press('r')
  await page.getByText('Jump onto the parcel on the left', { exact: true }).waitFor({ timeout: 5000 })
  await press('Escape')
  await page.locator('#restart').click()
  await page.getByText('Wave good morning to Arthur', { exact: true }).waitFor({ timeout: 5000 })
  assert.deepEqual(errors, [])
  console.log('Offline scene, normal playback, pause and restart passed')
} finally {
  await browser.close()
}
