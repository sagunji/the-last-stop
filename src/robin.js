import * as T from 'three'
import { group, vec, sin, PI } from './art.js'
import { clamp } from './physics.js'
import { geometry, skeleton } from './rig.js'
import data from '../assets/robin.json'
import bytes from '../assets/robin.bin'

const body = geometry(bytes, data.body, true)
for (const [i, [start, layer]] of data.groups.entries()) {
  body.addGroup(start, (data.groups[i + 1]?.[0] ?? body.index.count) - start, layer)
}
const materials = [
  new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.09, roughness: 0.43 }),
  new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.44, roughness: 0.32 }),
  new T.MeshBasicMaterial({ color: new T.Color(4.3, 2.5, 0.85), vertexColors: true }),
]
const keys = new Int16Array(bytes.buffer, data.offset)
const stride = data.bones.length * 4

// The cap mesh is anchored at Arthur's head pivot. Keep the feet planted
// across the two weather sets even while he turns to look at Pip.
export function perch(scene, cap) {
  return scene.worldToLocal(cap.localToWorld(vec(0, 0.72, 0.056)))
}

export function robin(scene) {
  const o = group(scene)
  const model = new T.SkinnedMesh(body, materials)
  o.add(model)
  model.castShadow = model.receiveShadow = true
  model.boundingSphere = new T.Sphere(vec(), 0.68)
  const { bones, joints } = skeleton(model, data.bones)
  const light = group(bones.Lamp, 0, 0.119, -0.016)
  const from = new T.Quaternion(),
    to = new T.Quaternion()
  function animate(t, fly, glow, peck = 0, land = 0) {
    // Fold into the resting pose as the feet meet a perch. The outer feathers
    // have their own delayed stroke, sampled from Blender along with the wrists.
    const frame = (t * data.fps) % data.cycle
    const i = Math.floor(frame),
      u = frame - i
    const a = (1 + i) * stride,
      b = (1 + ((i + 1) % data.cycle)) * stride
    const air = clamp(fly * 1.6)
    for (let j = 0; j < joints.length; j++) {
      const { bone } = joints[j],
        k = 4 * j
      from
        .fromArray(keys, a + k)
        .normalize()
        .slerp(to.fromArray(keys, b + k).normalize(), u)
      bone.quaternion.fromArray(keys, k).normalize().slerp(from, air)
    }
    const flap = sin((2 * PI * frame) / data.cycle)
    bones.Breast.position.y = 0.13 + 0.006 * sin(4 * t) + air * 0.013 * flap - 0.023 * land
    bones.Breast.rotateX(0.32 * peck + 0.05 * land)
    bones.Head.rotateX(0.071 * sin(3.1 * t) + 0.35 * peck + 0.16 * land)
    bones.Head.rotateY(0.22 * sin(2.35 * t) * (1 - peck))
    bones.Head.rotateZ(0.144 * sin(4.1 * t) * (1 - air))
    bones.Lamp.rotateZ(0.09 * sin(5.7 * t) + 0.14 * flap * air)
    bones.Tail.rotateX(0.094 * sin(t * 5.1) + land * 0.22)
    bones.Beak.rotateX(peck * 0.29 + land * 0.22)
    const blink = 1 - 0.93 * Math.pow(Math.max(0, Math.cos(t * 2.02 + 1)), 155)
    bones['Eye.R'].scale.y = bones['Eye.L'].scale.y = blink
    light.getWorldPosition(glow.position)
    scene.worldToLocal(glow.position)
  }
  return { o, animate }
}
