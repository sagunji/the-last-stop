import { valley } from './valley.js'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { group, add, vec, mesh, prop, box, cyl, oval, brass, iron, paint, PI, sin, cos } from './art.js'
import { platforms, clamp } from './physics.js'
let seed = 168
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const pick = (a) => a[Math.floor(rnd() * a.length)]
function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'))
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
const haze = canvas(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [s, a] of [
    [0, 1],
    [0.22, 0.66],
    [0.55, 0.18],
    [1, 0],
  ])
    g.addColorStop(s, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function shade(parent, x, z, size) {
  const o = add(
    parent,
    new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ color: 0x130c18, map: haze, transparent: true, depthWrite: false }),
    ),
    x,
    0.006,
    z,
  )
  o.rotation.x = -PI / 2
  o.scale.set(size, size * 0.78, 1)
  return o
}
export function glow(p, x, y, z, s, color = 0xffb74f, opacity = 0.45) {
  const o = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: haze,
        color,
        depthWrite: false,
        opacity,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    ),
    x,
    y,
    z,
  )
  o.scale.setScalar(s)
  return o
}
export function sign(p, x, y, z, w, h, text) {
  const short = text.length === 1 || text === '10'
  // Give small puzzle clues larger, simpler numerals and clear plus/minus signs.
  const font = short
    ? '850 196px Nunito'
    : /^[0-9]/.test(text)
      ? '850 178px Nunito'
      : '750 142px Fraunces'
  function draw(c) {
    c.save()
    c.fillStyle = '#102e32'
    c.fillRect(0, 0, 1024, 256)
    c.strokeStyle = '#ffdb95'
    c.lineWidth = 6
    c.strokeRect(14, 14, 996, 228)
    c.font = font + ', Georgia, serif'
    c.fillStyle = '#ffedc7'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (short) c.scale(3.5, 1)
    c.fillText(text, short ? 512 / 3.5 : 512, 136, 916)
    c.restore()
  }
  const map = canvas(1024, 256, draw)
  // Canvas textures need a redraw once the embedded font replaces the fallback.
  if (!document.fonts.check(font)) {
    document.fonts
      .load(font)
      .then(() => {
        draw(map.image.getContext('2d'))
        map.needsUpdate = true
      })
      .catch(() => {}) // Keep the already painted sign if the font fails.
  }
  box(p, brass, x, y, z - 0.04, w + 0.06, h + 0.06, 0.078, 0.02)
  mesh(p, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z + 0.002)
}
export function merge(p, shadows) {
  p.updateMatrixWorld(true)
  const groups = new Map()
  p.traverse((o) => {
    if (!o.isMesh) return
    if (!groups.has(o.material)) groups.set(o.material, [])
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.deleteAttribute('uv')
    g.applyMatrix4(o.matrixWorld)
    groups.get(o.material).push(g)
  })
  p.clear()
  for (let [m, gs] of groups) {
    const g = mergeGeometries(gs)
    const o = mesh(p, g, m)
    o.castShadow = o.receiveShadow = shadows
  }
}
export function plank() {
  const map = canvas(1024, 128, (c) => {
    c.fillStyle = '#b68a77'
    c.fillRect(0, 0, 1024, 128)
    for (let j = 0; j < 1200; j++) {
      let x = rnd() * 1120 - 96,
        y = rnd() * 128
      c.strokeStyle = pick(['#50231b26', '#4e1a1216', '#ffedbf29'])
      c.lineWidth = rnd() * 2 + 0.3
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + 36, y + 3, x + 79, y - 2, x + 225, y + 1)
      c.stroke()
    }
    c.fillStyle = '#341c1946'
    c.fillRect(0, 0, 1024, 3)
    c.fillStyle = '#fff2b675'
    c.fillRect(0, 125, 1024, 3)
  })
  return [0xebdcc9, 0xb7b7bc, 0xede6d9, 0xd6c5b9].map(
    (color) =>
      new T.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: 0.0027, roughness: 0.67 }),
  )
}
export function world(scene) {
  const horizon = valley(scene, rnd)
  const skyLight = new T.HemisphereLight(0xabc8ff, 0xf09972, 1.24)
  scene.add(skyLight)
  const sun = add(scene, new T.DirectionalLight(0xffc08d, 3.08), 6.5, 5, -4.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -10, right: 10, bottom: -5, top: 6, near: 0.1, far: 26 })
  sun.shadow.normalBias = 0.009
  sun.shadow.bias = -0.00023
  sun.shadow.radius = 2
  const fill = add(scene, new T.DirectionalLight(0xffe3c8, 1.04), -3, 4, 6)
  scene.add(sun.target)
  const daylight = sun.color.clone(),
    sunset = new T.Color(0xff965a),
    moon = new T.Color(0x92bcff)
  const daySky = skyLight.color.clone(),
    nightSky = new T.Color(0x98b5ff)
  const dayFloor = skyLight.groundColor.clone(),
    nightFloor = new T.Color(0x986682)
  for (const [x, y, z, p] of [
    [-4.02, 1.62, -0.34, 2.62],
    [-6.88, 1.57, -0.91, 1.7],
    [3.98, 1.66, -0.98, 2.04],
    [7.65, 1.68, -1.02, 1.95],
  ]) {
    add(scene, new T.PointLight(0xffa258, p, 3.5, 1.65), x, y, z)
  }
  const stage = group(scene),
    deck = group(scene),
    fir = 0x83452d,
    teal = 0x143c45,
    trim = 0xf0c38b
  const wood = plank()
  box(stage, fir, 0, -0.29, 0, 16, 0.43, 3.3)
  for (let j = 0; j < 18; j++) {
    let z = -1.615 + j * 0.19,
      start = -8
    while (start < 7.98) {
      let w = Math.min(start === -8 ? 1 + rnd() * 2.5 : 3.4, 8 - start)
      box(deck, pick(wood), start + w / 2, -0.047, z, w - 0.006, 0.092, 0.189)
      for (let x of [start + 0.043, start + w - 0.043])
        cyl(stage, iron, x, 0.001, z, 0.009, 0.002, 0.009, 7)
      start += w
    }
  }
  box(stage, 0xfec84b, 0, 0.002, -1.48, 16, 0.002, 0.067)
  prop(scene, 'track')
  box(stage, 0x52413b, 0, -1.29, -3.81, 78, 0.41, 4.57)
  for (let i = -16; i <= 16; i++) {
    box(stage, 0x493236, i, -0.81, -5.37, 0.078, 0.82, 0.085)
    for (const y of [-0.58, -0.85]) box(stage, 0x644038, i + 0.5, y, -5.38, 1.02, 0.065, 0.065)
  }
  // Weatherboards, window bars and the timber eaves of the booking office.
  for (let j = 0; j < 19; j++) {
    box(deck, wood[j % 4], -5.6, 0.059 + j * 0.111, -1.516, 4.49, 0.107, 0.035)
  }
  for (let x of [-6.76, -4.37]) {
    // Recessed window reveal between the timber cladding and film window.
    for (let dx of [-0.523, 0.523]) box(stage, 0x512b1e, x + dx, 1.24, -1.397, 0.067, 1.128, 0.13)
    for (let dy of [-0.545, 0.545]) box(stage, 0x512b1e, x, 1.24 + dy, -1.397, 1.102, 0.066, 0.13)
    for (const y of [0.98, 1.49]) box(stage, 0x482f27, x, y, -1.316, 0.957, 0.018, 0.035)
  }
  box(stage, fir, -5.6, 2.32, -1.15, 5.07, 0.12, 1.62)
  box(stage, iron, -5.6, 2.4, -1.15, 5.14, 0.078, 1.71)
  for (let x = -7.9; x < -3.2; x += 0.325) box(stage, 0x4c2c25, x, 2.21, -1.15, 0.063, 0.13, 1.56)
  box(stage, 0x4c2c25, -5.6, 2.22, -0.38, 5.04, 0.12, 0.09)
  for (let x of [-7.71, -3.39]) {
    box(stage, 0x542e23, x, 1.08, -0.94, 0.143, 2.16, 0.14)
    box(stage, 0x542e23, x, 1.949, -0.7, 0.081, 0.64, 0.086).rotation.x = 0.73
    for (let y of [0.08, 0.47, 1.47, 2.09]) box(stage, iron, x, y, -0.94, 0.173, 0.059, 0.168)
    const lx = x + (x < -6 ? 0.31 : -0.31)
    const lamp = group(scene, lx, 1.86, -0.74)
    lamp.scale.setScalar(1.25)
    prop(lamp, 'lantern', -1.67, -1.71, 0.48)
    cyl(stage, brass, lx, 2.095, -0.74, 0.018, 0.19)
    glow(scene, lx, 1.86, -0.577, 0.89, 0xff9833, 0.38)
  }
  // Move the film office to the back of the playable deck and turn its windows toward the camera.
  const office = prop(scene, 'office', -11.2, 0, -1.235)
  office.rotation.y = PI
  box(stage, fir, -5.6, 0.41, -1.64, 4.55, 0.82, 0.224)
  box(stage, teal, -5.6, 0.085, -1.458, 4.55, 0.17, 0.14)
  for (let x = -7.81; x < -3.4; x += 0.147)
    if (Math.abs(x + 5.6) > 0.55) box(stage, 0x603423, x, 0.303, -1.517, 0.013, 0.6, 0.02)
  for (let x of [-7.78, -3.42]) box(stage, teal, x, 1.08, -1.46, 0.16, 2.16, 0.17)
  box(stage, teal, -5.6, 2.03, -1.43, 4.87, 0.24, 0.38)
  box(stage, trim, -5.6, 1.94, -1.23, 4.9, 0.023, 0.03)
  sign(scene, -5.56, 2.09, -1.15, 1.76, 0.365, 'L A R C H')
  oval(scene, brass, -5.31, 0.86, -1.38, 0.05)
  const shutter = group(scene, -4.37, 1.8, -1.225)
  // The backing rolls up with the slats so light doesn't leak through the seams.
  box(shutter, 0x09212a, 0, -0.52, -0.044, 1.03, 1.04, 0.02)
  for (let j = 0; j < 10; j++) box(shutter, teal, 0, -0.06 - j * 0.103, 0, 1.03, 0.099, 0.062, 0.008)
  box(shutter, brass, 0, -1.068, 0.01, 1.04, 0.048, 0.095)
  box(shutter, brass, -0.29, -0.58, 0.065, 0.19, 0.179, 0.098, 0.03)
  // Luggage steps leading to the latch.
  for (const [x, z, w, d, h, type] of platforms) {
    if (type === 'parcel' || type === 'luggage') {
      const parcel = type === 'parcel'
      let n = parcel ? 1 : 3
      for (let j = 0; j < n; j++) {
        const y = ((j + 0.5) * h) / n
        box(
          stage,
          parcel ? 0xbb7335 : [0x3c4540, 0x8a3726, 0xb46428][j],
          x,
          y,
          z,
          w,
          h / n - 0.005,
          d,
          0.04,
        )
        for (let a of [-1, 1]) {
          box(stage, parcel ? trim : 0x583521, x + a * w * 0.32, y, z, 0.062, h / n + 0.008, d + 0.008)
          box(stage, brass, x + a * w * 0.32, y, z + d * 0.51, 0.075, 0.065, 0.016)
        }
        box(stage, brass, x, y, z + d * 0.51, 0.19, 0.037, 0.025)
      }
    } else if (type === 'bench') {
      prop(scene, 'bench', x - 2.56, 0, z - 0.05)
    } else {
      box(stage, fir, x, h / 2 - 0.04, z, w - 0.12, h - 0.08, d - 0.15)
      for (let a = -w / 2 + 0.1; a < w / 2 - 0.05; a += 0.13)
        box(stage, teal, x + a, h / 2, z + d / 2 - 0.073, 0.122, h - 0.05, 0.05)
      for (let a of [-1, 1])
        box(stage, iron, x + a * (w / 2 - 0.066), h / 2, z + d / 2 - 0.06, 0.09, h - 0.06, 0.11)
      box(stage, trim, x, h - 0.142, z, w + 0.015, 0.06, d)
      box(stage, teal, x, h - 0.074, z, w, 0.098, d, 0.022)
      for (let j = 0; j < 8; j++)
        box(deck, wood[j % 4], x, h - 0.012, z + d * ((j + 0.5) / 8 - 0.5), w, 0.024, d / 8 - 0.005)
      box(stage, brass, x, h - 0.064, z + d / 2, w, 0.024, 0.02)
      sign(
        scene,
        x,
        h - 0.424,
        z + d / 2 - 0.02,
        0.73,
        0.174,
        type === 'bell' ? 'B E L L' : type === 'awning' && x < 1 ? 'P O S T' : 'P A R C E L S',
      )
    }
    shade(scene, x, z, w * 1.62)
  }
  // High station bell, curved lip and swinging clapper.
  const bell = group(scene, 3.23, 2.98, 0.05)
  cyl(bell, brass, 0, -0.18, 0, 0.097, 0.265, 0.19, 36)
  oval(bell, brass, 0, -0.066, 0, 0.114, 0.09, 0.114)
  cyl(bell, brass, 0, -0.322, 0, 0.198, 0.046, 0.22, 36)
  cyl(bell, iron, 0, -0.374, 0, 0.012, 0.12)
  oval(bell, brass, 0, -0.433, 0, 0.049)
  cyl(bell, trim, 0, -0.533, 0, 0.013, 0.18)
  mesh(bell, new T.TorusGeometry(0.059, 0.014, 8, 20), brass, 0, -0.653, 0)
  box(stage, teal, 3.22, 1.53, -0.874, 0.133, 3.13, 0.14)
  box(stage, teal, 3.22, 3.08, -0.439, 0.15, 0.133, 1.23)
  box(stage, brass, 3.22, 3.08, 0.124, 0.165, 0.14, 0.05)
  box(stage, teal, 3.22, 2.82, -0.55, 0.083, 0.78, 0.077).rotation.x = 0.93
  for (const x of [4.05, 7.67]) {
    prop(scene, 'post', x - 1.9, 0, -1.825)
    for (const dx of [-0.23, 0.23]) {
      prop(scene, 'lantern', x + dx - 1.67, 0, -1.825)
      glow(scene, x + dx, 1.71, -1.228, 0.83)
    }
  }
  sign(scene, 6.61, 1.43, -1.23, 1.93, 0.488, 'L A R C H')
  for (let x of [5.82, 7.4]) box(stage, teal, x, 0.704, -1.295, 0.066, 1.405, 0.07)
  const chalk = group(scene)
  for (let j = 0; j < 45; j++) {
    let a = (j / 45) * PI * 2
    box(
      chalk,
      0xf8cc79,
      5.22 + 0.5 * cos(a),
      0.005,
      -0.68 + 0.43 * sin(a),
      0.047,
      0.004,
      0.023,
    ).rotation.y = -a - PI / 2
  }
  // Avoid fully lit gaps between the baggage and the planks.
  for (let [x, z, w, d, h, type] of platforms) {
    if (type === 'bench') continue
    const contact = shade(scene, x, z, w * 2.45)
    contact.scale.y = d * 2.2
    contact.material.opacity = 0.74
    if (type === 'awning' || type === 'bell') {
      for (let k = 0; k < 5; k++)
        for (let side of [-1, 1])
          box(
            stage,
            0x693520,
            x + side * (w / 2 - 0.051),
            h * 0.5,
            z + (k - 2) * 0.244,
            0.04,
            h - 0.21,
            0.018,
          )
      for (let side of [-1, 1])
        for (let yy of [0.127, h - 0.23])
          oval(stage, brass, x + side * (w / 2 - 0.066), yy, z + d / 2, 0.019, 0.019, 0.009)
    }
  }
  const boostMark = group(scene, -1.55, 0.009, 0.42)
  const rim = new T.MeshBasicMaterial({ color: 0xffce70, side: T.DoubleSide })
  const circle = mesh(boostMark, new T.RingGeometry(0.3, 0.323, 48), rim)
  circle.rotation.x = -PI / 2
  circle.castShadow = circle.receiveShadow = false
  merge(stage, true)
  merge(chalk, false)
  const windowLight = add(scene, new T.PointLight(0xffb575, 0, 3.2, 1.65), 5.24, 1.31, -1.85)
  const train = group(scene)
  for (let j = 0; j < 3; j++) prop(train, 'coach', -18.45 * j, 0, 0)
  prop(train, 'engine')
  train.visible = false
  const leaf = prop(new T.Group(), 'maple').children[0].geometry.clone().center(),
    pile = group(scene)
  const colors = [0xff7334, 0xe44219, 0xffbf59, 0xcd3c16, 0xff9862].map(
    (c) => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide }),
  )
  for (let i = 0; i < 360; i++) {
    const x = rnd() * 16 - 8,
      z = (rnd() - 0.5) * 3.22
    let o = mesh(pile, leaf, pick(colors), x, 0.011, z)
    o.scale.setScalar(0.54 + rnd() * 0.92)
    o.rotation.y = rnd() * PI
  }
  merge(pile, false)
  const leaves = Array.from({ length: 94 }, () => {
    const o = mesh(scene, leaf, pick(colors))
    o.castShadow = false
    o.scale.setScalar(0.72 + rnd() * 0.46)
    return [o, rnd() * 26 - 13, rnd() * 8, rnd() * 7 - 5, 0.45 + rnd()]
  })
  return {
    timeOfDay(x, dusk, rain = 0, winter = 0, aurora = 0, t = 0, gale = 0) {
      horizon(dusk, x, rain, winter, aurora, t, gale)
      skyLight.color.lerpColors(daySky, nightSky, dusk)
      skyLight.groundColor.lerpColors(dayFloor, nightFloor, dusk)
      skyLight.intensity = 1.24 - 0.2 * dusk + 0.48 * winter
      sun.color.lerpColors(daylight, sunset, clamp(dusk * 2)).lerp(moon, clamp((dusk - 0.5) * 2))
      sun.intensity = 3.08 - 0.71 * dusk - 1.02 * rain
      fill.intensity = 1.04 - 0.42 * dusk
      // Track the journey in shadow-map texel steps to keep stationary edges still.
      const centre = Math.round(Math.max(0, x - 5) * 100) / 100
      sun.position.x = 6.5 + centre
      sun.target.position.x = centre
    },
    shutter,
    boostMark,
    chalk,
    bell,
    train,
    weather(t, pass) {
      windowLight.intensity =
        pass < 0
          ? 0
          : clamp((pass - 1.58) * 2) *
            clamp((6.7 - pass) * 3) *
            (1.74 + 0.26 * sin((2 * PI * pass * 13.2) / 0.96))
      for (const [o, x, y, z, v] of leaves) {
        o.position.set(
          ((x + 13 + t * v * 0.48) % 26) - 13 + 0.27 * sin(t * 2 * v + y),
          ((y + 10000 - t * v * 0.37) % 8) - 0.2 + 0.13 * cos(t * 2.2 * v + x),
          z + 0.44 * sin(t * v + x),
        )
        o.rotation.set(0.93 * sin(t * 3 * v + x), x + t * v, 0.72 * cos(t * 3 * v + y))
      }
    },
  }
}
