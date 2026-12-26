import { finalePlay } from './finale-play.mjs'
import { clockPlay } from './clock-play.mjs'
import { stormPlay } from './storm-play.mjs'
import { snowPlay } from './snow-play.mjs'
import { rainPlay } from './rain-play.mjs'
import assert from 'node:assert/strict'
import { codes } from '../src/outings.js'
import { finish, scarfDuration } from '../src/snow.js'
export async function adventures(page, run, press, state) {
  const look = async (stage, name) => {
    const s = (await state()).outing
    console.log(name, s?.stage, s?.at, s?.p.x)
    assert.equal(s.stage, stage)
    assert.ok(Object.values(s.m).every(Number.isFinite))
    if (name === 'sled-stop') assert.ok(s.p.x === finish && !s.p.ground)
    if (name === 'summit-walk') assert.ok(s.p.x > finish && s.p.ground && s.p.y === s.height)
    if (stage === 'end')
      await page
        .locator('#hud')
        .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
    await page.screenshot({ path: 'checks/' + name + '.jpg', quality: 94 })
  }
  async function checkPause() {
    const before = await state()
    await press('Escape')
    assert.ok((await state()).paused, 'Escape should pause ' + before.outing.stage)
    await run(0.42, 'ArrowRight', 'Space')
    const paused = await state()
    assert.ok(paused.paused, 'Pause should hold in ' + before.outing.stage)
    assert.deepEqual(paused.camera, before.camera)
    assert.deepEqual(paused.worldPip, before.worldPip)
    assert.equal(paused.outing.t, before.outing.t)
    await press('Escape')
  }
  await look('gust', 'gust')
  await checkPause()
  await run(1.11)
  await look('gust', 'chase')
  await run(1.49)
  await look('gust', 'pier')
  await run(1.39)
  await look('bank', 'arrival')
  await run(0.53)
  await look('bank', 'garden')
  await run(0.84, 'd')
  await look('bank', 'wind')
  await run(0.75, 'Space')
  await run(0.71, 'Space')
  await look('cross', 'stones')
  await run(0.74, 'Space')
  await look('raft', 'raft')
  await run(2.49, 'f')
  await look('ride', 'mill')
  await run(2.88)
  await look('up', 'oak')
  await run(0.84, 'Space')
  await run(0.92, 'Space')
  await look('cap', 'branch')
  await run(0.85, 'f')
  await look('got', 'borrowed')
  await run(0.57, 'Space')
  await look('catch', 'catch')
  await run(0.25)
  await look('arms', 'in-arms')
  await run(1.98)
  await look('home', 'home')
  await run(2.18)
  await look('board', 'evening')
  await run(1.45)
  await look('board', 'boarding')
  await run(0.44)
  await look('board', 'boardingJump')
  await checkPause()
  await run(0.4)
  await look('board', 'boarding2')
  await run(1.89)
  await look('roll', 'aboard')
  await run(0.81, 'd')
  await look('roll', 'trolley')
  for (let i = 0; i < 3; i++) {
    await run(i ? 2.15 : 0.8, 'ArrowRight')
    await run(0.48)
    await look('listen', 'signal' + i)
    await run(0.72 * codes[i].length + 0.34)
    if (!i) {
      await press('f')
      await run(3.11)
      await look('answer', 'hint')
      assert.ok((await state()).outing.miss)
      await press('Space')
      await run(2.23)
    }
    await look('answer', 'answer' + i)
    for (let k of codes[i]) {
      await press(['ArrowLeft', 'f', 'ArrowRight'][k])
      await run(0.34)
    }
    await look('shine', 'shine' + i)
    await run(1.37)
  }
  await run(2.15, 'd')
  await look('photo', 'lookout')
  await run(3.08, 'f')
  await page.locator('#photo').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  await look('print', 'souvenir')
  await run(0.55, 'f')
  await run(2.56, 'Space')
  assert.equal((await state()).outing.pose, 2)
  await look('print', 'jump-photo')
  const download = page.waitForEvent('download')
  await press('s')
  assert.equal((await download).suggestedFilename(), 'Pip and Arthur.jpg')
  await rainPlay(run, look)
  const savedAgain = page.waitForEvent('download')
  await press('s')
  assert.equal((await savedAgain).suggestedFilename(), 'Pip and Arthur.jpg')
  await snowPlay(run, look)
  await run(6.2)
  await look('scarf', 'scarf')
  await checkPause()
  await run(2.97, 'Space')
  await look('scarf', 'antenna')
  await run(1.96)
  await look('scarf', 'shoulder')
  await run(scarfDuration - 11.13)
  await stormPlay(run, look, async () => (await state()).outing)
  await clockPlay(run, look, async () => (await state()).outing)
  await finalePlay(run, look, async () => (await state()).outing, checkPause)
  const endCamera = (await state()).camera
  await run(1.2, 'f')
  assert.equal((await state()).outing.stage, 'answer')
  await run(15)
  assert.equal((await state()).outing.stage, 'end')
  await press('Enter')
  await run(0.21)
  assert.equal((await state()).outing, null)
  await press('Escape')
  await page.screenshot({ path: 'checks/replay-rain.jpg' })
  await page.locator('#photograph').click()
  await run(0.1)
  assert.equal((await state()).outing.stage, 'photo')
  for (const [i, stage] of ['tune', 'crossing', 'pump', 'crane', 'relay'].entries()) {
    await press('Escape')
    await page.locator('#evening button').nth(i).click()
    await run(0.12, 'ArrowRight')
    assert.equal((await state()).outing.stage, stage)
    await checkPause()
    await press('r')
    await run(0.1)
    const s = (await state()).outing
    assert.equal(s.job, i)
    assert.equal(s.stage, stage)
    assert.equal(s.cursor, 0)
    if (i > 1) {
      await press('Space')
      await run(0.1)
      assert.ok((await state()).outing.notice > 0)
    }
  }
  console.log('Rain replay points, hints, pause and saved photo passed')
  for (const [i, stage] of ['bells', 'ice', 'balance', 'sled', 'stars'].entries()) {
    await press('Escape')
    await page
      .locator('#winter button')
      .nth(i + 1)
      .click()
    await run(0.22)
    await checkPause()
    await press('r')
    await run(0.3)
    assert.equal((await state()).outing.stage, stage)
  }
  await press('Escape')
  await page.locator('#snowfall').click()
  await run(2.67)
  assert.equal((await state()).outing.stage, 'flakes')
  console.log('Snow replay, pause and retry passed')
  for (const [i, stage] of ['beam', 'gusts', 'yard', 'winch', 'ascent'].entries()) {
    await press('Escape')
    await page
      .locator('#blizzard button')
      .nth(i + 1)
      .click()
    await run(0.25)
    await checkPause()
    await press('r')
    await run(0.31)
    assert.equal((await state()).outing.stage, stage)
  }
  await press('Escape')
  await page.locator('#northern').click()
  await run(3.62)
  assert.equal((await state()).outing.stage, 'scarf')
  await run(scarfDuration, 'Space')
  assert.equal((await state()).outing.stage, 'squall')
  assert.ok((await state()).outing.p.ground)
  console.log('Storm replay, pause and retry passed')
  for (const [i, stage] of ['points', 'winders', 'cams', 'twins', 'pendulum'].entries()) {
    await press('Escape')
    await page
      .locator('#repairs button')
      .nth(i + 1)
      .click()
    await run(0.16)
    await checkPause()
    await press('r')
    await run(0.2)
    assert.equal((await state()).outing.stage, stage)
    if (!i) {
      await page.mouse.click(485, 357)
      await run(0.24)
      assert.equal((await state()).outing.boards[0], 'RR.RBBB')
      await page.locator('#keys').getByText('Q', { exact: true }).click()
      await run(0.08)
      assert.equal((await state()).outing.boards[0], 'RRR.BBB')
      await page.locator('#keys').getByText('→', { exact: true }).click()
      await run(0.08)
      assert.equal((await state()).outing.cursor, 3)
    } else if (i === 1) {
      await page.mouse.click(577, 298)
      await run(0.15)
      assert.deepEqual((await state()).outing.boards[1], [3, 4, 3])
    } else if (i === 2) {
      await run(2.4, 'Space')
      assert.equal((await state()).outing.index, 1)
    } else if (i === 3) {
      await run(0.7, 'ArrowUp')
      assert.deepEqual((await state()).outing.boards[3], [0, 7])
    }
  }
  await press('Escape')
  await page.locator('#twoTaps').click()
  await run(3.42)
  assert.equal((await state()).outing.stage, 'balcony')
  console.log('Clock replay, pause and retry passed')
  for (const [i, stage] of ['close', 'hello', 'toys', 'window'].entries()) {
    await press('Escape')
    await page.locator('#departure button').nth(i).click()
    await run(0.91)
    await checkPause()
    await press('r')
    await run(1.12)
    assert.equal((await state()).outing.stage, stage)
    const tap = async (key) => page.locator('#keys').getByText(key, { exact: true }).click()
    if (i === 0) {
      // On tall screens the camera crosses the reverse shot's treeline.
      const size = page.viewportSize()
      await page.setViewportSize({ width: 800, height: 1024 })
      await run(1.6, 'f')
      await look('shut', 'portrait-office')
      await run(2, 'ArrowRight')
      await look('platform', 'portrait-walk')
      await page.setViewportSize(size)
    }
    if (i === 1) {
      await press('r')
      await run(0.34)
      await look('hello', 'theo-tap')
      await run(0.71)
      await look('hello', 'theo-wave')
      await tap('F')
      await run(2.21)
      await tap('Space')
      await run(0.52)
      assert.equal((await state()).outing.assisted, false)
      await run(4.5)
      assert.equal((await state()).outing.stage, 'toys')
    }
    if (i === 3) {
      await run(0.4, 'f')
      await run(1.5, 'f')
      await run(16, 'f')
      const replay = await state()
      assert.equal(replay.outing.stage, 'end')
      for (const axis of ['x', 'y', 'z']) {
        assert.ok(Math.abs(replay.camera[axis] - endCamera[axis]) < 0.01, 'Replay framing on ' + axis)
      }
    }
    if (i === 2) {
      for (let j = 0; j < 4; j++) {
        await tap('F')
        await run(0.17)
      }
      assert.equal((await state()).outing.stage, 'coupled')
    }
  }
  console.log('Finale replay, solo jump, touch prompts and retry passed')
  for (const entry of ['garden', 'line']) {
    await press('Escape')
    await page.locator('#' + entry).click()
    await run(0.6, 'd')
    await press('r')
    await run(0.1)
    assert.equal((await state()).outing.p.x, 0)
  }
  await press('Escape')
  await page.locator('#restart').click()
}
