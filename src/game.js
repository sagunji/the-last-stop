import { departureNames, finale, finaleTick, finaleGuide } from './finale.js'
import { repair, names as repairNames, clockTick, clockGuide, floor, door } from './clock.js'
import { clockPick } from './clock-art.js'
import { stormNames, stormStart, stormTick, stormGuide } from './storm.js'
import { scarfDuration, snowNames, snowfall, winterTick, winterGuide } from './snow.js'
import { rainStart, rainGuide, rainTick, names } from './rain.js'
import { afterExpress, inTransit, walk } from './journey.js'
import { start, update, guide, titles } from './outings.js'
import { createView } from './outing-view.js'
import { reverseSlope } from './valley.js'
import { film } from './film.js'
import { advanceMotion, motionState } from './motion.js'
import * as T from 'three'
import { world, shade } from './world.js'
import { vec, pip, PI, sin, group } from './art.js'
import { arthur } from './arthur.js'
import { atPost, spawn, near, clamp, dt, step, below, approach } from './physics.js'
import { wake, sound, mute, toggle, rainfall, wind } from './audio.js'
const $ = (id) => document.getElementById(id)
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
document.body.append(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(34, 1, 0.045, 110)
const present = film(renderer, camera)
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, 1920 / innerWidth))
  renderer.setSize(innerWidth, innerHeight)
}
resize()
addEventListener('resize', resize)
const station = world(scene),
  actors = group(scene),
  robot = pip(actors),
  friend = arthur(actors),
  a = friend.root
const contact = shade(actors, 0, 0, 0.695)
shade(a, 0, 0, 1.25)
const input = new Set(),
  target = vec(),
  cam = vec()
// 0 greeting, 1 shutters, 2 boost and rooftops, 3 descent, 4 meeting point,
// 5 passing train, 6 eastbound journey. Checkpoints preserve completed tasks.
let waves = 0,
  pendingBoost = false,
  assist = null,
  queued = false,
  p,
  phase,
  t,
  wave,
  greeting,
  wait,
  shutter,
  bell,
  train,
  motion,
  heading,
  walking,
  crouch,
  paused = false,
  action = false,
  jump = false
let lastGoal = '',
  lastControls = '',
  snap = true
let outing = null,
  choice = -1
const route = createView(scene, actors, robot, friend, contact, target, cam, station),
  morningTag = $('tag').innerHTML,
  morningHelp = $('help').innerHTML
