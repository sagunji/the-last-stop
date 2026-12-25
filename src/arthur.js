import * as T from 'three'
import { group, box, oval, cyl, mesh, iron, brass, sin, cos, PI } from './art.js'
import { clamp } from './physics.js'
export function cap(parent) {
  const navy = 0x184354,
    deep = 0x102b39,
    hat = group(parent)
  cyl(hat, deep, 0, 0.238, 0, 0.269, 0.097, 0.255, 44)
  cyl(hat, brass, 0, 0.212, 0, 0.26, 0.016, 0.26, 44)
  cyl(hat, navy, 0, 0.318, 0, 0.322, 0.087, 0.259, 48)
  oval(hat, navy, 0, 0.358, 0, 0.322, 0.054, 0.322)
  oval(hat, brass, 0, 0.295, 0.304, 0.056, 0.051, 0.016)
  oval(hat, deep, 0, 0.296, 0.319, 0.029, 0.029, 0.008)
  oval(hat, iron, 0, 0.191, 0.216, 0.255, 0.025, 0.164)
  return hat
}
export function arthur(scene) {
  const root = group(scene),
    coat = group(root, 0, 0.56, 0),
    head = group(coat, 0, 0.74, 0)
  const navy = 0x184354,
    deep = 0x102b39,
    skin = 0xf1a375,
    nose = 0xe48162,
    hair = 0xfff2d8
  const limbs = []
  // Rounded wool coat, piping, peaked cap and watch chain.
  oval(coat, navy, 0, 0.24, 0, 0.3, 0.42, 0.226)
  cyl(coat, navy, 0, 0.205, 0, 0.231, 0.48, 0.299, 40).scale.z = 0.79
  cyl(coat, deep, 0, -0.027, 0, 0.297, 0.035, 0.301, 40).scale.z = 0.8
  oval(coat, 0xffe9bd, 0, 0.51, 0.148, 0.135, 0.154, 0.062)
  oval(coat, 0xb7332b, 0, 0.455, 0.218, 0.04, 0.108, 0.02)
  for (let k = 0; k < 4; k++) oval(coat, brass, 0, 0.334 - 0.095 * k, 0.219, 0.021, 0.021, 0.009)
  for (let j = 0; j < 14; j++)
    oval(coat, brass, 0.045 + j * 0.012, 0.197 - 0.066 * sin((j * PI) / 13), 0.227 - j * 0.003, 0.008)
  oval(head, skin, 0, 0.049, 0.012, 0.235, 0.26, 0.212)
  oval(head, hair, 0, 0.108, -0.057, 0.253, 0.232, 0.192)
  oval(head, nose, 0, 0.022, 0.221, 0.067, 0.054, 0.06)
  oval(head, 0x652f2c, 0, -0.062, 0.202, 0.057, 0.027, 0.012)
  const hat = cap(head)
  box(head, brass, 0, 0.06, 0.244, 0.058, 0.008, 0.009)
  for (const d of [-1, 1]) {
    oval(head, skin, 0.221 * d, 0.032, 0, 0.063, 0.071, 0.046)
    oval(head, hair, 0.209 * d, 0.108, -0.006, 0.052, 0.095, 0.094)
    oval(head, 0xee8f72, 0.119 * d, -0.002, 0.167, 0.06, 0.039, 0.032)
    const eye = oval(head, 0x271923, 0.085 * d, 0.075, 0.211, 0.018, 0.028, 0.013)
    oval(head, 0xffffff, 0.085 * d + 0.003, 0.086, 0.224, 0.005)
    oval(head, hair, 0.084 * d, 0.147, 0.187, 0.073, 0.023, 0.027).rotation.z = d * 0.11
    mesh(head, new T.TorusGeometry(0.07, 0.006, 8, 32), brass, 0.094 * d, 0.061, 0.235)
    box(head, brass, d * 0.192, 0.062, 0.12, 0.008, 0.01, 0.25).rotation.y = -d * 0.28
    oval(head, hair, 0.067 * d, -0.027, 0.234, 0.099, 0.046, 0.053).rotation.z = -d * 0.29
    box(coat, deep, 0.114 * d, 0.446, 0.179, 0.106, 0.246, 0.055, 0.02).rotation.z = -d * 0.54
    box(coat, deep, 0.18 * d, 0.102, 0.177, 0.119, 0.048, 0.04, 0.012)
    const leg = group(root, 0.125 * d, 0.59, 0)
    cyl(leg, deep, 0, -0.243, 0, 0.104, 0.505, 0.087)
    oval(leg, 0x402523, 0, -0.505, 0.04, 0.112, 0.087, 0.174)
    box(leg, 0x20191d, 0, -0.565, 0.043, 0.216, 0.05, 0.318, 0.02)
    const arm = group(coat, 0.233 * d, 0.464, 0),
      elbow = group(arm, 0, -0.275, 0)
    oval(arm, navy, 0, -0.109, 0, 0.091, 0.196, 0.101)
    cyl(elbow, navy, 0, -0.119, 0, 0.088, 0.261, 0.069)
    oval(elbow, navy, 0, 0, 0, 0.089)
    cyl(elbow, brass, 0, -0.213, 0, 0.075, 0.023, 0.074)
    cyl(elbow, hair, 0, -0.253, 0, 0.07, 0.037)
    const hand = group(elbow, 0, -0.285, 0)
    oval(hand, skin, 0, -0.04, 0, 0.072, 0.086, 0.055)
    oval(hand, skin, -d * 0.063, -0.036, 0.02, 0.033, 0.062, 0.03).rotation.z = -d * 0.56
    for (let j = -1; j <= 1; j++)
      oval(hand, skin, j * 0.041, -0.093, 0, 0.028, 0.06 - 0.008 * Math.abs(j), 0.044)
    limbs.push({ d, arm, elbow, leg, eye, hand })
  }
  let gait = 0
  return {
    root,
    hat,
    animate(t, dt, pace, greeting, boost, look, turn, both) {
      gait += pace * dt * 9
      const crouch = clamp(boost)
      const wave = clamp(Math.min(greeting * 4, (2 - greeting) * 3))
      coat.position.y = 0.56 + 0.009 * sin(t * 2.7) + pace * 0.028 * Math.abs(cos(gait)) - 0.32 * crouch
      coat.rotation.x = 0.04 + crouch * 0.42 + wave * 0.034 * sin(t * 10)
      head.rotation.set(
        look - 0.42 * crouch + 0.018 * sin(t * 2.2),
        turn,
        0.04 * sin(2 * t) + 0.08 * wave,
      )
      for (const { d, eye, leg, arm, elbow, hand } of limbs) {
        const stride = d * sin(gait) * pace,
          w = d === -1 || both ? wave : 0
        eye.scale.y = 0.028 * (1 - 0.94 * Math.pow(Math.max(0, cos(t * 1.6)), 140))
        leg.rotation.x = -stride * 0.39
        leg.scale.y = 1 - 0.35 * crouch
        leg.position.y = 0.59 * leg.scale.y
        arm.rotation.set(
          0.37 * stride - 0.14 - 1.02 * crouch - 0.28 * w,
          0,
          d * (0.19 + 0.93 * w - 0.14 * crouch),
        )
        elbow.rotation.set(
          -0.19 - 0.59 * crouch - 0.23 * w,
          0,
          d * (w * (1.7 + 0.34 * sin(12 * t)) - 0.53 * crouch),
        )
        hand.rotation.x = -0.12 - crouch * 0.35
      }
    },
  }
}
