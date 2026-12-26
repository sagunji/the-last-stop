import * as T from 'three'
import { vec } from './art.js'

// Packed in tools/rig_mesh.py. Two weights cover the tailored sleeves and
// trouser knees, while the other pieces move rigidly with their parent bones.
export function geometry(bytes, [offset, n, count], skinned) {
  const geo = new T.BufferGeometry()
  const shorts = new Int16Array(bytes.buffer, offset, n * 8)
  const signed = new Int8Array(bytes.buffer, offset, n * 16)
  const positions = new T.BufferAttribute(new Float32Array(3 * n), 3)
  const normals = new T.BufferAttribute(new Int8Array(3 * n), 3, true)
  const colors = new T.BufferAttribute(new Float32Array(3 * n), 3)
  const indices = new T.BufferAttribute(new Uint8Array(4 * n), 4)
  const weights = new T.BufferAttribute(new Uint8Array(4 * n), 4, true)
  for (let i = 0; i < n; i++) {
    const j = i * 16
    for (let k = 0; k < 3; k++) {
      positions.array[3 * i + k] = shorts[8 * i + k] / 16384
      normals.array[3 * i + k] = signed[j + 6 + k]
      colors.array[3 * i + k] = (bytes[offset + j + 9 + k] / 255) ** 2.2
    }
    if (skinned) {
      const weight = bytes[offset + j + 14] / 255
      indices.setXY(i, bytes[offset + j + 12], bytes[offset + j + 13])
      weights.setXY(i, weight, 1 - weight)
    }
  }
  geo.setAttribute('position', positions)
  geo.setAttribute('normal', normals)
  geo.setAttribute('color', colors)
  if (skinned) {
    geo.setAttribute('skinIndex', indices)
    geo.setAttribute('skinWeight', weights)
  }
  geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer, offset + 16 * n, count), 1))
  return geo
}

export function skeleton(model, layout) {
  const bones = {},
    rest = {}
  const joints = layout.map(([name, parent, x, y, z]) => {
    const bone = (bones[name] = new T.Bone())
    bone.name = name
    rest[name] = vec(x, y, z)
    bone.position.copy(rest[name])
    if (parent) bone.position.sub(rest[parent])
    ;(bones[parent] ?? model).add(bone)
    return { name, bone, position: bone.position.clone() }
  })
  model.updateMatrixWorld(true)
  model.bind(new T.Skeleton(joints.map((j) => j.bone)))
  return { bones, rest, joints }
}
