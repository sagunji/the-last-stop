import { lastStop } from './finale-art.js'
import { floor, rooms, step } from './clock.js'
import { stations, rise } from './storm.js'
import { winterSet } from './winter-art.js'
import { rainStart } from './rain.js'
import { stops, cell, scarfPose } from './snow.js'
import { rainySet } from './rain-art.js'
import { Quaternion } from 'three'
import { group, vec, PI, sin } from './art.js'
import { cap } from './arthur.js'
import { landscape } from './scenery.js'
import { ease, start } from './outings.js'
import { companion, duskAt, pond, line } from './journey.js'

// Build all the scenery before play. The same rigs, sky, lighting and tracking
// camera span the entire route, including the walks between sets.
export function createView(scene, actors, robot, friend, shadow, target, eye, station) {
  const banks = group(scene),
    tracks = group(scene)
  const mill = landscape(banks, false),
    railway = landscape(tracks, true)
  const rain = rainySet(tracks, friend.hat)
  const winter = winterSet(tracks, friend.hat, friend.shoulder)
  const final = lastStop(scene, actors, robot, friend, shadow, target, eye, station)
  const emptyShed = rainStart(4)
  Object.assign(emptyShed, { stage: 'winter', freed: 1, lights: 31, sky: 0 })
  const parked = start(2)
  parked.p.x = 19.35
  parked.at = 3
  parked.stage = 'photo'
  banks.position.set(...pond)
  tracks.position.set(...line)
  const a = friend.root,
    hat = cap(actors),
    head = vec(),
    headRotation = new Quaternion()
  const idle = start(2),
    waiting = start(1)
  hat.visible = false
  function environment(s, x, clock = 0, delta = 0) {
    final.hide()
    tracks.visible = true
    const night = s?.id >= 2
    const dusk = duskAt(s)
    const cold = s?.id >= 4
    const mix = cold ? ease(s.season / 5) : 0
    station.timeOfDay(
      x,
      dusk,
      cold ? 1 - mix : s?.id === 3 ? ease(s.sky / 4.22) : 0,
      mix,
      s?.id === 6 ? 0 : s?.id === 5 ? 1 - s.weather : cold ? s.ending : 0,
      s?.t ?? clock,
      s?.weather ?? 0,
    )
    if (cold) {
      emptyShed.t = s.t
      emptyShed.sky = 4 * (1 - mix)
      emptyShed.p.x = s.p.x
    }
    rain(cold ? emptyShed : s?.id === 3 ? s : null)
    winter(cold ? s : null, delta, x, eye)
    banks.visible = x > -3 && x < 40
    // Keep the light count constant so WebGL never has to recompile Pip mid-walk.
    if (banks.visible) {
      waiting.t = s?.t ?? clock
      waiting.drift = night ? 4.65 : 0
      mill(s && !night ? s : waiting, clock + (s?.t ?? 0))
    }
    if (x > 13) {
      idle.t = s?.t ?? 0
      idle.departing = s?.stage === 'board' ? s.age : 0
      parked.t = s?.t ?? 0
      railway(s?.id >= 3 ? parked : night ? s : idle)
    }
  }
  function reset() {
    final.hide()
    tracks.visible = true
    shadow.visible = true
    actors.position.set(0, 0, 0)
    friend.hat.visible = true
    hat.visible = false
  }
  function evening(s, dt, camera, present, snap, clock) {
    const { stage, age, p, t, m } = s
    const reunited = stage === 'shelter' || stage === 'flight'
    const comeIn = ease((p.x - 42) / 1.69)
    const face = stage === 'shelter' ? 1 : stage === 'flight' ? ease(age / 2.77) : 0
    const turn = ease(s.sky / 1.55)
    actors.position.set(...line)
    hat.visible = false
    friend.hat.visible = true
    robot.animate(p, t, m, s.wave, 0, false)
    shadow.visible = p.ground
    shadow.position.set(p.x, 0.372, p.z)
    shadow.material.opacity = 0.64
    a.position.set(
      s.ax,
      0.36,
      -0.05 * (1 - turn) - 0.78 * (1 - ease((s.ax - 30.6) / 1.23)) * ease((s.ax - 22.3) / 1.63),
    )
    a.rotation.y = 0.19 + 0.87 * turn - 0.73 * face + 0.033 * sin(3 * t)
    friend.animate(
      t,
      dt,
      s.pace,
      stage === 'shelter' ? age : 5,
      0.4 * (1 - turn),
      0.13 - 0.14 * turn - 0.18 * face,
      0,
      false,
    )
    const end = stage === 'flight' ? ease((age - 0.9) / 2.53) : stage === 'shelter' ? 1 : 0
    const puzzle =
      stage === 'tune' ||
      stage === 'pump' ||
      stage === 'crane' ||
      stage === 'relay' ||
      stage === 'solved'
    const x = p.x - 0.4 + turn * (puzzle ? 0.55 : 0.87) - end * 1.23
    const air = stage === 'flight' ? sin(PI * Math.min(1, age / 3.3)) : 0
    const y =
      1.08 + 0.234 * turn + 0.094 * comeIn + 0.104 * end + 0.24 * air + (stage === 'crane' ? 0.093 : 0)
    const depth = 3.61 + turn * (stage === 'crossing' ? 1.97 : 1.81) - end * 0.42 + air * 0.86
    const h = 0.08 + turn * (stage === 'crossing' ? 1.36 : 0.574) - end * 0.53
    const f = snap ? 1 : 1 - Math.exp(-dt * 5.2)
    target.lerp(vec(x, y, 0).add(actors.position), f)
    eye.lerp(vec(x + 0.12, y + h, depth * Math.max(1, 1.51 / camera.aspect)).add(actors.position), f)
    camera.position.copy(eye)
    camera.lookAt(target)
    environment(s, target.x, clock)
    present(scene, eye.distanceTo(target), reunited ? 1.2 : 0.87)
  }
  function snowView(s, dt, camera, present, snap, clock) {
    const { stage, p, m, t, age } = s
    const journey = stage === 'riding' || stage === 'sled'
    const departure = ease(s.season / 2.35)
    const finale = s.ending
    const shot = stage === 'scarf' ? scarfPose(age) : null
    const lake = stage === 'ice' || (stage === 'success' && s.job === 1)
    actors.position.set(...line)
    hat.visible = false
    friend.hat.visible = true
    robot.animate(p, t, m, s.wave, 0, false)
    shadow.visible = true
    shadow.position.set(p.x, s.height + 0.011, p.z)
    shadow.material.opacity = 0.69 / (1 + 2 * Math.max(0, p.y - s.height))
    a.position.set(s.ax, s.height, 0)
    a.rotation.y = 0.33 + 0.64 * departure - 0.79 * finale + 0.033 * sin(3 * t)
    friend.animate(
      t,
      dt,
      shot?.pace ?? s.pace,
      stage === 'together' || stage === 'scarf' ? s.wave : stage === 'success' ? age : 5,
      0.18 * finale,
      -0.19 + 0.24 * departure - 0.21 * finale,
      0,
      stage === 'together' || stage === 'scarf',
    )
    if (shot) {
      // The Blender stage faces along the tracks. Pip stays on his mark.
      a.rotation.y += (PI / 2 - a.rotation.y) * shot.near
      a.position.x += (p.x - 0.92 - a.position.x) * shot.near
      a.position.z = (p.z - 0.052) * shot.near
      friend.tuck(robot, shot)
    }
    let x = p.x + (stage === 'path' ? 0.53 : 0.15),
      y = s.height + 1.21,
      z = 0,
      h = 0.55,
      d = 5.87,
      side = 0.12
    if (stage === 'flakes') {
      x = p.x - 0.76 + 1.26 * departure
      y = 1.51
      h = 0.14 + 0.39 * departure
      d = 5 + departure * 0.9
    } else if (lake) {
      x = stops[1] + cell * 2.5
      y = 0.43
      z = 0.3
      h = 9.35
      d = 3.27
      side = 0
    } else if (journey) {
      x = p.x + 1.47
      y = s.height + 1.03
      h = 0.77
      d = 7.35
      side = 0.67
    } else if (stage === 'stars' || stage === 'aurora' || stage === 'together' || shot) {
      x = p.x + 0.12 - 0.9 * finale
      y = s.height + 1.488 - 0.36 * finale
      h = 0.25 - 1.05 * finale
      d = 6.76 - 0.57 * finale
    }
    if (shot) {
      // One tracking move. Push in on the wool, follow Pip's gaze up to the
      // antenna, then widen in time for Robin's landing.
      const { time, camera: mix } = shot
      const close = ease((time - 1.25) / 1.28) - ease((time - 6.34) / 1.04)
      const lift = ease((time - 3.58) / 1.04) - ease((time - 6.34) / 1.04)
      const kneel = ease((time - 0.18) / 1.45) - shot.rise
      x += (p.x - 0.46 + close * 0.173 - x) * mix
      y += (s.height + 0.911 - 0.227 * kneel - 0.234 * close + 0.297 * lift - y) * mix
      h += (0.175 - 0.107 * close - h) * mix
      d += (3.54 - kneel * 0.73 - close * 1.12 - d) * mix
      side += (1.26 - 0.53 * close - side) * mix
    }
    const f = snap ? 1 : 1 - Math.exp(-dt * (lake ? 3.55 : 5.81))
    const aspect = Math.max(1, 1.51 / camera.aspect)
    target.lerp(vec(x, y, z).add(actors.position), f)
    eye.lerp(vec(x + side, y + h * (lake ? aspect : 1), z + d * aspect).add(actors.position), f)
    camera.position.copy(eye)
    camera.lookAt(target)
    environment(s, target.x, clock, dt)
    present(scene, eye.distanceTo(target), lake ? 0.25 : 0.77 + (shot?.camera ?? 0) * 0.58)
  }
  function stormView(s, dt, camera, present, snap, clock) {
    const { stage, p, t, height, weather, ending, job } = s
    const yard = stage === 'yard' || (job === 2 && stage === 'lit')
    const viaduct = stage === 'gusts' || (job === 1 && stage === 'lit')
    const tower = job === 4 && stage !== 'trail'
    const u = tower && s.hop ? ease(s.hop.u) : 0
    const floor = height + rise * u
    actors.position.set(...line)
    hat.visible = false
    friend.hat.visible = true
    robot.animate(p, t, s.m, s.wave, 0, false)
    shadow.position.set(p.x, floor + 0.012, p.z)
    shadow.visible = !s.hop
    shadow.material.opacity = 0.68
    a.position.set(s.ax, floor, 0)
    a.rotation.y = 0.18 + 0.79 * weather - 0.58 * ending + 0.033 * sin(3 * t)
    friend.animate(
      t,
      dt,
      s.pace,
      stage === 'lit' ? s.age : stage === 'balcony' ? s.wave : s.lock ? 1.75 - s.lock : 5,
      0.18 * (1 - weather),
      tower ? -0.24 : -0.16 + 0.21 * weather,
      0,
      stage === 'balcony',
    )
    let x = p.x + 0.53,
      y = height + 1.245,
      z = 0,
      h = 0.58,
      d = 6.16,
      side = 0.12
    if (stage === 'squall') {
      x = p.x - 0.78 + 1.31 * weather
      y = height + 1.128 + 0.117 * weather
      h = -0.8 + 1.38 * weather
      d = 6.19
    } else if (yard) {
      x = stations[2] + 2.275
      y = height
      z = 0.23
      h = 9.4
      d = 3.23
      side = 0
    } else if (viaduct) {
      x = p.x + (s.step === 6 ? 0.1 : 1.16)
      y = height + 0.15
      z = 0.29
      h = 6.33
      d = 4.53
      side = -0.67
    } else if (tower) {
      x = stations[4] - 0.19
      y = floor + 1.245 + 0.103 * ending
      h = 0.186 - 0.42 * ending
      d = 7.75 - 0.25 * ending
    } else if (stage !== 'trail') {
      x = p.x + 0.205
      y = height + 1.533
      d = 7.58
      h = stage === 'winch' ? 0.89 : 0.31
    }
    const f = snap ? 1 : 1 - Math.exp(-dt * (yard ? 3.42 : 4.94)),
      aspect = Math.max(1, 1.53 / camera.aspect)
    target.lerp(vec(x, y, z).add(actors.position), f)
    eye.lerp(
      vec(x + side, y + h * (yard || viaduct ? aspect : 1), z + d * aspect).add(actors.position),
      f,
    )
    camera.position.copy(eye)
    camera.lookAt(target)
    environment(s, target.x, clock, dt)
    present(scene, eye.distanceTo(target), yard || viaduct ? 0.19 : 0.61)
  }
  function workshopView(s, dt, camera, present, snap, clock) {
    const { p, t, stage, height, ending } = s
    const crossing = stage === 'cams',
      inside = stage === 'inside',
      walk = inside || stage === 'hall'
    actors.position.set(...line)
    hat.visible = false
    friend.hat.visible = true
    robot.animate(p, t, s.m, s.wave, 0, false)
    shadow.visible = p.ground
    shadow.position.set(p.x, height + 0.013, p.z)
    shadow.material.opacity = 0.68
    const path = Math.min(1, Math.max(0, (s.ax - rooms[2]) / 9.36))
    a.position.set(
      s.ax,
      floor + 6 * step * path,
      -1.364 * ease((s.ax - rooms[2] + 1.33) / 1.29) * (1 - ease((s.ax - rooms[2] - 9.36) / 1.29)),
    )
    a.rotation.y = 0.96 - 0.53 * s.weather - 0.54 * ending + 0.036 * sin(t * 3)
    friend.animate(
      t,
      dt,
      s.pace,
      stage === 'ontime' ? s.wave : s.celebrate,
      0,
      -0.21,
      0,
      stage === 'ontime',
    )
    let x = rooms[s.job],
      y = height + 1.58,
      h = 0.344,
      d = 7.99
    if (walk) {
      x = p.x + 0.417 - (inside ? 0.607 * s.weather : 0)
      y = height + 1.35
      h = 0.353 - 0.587 * s.weather
      d = 7.5
    } else if (crossing) {
      x = p.x + 0.73
      y = height + 0.44
      d = 4.89
      h = 5.68
    } else if (s.job === 4) {
      x -= 0.149
      y = height + 1.84
      d = 8.69 - 0.39 * ending
      h = 0.26 - 0.56 * ending
    }
    const f = snap ? 1 : 1 - Math.exp(-dt * (crossing ? 4.37 : 5.52))
    const aspect = Math.max(1, 1.62 / camera.aspect)
    target.lerp(vec(x, y, 0).add(actors.position), f)
    eye.lerp(vec(x + 0.12, y + h * (crossing ? aspect : 1), d * aspect).add(actors.position), f)
    camera.position.copy(eye)
    camera.lookAt(target)
    environment(s, target.x, clock, dt)
    present(scene, eye.distanceTo(target), 0.39)
  }
  function draw(s, dt, camera, present, snap, clock) {
    if (s.id === 7) {
      banks.visible = tracks.visible = hat.visible = false
      return final.draw(s, dt, camera, present, snap)
    }
    if (s.id === 6) return workshopView(s, dt, camera, present, snap, clock)
    if (s.id === 5) return stormView(s, dt, camera, present, snap, clock)
    if (s.id === 4) return snowView(s, dt, camera, present, snap, clock)
    if (s.id === 3) return evening(s, dt, camera, present, snap, clock)
    const { t, p, m, stage, age } = s,
      night = s.id === 2
    actors.position.set(...(night ? line : pond))
    const pose = companion(s)
    const portrait = night && ['photo', 'timer', 'print'].includes(stage)
    const home = stage === 'home' || stage === 'arms'
    const end = stage === 'catch' || home
    const floor = night
      ? 0.36
      : stage === 'board'
        ? p.x < 17
          ? 0.05
          : 0.41
        : s.hop
          ? s.hop.from[1]
          : p.y
    shadow.position.set(p.x, floor + 0.012, p.z)
    shadow.material.opacity = 0.7 / (1 + 2 * Math.max(0, p.y - floor))
    shadow.visible = night || (p.ground && stage !== 'arms')
    robot.animate(p, t, m, s.wave, 0, false)
    const stand = stage === 'home' ? 1 : stage === 'arms' ? ease((age - 0.71) / 0.62) : 0
    // While Pip crosses the stones Arthur takes the service path behind the mill.
    const route = s.detour ?? 0
    const across = route >= 5.41
    const far = across || p.x > 9
    const crouch = night
      ? 0.4 * ease((p.x - 18.7) / 0.65)
      : pose
        ? 0
        : far
          ? ease((p.x - 10.45) / 1.34) * (1 - stand)
          : 0
    let pace = 0,
      look = 0.34,
      greeting = 5
    if (pose) {
      a.position.set(pose.x, pose.y, pose.z)
      a.rotation.y = pose.angle
      pace = pose.speed
      look = pose.look
      greeting = pose.wave
    } else if (night) {
      const lean = ease((p.x - 18.1) / 1.25)
      a.position.set(p.x - 1.56 + 0.76 * lean, 0.36, -0.05 * lean)
      a.rotation.y = 0.98 - 0.79 * lean + 0.034 * sin(3 * t)
      look = portrait ? 0.13 : stage === 'listen' ? -0.06 : 0.22
      pace = lean > 0 && lean < 1 ? sin(PI * lean) : 0
      greeting = portrait
        ? stage === 'timer'
          ? age - 2.19
          : stage === 'print'
            ? 0.81 + age
            : 5
        : stage === 'shine'
          ? age
          : 5
    } else {
      const away = ease(route / 1.27),
        returning = ease((route - 5.21) / 1.38)
      a.position.set(
        -0.94 + 14.83 * ease((route - 1) / 4.62) - 0.98 * ease((route - 6.14) / 0.52),
        0.05 * returning,
        -3.78 * (away - returning),
      )
      a.rotation.y =
        1.05 +
        2.09 * ease(route / 0.34) -
        1.57 * ease((route - 0.97) / 0.56) -
        1.57 * ease((route - 5.07) / 0.54) -
        1.34 * ease((route - 5.95) / 0.68) +
        0.83 * stand
      pace = ease(route / 0.33) * (1 - ease((route - 6.22) / 0.39))
      look = far ? -0.23 + 0.57 * stand : 0.34
      if (stage === 'home') greeting = age
      else if (!s.approach) greeting = t - 0.48
    }
    friend.animate(
      t,
      dt,
      pace,
      greeting,
      crouch,
      look,
      portrait ? 0.098 : 0,
      stage === 'home',
      far && !night,
    )
    const back = home ? (stage === 'home' ? 1 : ease((age - 0.13) / 0.69)) : 0
    friend.hat.visible = night || t < 0.61 || stage === 'board' || back >= 1
    hat.visible = !friend.hat.visible
    if (hat.visible) {
      const u = ease((t - 0.61) / (s.approach ? 4.78 : 1.76)),
        v = ease(s.wind / 2.58)
      const held = stage === 'got' ? ease(age / 0.61) : end ? 1 : 0
      const x0 = s.approach?.ax ?? -0.89
      const z0 = s.approach?.az ?? -0.09
      const sailing = s.approach ? sin(PI * u) : 0
      hat.position.set(
        x0 + (4.15 - x0) * u + 7.48 * v,
        1.28 -
          0.99 * u +
          0.96 * v +
          0.62 * sin(PI * u) +
          1.03 * sin(PI * v) +
          sailing * (0.34 + 0.16 * sin(4 * PI * u)),
        z0 + (-0.09 - z0) * u + 0.6 * sailing,
      )
      friend.hat.getWorldPosition(head)
      actors.worldToLocal(head)
      // Keep the hat attached to the animated head until the gust catches it.
      const release = ease((t - 0.61) / 0.19)
      hat.position.lerp(head, 1 - release)
      hat.position.lerp(vec(p.x, p.y + 0.393 + m.compress, 0), held).lerp(head, back)
      hat.position.y += 0.32 * sin(PI * held) + 0.38 * sin(PI * back)
      hat.rotation.set(
        -0.35 * sin(PI * u) - 0.23 * sin(PI * v),
        1 -
          u +
          v * PI * 2 +
          held * m.yaw * (1 - back) +
          back * (a.rotation.y - PI * 2) +
          sailing * sin(PI * 4 * u),
        0.47 * sin(PI * u * 2) + 0.69 * sin(PI * v * 3) - 0.13 * held * (1 - back),
      )
      if (release < 1 || back > 0) {
        const q = friend.hat.getWorldQuaternion(headRotation)
        hat.quaternion.slerp(q, Math.max(1 - release, back))
      }
      hat.scale.setScalar(1 - 0.23 * held * (1 - back))
    }
    let x = p.x + 0.49,
      y = 0.61 + floor,
      z = 0,
      h = 1.19,
      d = 4.84,
      side = 0.31
    if (night) {
      x = p.x + (stage === 'roll' ? -0.12 : -0.32)
      y = 1.05
      h = 0.39
      d = 4.98
      side = stage === 'roll' ? 0.55 : 0
      if (portrait) {
        x = 18.95
        y = 1.08
        h = 0.08
        d = 3.61
        side = 0.12
      }
    } else if (stage === 'gust') {
      const run = ease((age - 0.56) / 1.38)
      x = p.x - 0.36 + run * 0.84
      y = 0.89
      z = p.z
      h = 0.49
      d = 4.49 + run * 0.74
    } else if (stage === 'board') {
      const run = ease(age / 1.44)
      x = p.x + 0.35 + 0.27 * run - 0.97 * ease((age - 3.03) / 0.92)
      y = 0.83 + 0.22 * run
      h = 0.38 + 0.24 * run
      d = 3.89 + 1.66 * run
    } else if (end) {
      x = 12.52
      y = 0.83
      h = 0.38
      d = 3.89
    } else if (stage === 'bank' && t < 2) {
      x = p.x - 0.23 + 0.81 * ease(t - 0.85)
      y = 0.87
      h = 0.48
      d = 4.89
    } else if (stage === 'cap' || stage === 'got') {
      y = 1.58
      h = 0.91
      d = 4.78
    } else if (stage === 'ride' || stage === 'raft') {
      h = 0.89
      d = 5.26
      y += 0.122
    }
    const f = snap ? 1 : 1 - Math.exp(-dt * 6.35)
    target.lerp(vec(x, y, z).add(actors.position), f)
    eye.lerp(vec(x + side, y + h, z + d * Math.max(1, 1.47 / camera.aspect)).add(actors.position), f)
    camera.position.copy(eye)
    camera.lookAt(target)
    environment(s, target.x, clock)
    present(scene, eye.distanceTo(target), portrait ? 1.49 : 1)
  }
  return { environment, draw, reset }
}