function visit(id, checkpoint = 0) {
  snap = true
  outing =
    id === 7
      ? finale(checkpoint)
      : id === 6
        ? repair(checkpoint)
        : id === 5
          ? stormStart(checkpoint)
          : id === 4
            ? snowfall(checkpoint)
            : id === 3
              ? rainStart(checkpoint)
              : start(id)
  phase = 6
  t = 0
  $('photo').hidden = true
  section(id)
  pause(false)
}
function section(id) {
  $('tag').hidden = id === 7
  document.body.classList.toggle('clockwork', id >= 6)
  document.body.classList.remove('finished')
  $('curtain').style.opacity = 0
  if (id === 7) {
    $('title').textContent = departureNames[outing.job]
    $('help').innerHTML =
      'Tap a control or press the key shown · R retries this scene<br>Esc resumes the journey'
    return
  }
  if (id === 6) {
    $('title').textContent = repairNames[outing.job]
    $('help').innerHTML =
      'Tap the machinery or use arrows and F · Hold Space to jump<br>Q undoes a move · H helps · R retries · Esc resumes'
    return
  }
  if (id === 5) {
    $('title').textContent = stormNames[outing.job]
    $('help').innerHTML =
      'H for a hint or slower gears · Q undoes a jump, push or gear move<br>R retries this puzzle · Esc resumes'
    return
  }
  if (id === 4) {
    $('title').textContent = snowNames[outing.job]
    $('help').innerHTML =
      'H for help · Q to undo on the lake or in the sky<br>R to retry this puzzle · Esc to resume'
    return
  }
  if (id === 3) {
    $('title').textContent = names[outing.job]
    $('help').innerHTML =
      'Follow the taps to the abandoned shed · R retries this puzzle<br>Use the arrows, F and Space as shown on screen'
    return
  }
  $('title').textContent = titles[id]
  $('help').innerHTML =
    id === 1
      ? 'Move right to the brook · Space to hop · F to wave<br>R to restart the garden'
      : 'Left and right to roll · Watch each signal and copy the flashes<br>Left, F, Right to answer · Space to repeat · R to restart the ride'
}
function printPhoto() {
  const src = renderer.domElement,
    c = document.createElement('canvas'),
    ctx = c.getContext('2d')
  const w = (c.width = src.width + 64),
    h = (c.height = src.height + 128)
  ctx.fillStyle = '#fff3d8'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(src, 32, 32)
  ctx.fillStyle = '#463029'
  ctx.textAlign = 'center'
  ctx.font = 'italic 550 ' + Math.min(38, w / 16) + 'px Fraunces, Georgia, serif'
  ctx.fillText('Pip & Arthur   ·   Larch, October 1987', w / 2, h - 39, w - 52)
  $('photo').src = c.toDataURL('image/jpeg', 0.95)
  $('photo').hidden = false
  $('save').hidden = false
}
function reset(start = false) {
  $('tag').hidden = false
  document.body.classList.remove('clockwork', 'finished')
  $('curtain').style.opacity = 0
  outing = null
  route.reset()
  $('photo').hidden = true
  $('title').textContent = titles[0]
  $('tag').innerHTML = morningTag
  $('help').innerHTML = morningHelp
  pendingBoost = false
  assist = null
  queued = false
  p = spawn()
  snap = true
  action = jump = false
  input.clear()
  if (start) {
    waves = 0
    phase = 0
    t = 0
    shutter = 0
    bell = -1
    train = -1
  } else if (phase === 2) Object.assign(p, { x: -1.52, z: 0.36 })
  else if (phase === 3) Object.assign(p, { x: 2.95, y: 1.87, z: 0 })
  else if (phase >= 4) {
    phase = 4
    train = -1
    Object.assign(p, { x: 5.22, z: -0.68 })
  }
  motion = motionState()
  heading = motion.yaw
  wave = greeting = 5
  wait = 0
  crouch = walking = 0
  a.position.set(
    phase < 2 ? -3.21 : phase === 2 ? -1.97 : 4.39,
    0,
    phase < 2 ? -0.38 : phase === 2 ? -0.09 : -0.58,
  )
  a.rotation.y = -0.49
}
reset(true)
function pause(state) {
  // Release the clicked menu item before hiding it. Otherwise a quick pause and
  // Space can reactivate the last checkpoint before the browser clears focus.
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  paused = state
  if (outing?.id >= 4) {
    if (outing.id === 7) outing.auto = false
    if (outing.id === 6) {
      outing.queue = []
      outing.planned = false
      outing.nextLane = null
      outing.auto = false
      outing.heldDir = -1
      outing.buffer = 0
    }
    outing.direction = -1
    outing.undo = outing.hintKey = false
  }
  choice = -1
  input.clear()
  action = jump = false
  $('pause').hidden = !state
  $('menu').hidden = state
  mute(state)
}
$('garden').onclick = () => visit(1)
$('line').onclick = () => visit(2)
$('photograph').onclick = () => {
  visit(2)
  Object.assign(outing, { stage: 'photo', at: 3, heading: 0.06 })
  outing.p.x = 19.35
}
for (const [i, name] of names.entries()) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => visit(3, i)
  $('evening').append(button)
}
function firstSnow() {
  visit(3, 4)
  Object.assign(outing, { stage: 'shelter', freed: 1, lights: 31, wave: 0, heading: -0.64 })
}
$('snowfall').onclick = firstSnow
for (const [i, name] of snowNames.entries()) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => visit(4, i)
  $('winter').append(button)
}
function northernLights() {
  visit(4, 4)
  Object.assign(outing, {
    stage: 'together',
    ending: 1,
    wave: 0,
    heading: -0.14,
    path: [1, 3, 4, 6, 2, 1, 0, 5, 2, 3],
  })
}
$('northern').onclick = northernLights
for (const [i, name] of stormNames.entries()) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => visit(5, i)
  $('blizzard').append(button)
}
function twoTaps() {
  visit(5, 4)
  Object.assign(outing, {
    level: 8,
    height: floor,
    stage: 'chime',
    age: 1.37,
    ending: 0.267,
    ax: door - 2.06,
  })
  outing.p.y = floor
}
$('twoTaps').onclick = twoTaps
for (const [i, name] of repairNames.entries()) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => visit(6, i)
  $('repairs').append(button)
}
for (const [i, name] of departureNames.entries()) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => visit(7, i)
  $('departure').append(button)
}
function queueClock(key) {
  if (outing.queue.length < 8) outing.queue.push(key)
}
function tapPart(e) {
  if (outing?.id !== 6 || paused || e.button !== 0) return
  const s = outing
  if (['inside', 'hall'].includes(s.stage)) {
    s.auto = !s.auto
    return
  }
  const hit = clockPick(
    s,
    camera,
    actors.position,
    (e.clientX * 2) / innerWidth - 1,
    1 - (e.clientY * 2) / innerHeight,
  )
  if (hit >= 0) queueClock(s.stage === 'twins' ? { direction: hit } : { pick: hit })
}
renderer.domElement.addEventListener('pointerdown', tapPart)
$('keys').addEventListener('pointerdown', (e) => {
  if (!(outing?.id >= 6) || paused) return
  const key =
    e.target.closest('kbd')?.textContent ??
    e.target.closest('span')?.querySelector('kbd:only-child')?.textContent
  if (!key) return
  wake()
  if (outing.id === 7) {
    if (key === '→' && outing.stage === 'platform') outing.auto = !outing.auto
    else if (key === 'F' || key === '→') action = true
    else if (key === 'Space') jump = true
    else if (key === 'Enter' && outing.done) reset(true)
    return
  }
  if ('↑→↓←'.includes(key)) {
    if (outing.stage === 'inside' || outing.stage === 'hall') outing.auto = !outing.auto
    else queueClock({ direction: '↑→↓←'.indexOf(key) })
  }
  if (key === 'H') queueClock({ hint: true })
  if (key === 'Q') queueClock({ undo: true })
  if (key === 'F') queueClock({ action: true })
  if (key === 'Space') queueClock({ jump: true, plan: true })
  if (key === 'Enter') reset(true)
})
function savePhoto() {
  if (!$('photo').hasAttribute('src')) return
  const link = document.createElement('a')
  link.href = $('photo').src
  link.download = 'Pip and Arthur.jpg'
  link.click()
}
$('save').onclick = savePhoto
$('menu').onclick = () => pause(true)
$('resume').onclick = () => pause(false)
$('restart').onclick = () => {
  reset(true)
  pause(false)
}
$('practice').onclick = () => {
  reset(true)
  phase = 2
  shutter = 1
  reset()
  pause(false)
}
$('sound').onclick = () => {
  $('sound').textContent = toggle() ? 'Sound on' : 'Sound off'
}
addEventListener('pointerdown', wake)
addEventListener('blur', () => {
  if ((outing?.t ?? t) > 1) pause(true)
})
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  wake()
  if (e.code === 'Escape' && !e.repeat) {
    pause(!paused)
    return
  }
  if (paused) return
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  if (e.code === 'Enter') {
    e.preventDefault()
    if (outing?.stage === 'end') reset(true)
    return
  }
  if (outing) {
    if (e.code === 'KeyR') {
      if (outing.stage === 'scarf') return northernLights()
      visit(outing.id, outing.job)
      return
    }
    if (
      e.code === 'KeyS' &&
      (!$('photo').hidden || outing.id === 3 || (outing.id === 4 && outing.stage === 'together'))
    ) {
      savePhoto()
      return
    }
    if (outing.id >= 4) {
      const dir = [
        ['ArrowUp', 'KeyW'],
        ['ArrowRight', 'KeyD'],
        ['ArrowDown', 'KeyS'],
        ['ArrowLeft', 'KeyA'],
      ].findIndex((list) => list.includes(e.code))
      if (outing.id === 6) {
        input.add(e.code)
        if (dir >= 0) {
          queueClock({ direction: dir })
          outing.auto = false
        }
        if (e.code === 'KeyF') queueClock({ action: true })
        if (e.code === 'Space') queueClock({ jump: true })
        if (e.code === 'KeyQ') queueClock({ undo: true })
        if (e.code === 'KeyH') queueClock({ hint: true })
        return
      }
      if (outing.id === 7 && dir >= 0) outing.auto = false
      if (dir >= 0) outing.direction = dir
      if (e.code === 'KeyQ') outing.undo = true
      if (e.code === 'KeyH') outing.hintKey = true
    }
    if (['ArrowLeft', 'KeyA'].includes(e.code)) choice = 0
    if (e.code === 'KeyF') choice = 1
    if (['ArrowRight', 'KeyD'].includes(e.code)) choice = 2
  }
  input.add(e.code)
  if (e.code === 'KeyF') action = true
  if (e.code === 'Space') jump = true
  if (e.code === 'KeyR') reset(phase === 6)
})
addEventListener('keyup', (e) => input.delete(e.code))
const held = (key, arrow) => +(input.has('Key' + key) || input.has('Arrow' + arrow))
const angle = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k
function ready() {
  return phase === 2 && wait <= 0 && near(a.position, -1.97, -0.09) < 0.05 && atPost(p)
}
const latch = () => p.ground && p.y === 0.79
const byBell = () => p.ground && p.y === 1.87
const byTracks = () => near(p, 5.22, -0.68) < 0.72 && p.ground && p.y === 0
const byArthur = () => near(p, a.position.x, a.position.z) < 1.97
function tick() {
  if (outing) {
    const keys = {
      x: held('D', 'Right') - held('A', 'Left'),
      choice,
      action,
      jump,
      held: input.has('Space'),
      walk: input.has('ShiftLeft') || input.has('ShiftRight'),
    }
    if (outing.id >= 4) {
      const job = outing.job
      const chapter = outing.id
      if (outing.stage === 'scarf' && outing.age >= scarfDuration) {
        outing = stormStart(0, outing)
      }
      if (outing.stage === 'balcony' && (outing.age >= 2.46 || keys.x > 0)) {
        outing = repair(0, outing)
      }
      if (outing.id === 7) {
        const resetting = outing.stage === 'rewind' && outing.age < 0.23
        finaleTick(outing, keys, sound)
        if (resetting && outing.age >= 0.23) snap = true
      } else if (outing.id === 6) {
        const heldDir = [
          held('W', 'Up'),
          held('D', 'Right'),
          held('S', 'Down'),
          held('A', 'Left'),
        ].findIndex(Boolean)
        clockTick(
          outing,
          {
            ...keys,
            x: outing.auto ? 1 : keys.x,
            direction: -1,
            pick: -1,
            heldDir,
            ...outing.queue.shift(),
          },
          sound,
        )
        if (outing.departing >= 1.14) {
          outing = finale(0, outing)
          snap = true
        }
      } else {
        const updateCold = outing.id === 5 ? stormTick : winterTick
        updateCold(
          outing,
          { ...keys, direction: outing.direction ?? -1, undo: outing.undo, hint: outing.hintKey },
          sound,
        )
        outing.direction = -1
        outing.undo = outing.hintKey = false
      }
      if (chapter !== outing.id || job !== outing.job) section(outing.id)
    } else if (outing.id === 3 && outing.stage === 'shelter' && outing.age > 2.35) {
      outing = snowfall(0, outing)
      section(4)
    } else if (outing.id === 3) {
      const job = outing.job
      rainTick(outing, keys, sound)
      if (job !== outing.job) section(3)
    } else if (outing.stage === 'print' && outing.age >= 4 && !action) {
      outing = rainStart(0, outing)
      section(3)
    } else if (inTransit(outing)) {
      const id = outing.id
      outing = walk(outing, sound)
      if (id !== outing.id) section(outing.id)
    } else update(outing, keys, sound)
    choice = -1
    action = jump = false
    return
  }
  const oldX = p.x,
    oldZ = p.z
  t += dt
  wave += dt
  greeting += dt
  wait -= dt
  const x = held('D', 'Right') - held('A', 'Left'),
    z = held('S', 'Down') - held('W', 'Up')
  // Jump onto Arthur's cupped palms, settle, then spring off together.
  if (phase === 2 && atPost(p) && jump) pendingBoost = true
  if (!atPost(p)) pendingBoost = false
  if (pendingBoost && ready()) {
    pendingBoost = false
    assist = { x: p.x, z: p.z, time: 0 }
  }
  let event = ''
  if (assist) {
    assist.time += dt
    const k = clamp(assist.time / 0.315)
    const eased = k * k * (3 - 2 * k)
    p.x = assist.x + (-1.55 - assist.x) * eased
    p.z = assist.z + (0.42 - assist.z) * eased
    p.y = 0.39 * eased + 0.26 * sin(PI * k) + 0.19 * clamp((assist.time - 0.36) / 0.13)
    p.ground = false
    p.vx = p.vz = p.vy = 0
    if (assist.time >= 0.49) {
      assist = null
      p.grace = 0.08
      event = step(p, { x: 0, z: 0, held: true, pressed: true }, true)
    }
  } else
    event = step(p, {
      x: phase === 5 || pendingBoost ? 0 : x,
      z: phase === 5 || pendingBoost ? 0 : z,
      guide: phase === 2,
      held: input.has('Space'),
      walk: input.has('ShiftLeft') || input.has('ShiftRight'),
      pressed: jump && phase !== 5 && !pendingBoost,
    })

  jump = false
  if (event === 'land' && phase === 2 && p.y === 1.18 && x > 0 && !z) {
    p.brake = true
    p.vx = 0
  }
  if (event) sound(event)
  if (action && phase === 4 && byTracks()) queued = true
  if (!byTracks()) queued = false
  const together = near(a.position, 4.39, -0.58) < 0.12
  if ((action || (queued && together)) && phase !== 5 && wave > 1.36) {
    wave = 0
    sound('wave')
    if (byArthur() || byTracks()) {
      greeting = -0.24
      if (phase <= 1 && !latch()) waves++
    }
    if (phase === 0 && byArthur()) {
      phase = 1
      wait = 1.23
    } else if (phase === 1 && latch()) {
      phase = 2
      wait = 1.35
      greeting = -0.09
    } else if (phase === 2 && byBell()) {
      phase = 3
      bell = 0
      wait = 1.1
    } else if (phase === 4 && byTracks() && near(a.position, 4.39, -0.58) < 0.12) {
      phase = 5
      train = 0
      queued = false
      greeting = -0.1
      p.vx = p.vz = 0
    }
  }
  action = false
  if (phase >= 2 && shutter < 1 && wait < 0.97) {
    if (!shutter) sound('open')
    shutter = clamp(shutter + dt * 1.45)
  }
  if (bell >= 0) {
    bell += dt
    if (bell >= 0.26 && bell < 0.26 + dt) sound('ring')
  }
  if (phase === 3 && p.ground && p.y === 0 && p.x > 3.68) phase = 4
  if (phase === 5) {
    const old = train
    train += dt
    if (Math.floor(train / 0.33) > Math.floor(old / 0.33) && train > 0.4 && train < 7.4) sound('rail')

    if (greeting >= 2 && train < 6.5) greeting = 0
    if (train > 8.2) {
      phase = 6
      outing = afterExpress(motion, p, a.position)
      section(1)
      return
    }
  }
  // Arthur walks around the high platforms via the near edge.
  let ax = a.position.x,
    az = a.position.z
  if (phase === 2 && wait <= 0) {
    ax = -1.97
    az = -0.09
  }
  if (phase >= 3 && wait <= 0) {
    if (a.position.x < 4.39) {
      az = 1.12
      if (a.position.z >= 1.11) ax = 4.39
    } else {
      ax = 4.39
      az = -0.58
    }
  }
  const dx = ax - a.position.x,
    dz = az - a.position.z
  const moving = Math.abs(dx) + Math.abs(dz) > 0.002
  walking = approach(walking, +moving, dt * 6)
  a.position.x = approach(a.position.x, ax, dt * 1.68)
  a.position.z = approach(a.position.z, az, dt * 1.68)
  const faceTrain = phase === 5
  if (faceTrain && train < 1) {
    // Take a short final step to the chalk mark before the train reaches us.
    p.x = approach(p.x, 5.22, dt * 1.36)
    p.z = approach(p.z, -0.68, dt * 1.36)
  }
  const distance = Math.hypot(p.x - oldX, p.z - oldZ)
  if (faceTrain) heading = PI + 0.18 * sin(train * 1.36)
  else if (p.boost > 0 || assist) heading = 1.13
  else if (x || z) heading = Math.atan2(x, z)
  else if (phase === 1 && wave < 1.36 && byArthur()) heading = 1.28
  else if (phase === 2 && wait > 0) heading = 1
  else if (phase === 3 && wave < 1.35) heading = 0.87
  else if (ready()) heading = 0.81
  else if (wave < 1.36 && byArthur()) heading = Math.atan2(a.position.x - p.x, a.position.z - p.z)
  const gaze = faceTrain
    ? -0.34
    : ready()
      ? -0.39
      : byArthur() && p.y === 0
        ? -0.17
        : byBell()
          ? -0.27
          : 0
  if (advanceMotion(motion, p, heading, event, distance, gaze, assist?.time > 0.28)) sound('step')
  let ar = moving ? Math.atan2(dx, dz) : clamp((p.x - a.position.x) * 0.65, -0.9, 0.9)
  if (ready() || assist) ar = 0.68
  if (faceTrain) ar = PI - 0.08
  a.rotation.y = angle(a.rotation.y, ar, dt * 8)
  crouch = approach(
    crouch,
    assist ? 1 - 0.47 * clamp((assist.time - 0.36) / 0.13) : +ready(),
    dt * (p.boost || assist ? 8 : 4.6),
  )
}
function prompt() {
  let goal,
    keys = ['WASD Move', 'Space Jump', 'F Wave']
  if (phase === 0)
    goal = byArthur() ? 'Wave good morning to Arthur' : 'Go back to Arthur by the ticket office'
  if (phase === 1)
    goal =
      p.x > -2
        ? 'Head left to the ticket office　←'
        : wait > 0.05
          ? 'Good morning, Arthur'
          : latch()
            ? 'Wave to Arthur to open the shutters'
            : p.y === 0.39
              ? 'Jump right onto the suitcases'
              : 'Jump onto the parcel on the left'
  if (phase === 2)
    goal =
      wait > 0
        ? 'The ticket office is open'
        : byBell()
          ? 'Wave to ring the platform bell'
          : p.y > 0.93
            ? 'Jump across the roofs to the bell　→'
            : ready()
              ? 'Jump into Arthur’s hands'
              : p.x > -0.9
                ? 'Return to Arthur for a boost　←'
                : 'Stand beside Arthur for a boost　→'
  if (phase === 2 && p.ground && p.y === 0 && p.x > -1.21 && !ready())
    goal = 'Press R for another boost'
  if (phase === 2 && atPost(p)) {
    goal = ready()
      ? 'Space  ·  Arthur will boost you onto POST'
      : pendingBoost
        ? 'Arthur is on his way'
        : 'Space  ·  Ask Arthur for a boost'
  }
  if (phase === 2 && p.ground && p.y === 1.18) goal = 'Hold right and tap Space to jump to PARCELS'
  if (phase === 2 && p.ground && p.y === 1.53) goal = 'Hold right and tap Space to jump to BELL'
  if (phase === 2 && byBell()) goal = 'Press F to ring the platform bell'
  if (assist || p.boost > 0) goal = 'Up we go!'
  if (phase === 3)
    goal =
      p.ground && p.y === 0
        ? 'Follow Arthur around the front　→'
        : 'Hop down to the right of the bell　→'
  if (phase === 4)
    goal =
      p.x < 3.68
        ? 'Go right to the gold circle　→'
        : queued
          ? 'Here comes Arthur…'
          : byTracks()
            ? near(a.position, 4.39, -0.58) < 0.12
              ? 'Wave together at the 8:40 express'
              : 'Wait for Arthur at the gold circle'
            : 'Stand in the gold circle by the tracks'
  if (phase === 5) {
    goal = ''
    keys = []
  }
  hud(goal, keys)
  $('menu').style.opacity = phase === 5 ? '0' : '1'
  $('tag').style.opacity = t < 5 && phase === 0 ? 1 : 0
}
function hud(goal, keys) {
  if (goal !== lastGoal) {
    $('goal').textContent = lastGoal = goal
  }
  const signature = (outing?.id >= 6 ? 'clock' : '') + keys.join()
  if (signature !== lastControls) {
    lastControls = signature
    if (outing?.id >= 6) {
      $('keys').innerHTML = keys
        .map((label) => {
          const [key, ...words] = label.split(' ')
          const buttons = /^[←↑→↓]+$/.test(key) ? Array.from(key) : [key]
          return (
            '<span>' + buttons.map((k) => '<kbd>' + k + '</kbd>').join('') + words.join(' ') + '</span>'
          )
        })
        .join('')
      return
    }
    $('keys').innerHTML = keys.map((x) => '<span><kbd>' + x.replace(' ', '</kbd>') + '</span>').join('')
  }
}
function draw(delta) {
  const storm = outing?.id === 3
  wind(outing?.id >= 5 ? outing.weather : 0)
  rainfall(storm ? clamp(outing.sky / 3) * (1 - 0.77 * clamp((outing.p.x - 42.6) / 1.2)) : 0)
  if (outing) {
    station.train.visible = station.chalk.visible = station.boostMark.visible = false
    station.shutter.scale.y = 0.06
    station.weather(t + outing.t, -1)
    route.draw(outing, delta, camera, present, snap, t)
    snap = false
    $('tag').style.opacity = 0
    $('menu').style.opacity = 1
    $('curtain').style.opacity = outing.departing
      ? clamp((outing.departing - 0.52) / 0.61)
      : outing.stage === 'close'
        ? 1 - clamp(outing.age / 0.78)
        : outing.stage === 'rewind'
          ? 1 - Math.abs(2 * clamp(outing.age / 0.46) - 1)
          : 0
    document.body.classList.toggle('finished', outing.stage === 'end')
    hud(
      ...(outing.id === 7
        ? finaleGuide(outing)
        : outing.id === 6
          ? clockGuide(outing)
          : outing.id === 5
            ? stormGuide(outing)
            : outing.id === 4
              ? winterGuide(outing)
              : storm
                ? rainGuide(outing, $('photo').hasAttribute('src'))
                : guide(outing)),
    )
    $('photo').classList.toggle('filed', outing.stage === 'print' && outing.age > 3.17)
    if (outing.stage === 'print') {
      if ($('photo').hidden) printPhoto()
    } else $('photo').hidden = true
    return
  }
  const floor = below(p)
  contact.position.set(p.x, floor + 0.013, p.z)
  contact.material.opacity = 0.68 / (1 + 2 * (p.y - floor))
  robot.animate(p, t, motion, wave, +ready(), phase === 5)
  friend.animate(
    t,
    delta,
    walking,
    greeting,
    crouch,
    phase === 5 ? -0.11 : clamp((0.97 - p.y) * 0.39, -0.3, 0.39),
    walking || phase === 5 ? 0 : clamp((p.x - a.position.x) * 0.26, -0.36, 0.36),
    waves >= 3 && phase === 1,
  )
  station.weather(t, phase === 5 ? train : -1)
  station.shutter.scale.y = Math.max(0.06, 1 - shutter * shutter * (3 - 2 * shutter))
  const b = Math.max(0, bell - 0.19)
  station.bell.rotation.z = 0.69 * sin(11 * b) * Math.exp(-1.2 * b)
  station.boostMark.visible = phase === 2 && !assist && p.y < 0.25 && p.ground
  station.boostMark.scale.setScalar(1 + 0.045 * sin(4 * t))
  station.chalk.visible = phase === 4
  station.train.visible = phase === 5
  station.train.position.x = -32 + 13.2 * train
  // Keep the horizon steady over short hops. Track elevation changes on the tall jumps.
  const cameraY = p.ground ? p.y : p.y - 0.36 * clamp(p.y - floor, 0, 0.7)
  let tx = p.x + 0.22,
    ty = 0.49 + cameraY * 0.72,
    tz = p.z * 0.48,
    d = 4.35,
    h = 2.03,
    side = 0.19
  if ((phase === 0 || (phase === 1 && wait > 0)) && byArthur()) {
    tx = (p.x + a.position.x) * 0.5
    ty = 0.71
    tz = 0.08
    d = 4.41
    h = 0.46
    side = 0.63
  } else if (phase === 1) {
    tx = p.x > -3.45 ? p.x - 0.64 : clamp(p.x, -6, -4.65)
    ty = 0.9 + 0.18 * cameraY
    tz = -0.16
    d = 4.94
    h = 1.95
  } else if (phase === 2 && wait > 0) {
    tx = (p.x - 3.21) * 0.5
    ty = 0.92
    d = 5.09
  } else if (phase === 2 && p.x < -0.9) {
    tx = p.x + 0.42
    ty = 0.8
    h = 1.29
    d = 4.95
  } else if (phase === 2 || phase === 3) {
    tx = p.x + 0.48
    ty = 0.83 + clamp(cameraY, 0, 1.9) * 0.68
    h = 1.27
    d = 5.28
  } else if (phase === 5) {
    tx = 4.83
    ty = 0.84
    tz = -0.6
    d = 3.74
    h = 0.41
    side = 1.3 - train * 0.27
  } else if (phase >= 4 && p.x > 3.7) {
    tx = clamp((p.x + 5.03) * 0.5, 4.81, 6.4)
    ty = 0.75
    d = 4.5
    h = 0.71
  }
  // Frame the landing point without ever losing the player in free exploration.
  if (phase !== 5) tx = clamp(tx, p.x - 1.28, p.x + 1.28)
  const f = snap ? 1 : 1 - Math.exp(-delta * 6.0)
  target.lerp(vec(tx, ty, tz), f)
  cam.lerp(vec(tx + side, ty + h, tz + d * Math.max(1, 1.53 / camera.aspect)), f)
  snap = false
  camera.position.copy(cam)
  camera.lookAt(target)
  route.environment(null, target.x, t)
  prompt()
  // Keep the tracking camera running behind the cut. The insert never owns player input.
  const portrait = phase === 5 && train >= 3.52 && train < 5.47 && camera.aspect > 1
  if (portrait) {
    camera.layers.enable(reverseSlope)
    const progress = (train - 3.52) / 1.95
    camera.position.set(p.x + 0.15 - 0.24 * progress, 0.466, p.z - 1.32 + 0.063 * progress)
    camera.lookAt(p.x + 0.135, 0.33, p.z)
  }
  present(
    scene,
    portrait ? 1.23 : camera.position.distanceTo(target),
    portrait ? 1.38 : phase === 5 ? 0.62 : 1,
  )
  if (portrait) camera.layers.disable(reverseSlope)
}
let accumulator = 0,
  previous = performance.now()
function advance(delta) {
  if (paused) return
  accumulator += delta
  while (accumulator >= dt) {
    tick()
    accumulator -= dt
  }
  draw(delta)
}
function frame(now) {
  const delta = clamp((now - previous) / 1000, 0, 0.08)
  previous = now
  advance(delta)
  requestAnimationFrame(frame)
}
if (location.hash === '#last-train') visit(7)
if (location.hash === '#clock') twoTaps()
if (location.hash === '#storm') northernLights()
if (location.hash === '#snow') firstSnow()
if (location.hash === '#photo') $('photograph').click()
if (location.hash === '#rain') visit(3)
if (location.hash === '#garden') visit(1)
if (location.hash === '#line') visit(2)
if (location.hash === '#test') {
  window.sim = {
    advance,
    state: () => ({
      outing,
      camera: camera.position,
      worldPip: robot.body.getWorldPosition(vec()),
      p,
      phase,
      motion,
      t,
      ready: ready(),
      bell,
      a: a.position,
      shutter,
      train,
      paused,
      render: renderer.info.render,
    }),
  }
  draw(0)
} else requestAnimationFrame(frame)
