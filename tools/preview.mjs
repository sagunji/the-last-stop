import { clockPlay } from './clock-play.mjs'
import { stormPlay } from './storm-play.mjs'
import { scarfDuration } from '../src/snow.js'
import { snowPlay } from './snow-play.mjs'
import { rainPlay } from './rain-play.mjs'
// Capture the game canvas on the 120 Hz test clock. One picture per five ticks.
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const extra = process.argv.includes('--outings')
const journey = process.argv.includes('--journey')
const rain = process.argv.includes('--rain')
const snow = process.argv.includes('--snow')
const storm = process.argv.includes('--storm')
const repairs = process.argv.includes('--clock')
const frames = repairs
  ? 'checks/clock'
  : storm
    ? 'checks/storm'
    : snow
      ? 'checks/snow'
      : rain
        ? 'checks/rain'
        : journey
          ? 'checks/journey'
          : extra
            ? 'checks/outings'
            : 'checks/frames'
mkdirSync(frames, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => console.error(e))
  await page.goto(pathToFileURL('Good Morning Larch.html').href + '#test')
  let frame = 0
  const run = async (ticks, ...codes) => {
    for (const key of codes) await page.keyboard.down(key)
    while (ticks > 0) {
      const count = Math.min(ticks, 5)
      const jpg = await page.evaluate(async (count) => {
        sim.advance(count / 120)
        const canvas = document.querySelector('canvas'),
          img = document.getElementById('photo')
        if (!img.hidden) {
          // Capture the souvenir as it develops, on the same clock as the gameplay.
          const age = sim.state().outing.age
          const c = document.createElement('canvas'),
            g = c.getContext('2d')
          c.width = canvas.width
          c.height = canvas.height
          g.drawImage(canvas, 0, 0)
          await img.decode()
          const k = Math.min(1, Math.max(0, (age - 3.17) / 0.78))
          const visible = Math.min(1, age / 0.42) * (1 - k)
          g.fillStyle = 'rgba(10,7,15,' + visible * 0.64 + ')'
          g.fillRect(0, 0, c.width, c.height)
          const h = c.height * 0.7 * (1 - 0.91 * k),
            w = (h * img.naturalWidth) / img.naturalHeight
          g.save()
          g.globalAlpha = visible
          g.translate(c.width * (0.5 - 0.41 * k), c.height * (0.43 + 0.39 * k))
          g.rotate(-0.035 + 0.12 * k)
          g.drawImage(img, -w / 2, -h / 2, w, h)
          g.restore()
          g.fillStyle = 'rgba(255,247,216,' + Math.max(0, 1 - age * 3) + ')'
          g.fillRect(0, 0, c.width, c.height)
          return c.toDataURL('image/jpeg', 0.947).split(',')[1]
        }
        return canvas.toDataURL('image/jpeg', 0.947).split(',')[1]
      }, count)
      writeFileSync(
        frames + '/' + String(++frame).padStart(4, '0') + '.jpg',
        Buffer.from(jpg, 'base64'),
      )
      ticks -= count
    }
    for (const key of codes) await page.keyboard.up(key)
  }
  const phase = async (n) => {
    const state = await page.evaluate(() => sim.state())
    console.log(frame, state.phase, state.p.x, state.p.y)
    assert.equal(state.phase, n)
  }
  const wave = () => page.keyboard.press('f')
  if (repairs) {
    await page.keyboard.press('Escape')
    await page.locator('#twoTaps').click()
    await run(508)
    const read = () => page.evaluate(() => sim.state().outing)
    await clockPlay(
      (seconds, ...keys) => run(Math.round(seconds * 120), ...keys),
      async (stage, name) => {
        const actual = (await read()).stage
        console.log(frame, name, actual)
        assert.equal(actual, stage)
      },
      read,
    )
    await run(56)
  } else if (storm) {
    await page.keyboard.press('Escape')
    await page.locator('#northern').click()
    await run(189 + Math.round(scarfDuration * 120))
    const read = () => page.evaluate(() => sim.state().outing)
    await stormPlay(
      (seconds, ...keys) => run(Math.round(seconds * 120), ...keys),
      async (stage, name) => {
        const actual = (await read()).stage
        console.log(frame, name, actual)
        assert.equal(actual, stage)
      },
      read,
    )
    await run(59)
  } else if (snow) {
    await page.keyboard.press('Escape')
    await page.locator('#snowfall').click()
    await run(90)
    await snowPlay(
      (seconds, ...keys) => run(Math.round(seconds * 120), ...keys),
      async (stage, name) => {
        const actual = await page.evaluate(() => sim.state().outing.stage)
        console.log(frame, name, actual)
        assert.equal(actual, stage)
      },
    )
    await run(115)
  } else if (rain) {
    await page.keyboard.press('Escape')
    await page.locator('#photograph').click()
    await run(130)
    await run(365, 'f')
    await rainPlay(
      (seconds, ...keys) => run(Math.round(seconds * 120), ...keys),
      async (stage, name) => {
        const actual = await page.evaluate(() => sim.state().outing.stage)
        console.log(frame, name, actual)
        assert.equal(actual, stage)
      },
    )
    await run(215)
  } else if (!extra) {
    await run(75)
    await wave()
    await run(203)
    await phase(1)
    await run(75, 'Shift', 'a')
    await run(52, 'a')
    await run(18)
    await run(55, 'w', 'Space')
    await run(20)
    await run(50, 'd', 'Space')
    await run(30)
    await wave()
    await run(275)
    await phase(2)
    await run(47, 's')
    await run(152, 'd')
    await run(50)
    await run(150, 'Space')
    await run(75, 'd', 'Space')
    await run(25)
    await run(77, 'd', 'Space')
    await run(40)
    await wave()
    await run(148)
    await phase(3)
    await run(103, 'd')
    await run(39, 'w')
    await run(555)
    await phase(4)
    await wave()
    await run(210)
    await phase(5)
    await run(870)
    await phase(6)
  }
  if (extra || journey) {
    if (extra) {
      await page.keyboard.press('Escape')
      await page.locator('#garden').click()
      await run(124)
    } else {
      await run(551)
      assert.equal(await page.evaluate(() => sim.state().outing.stage), 'bank')
    }
    await run(105, 'd')
    await run(96, 'Space')
    await run(97, 'Space')
    await run(148, 'Space')
    await run(604, 'f')
    await run(103, 'Space')
    await run(132, 'Space')
    await run(158, 'f')
    await run(377, 'Space')
    assert.equal(await page.evaluate(() => sim.state().outing.stage), 'home')
    await run(775)
    assert.equal(await page.evaluate(() => sim.state().outing.stage), 'roll')
    for (let [i, seq] of [
      ['ArrowLeft', 'ArrowRight'],
      ['f', 'ArrowLeft', 'ArrowRight'],
      ['ArrowRight', 'ArrowLeft', 'f', 'ArrowLeft'],
    ].entries()) {
      await run(i === 0 ? 195 : 265, 'd')
      await run(116 + seq.length * 87)
      for (const key of seq) await run(65, key)
      await run(164)
    }
    await run(251, 'd')
    await run(365, 'f')
    assert.equal(await page.evaluate(() => sim.state().outing.stage), 'print')
    await run(65)
  }
  console.log('Frames', frame)
} finally {
  await browser.close()
}
