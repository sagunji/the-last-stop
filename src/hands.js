import { Vector3, Quaternion, Matrix4 } from 'three'
import { clamp } from './physics.js'

const ease = (u) => clamp(u) ** 2 * (3 - 2 * clamp(u))
const { sin, cos, PI } = Math
const fingers = ['Index', 'Middle', 'Ring', 'Little']

// Solve in the chest's local space. The elbow pole stays outboard on each
// side so that the sleeves can bend without the wrists leaving the cuffs.
export function handRig(bones, d) {
  const side = d === 1 ? '.L' : '.R'
  const arm = bones['Arm' + side],
    forearm = bones['Forearm' + side],
    palm = bones['Palm' + side]
  const upper = forearm.position.length(),
    lower = palm.position.length()
  const target = new Vector3(),
    elbow = new Vector3(),
    pole = new Vector3()
  const axis = new Vector3(),
    rest = new Vector3(),
    bend = new Vector3()
  const shoulderQ = new Quaternion(),
    elbowQ = new Quaternion(),
    handQ = new Quaternion()
  const undo = new Quaternion(),
    basis = new Matrix4()
  const across = new Vector3(),
    down = new Vector3(),
    thumb = new Vector3()
  function reach(amount) {
    axis.subVectors(target, arm.position)
    const length = clamp(axis.length(), Math.abs(upper - lower) + 0.001, upper + lower - 0.001)
    axis.normalize()
    const along = (length * length + upper * upper - lower * lower) / (2 * length)
    bend.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize()
    elbow
      .copy(axis)
      .multiplyScalar(along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along)))
    shoulderQ.setFromUnitVectors(rest.copy(forearm.position).normalize(), elbow.normalize())
    undo.copy(shoulderQ).invert()
    axis.multiplyScalar(length).addScaledVector(elbow, -upper).applyQuaternion(undo).normalize()
    elbowQ.setFromUnitVectors(rest.copy(palm.position).normalize(), axis)
    // A palm normal and a fingertip direction specify the wrist's roll too.
    thumb.crossVectors(across, down).normalize()
    across.crossVectors(down, thumb).normalize()
    handQ.setFromRotationMatrix(basis.makeBasis(across, down, thumb))
    handQ.premultiply(undo).premultiply(undo.copy(elbowQ).invert())
    arm.quaternion.slerp(shoulderQ, amount)
    forearm.quaternion.slerp(elbowQ, amount)
    palm.quaternion.slerp(handQ, amount)
  }
  const limbs = [arm, forearm, palm]
  const previous = limbs.map(() => new Quaternion())
  let initialized = false
  return (step, time, raised, crouch, catching, dt) => {
    arm.rotation.set(0.37 * step - 0.09 - 0.22 * crouch, 0, d * (0.054 - 0.06 * crouch))
    forearm.rotation.set(-0.18 - 0.23 * crouch - 0.13 * Math.max(0, -step), 0, -d * 0.055)
    palm.rotation.set(-0.075 - 0.068 * step, 0, -d * 0.05)
    const support = ease((crouch - 0.24) / 0.57)
    if (support) {
      // Cup both hands at the soles of Pip's boots. The mill catch is a
      // little farther from Arthur's chest than the boost at the post.
      target.set(d * 0.091, catching ? 0.041 : -0.004, catching ? 0.655 : 0.572)
      undo.copy(bones.Chest.quaternion).invert()
      target.applyQuaternion(undo)
      pole.set(d * 0.26, -0.48, -0.21)
      across.set(0.17, -d, 0).applyQuaternion(undo)
      down
        .set(0.074 * d, -0.069, -1)
        .normalize()
        .applyQuaternion(undo)
      reach(support)
    }
    const phase = (2 * PI * (time - 0.46)) / 0.64
    const swing = sin(phase) * ease((time - 0.25) / 0.31) * (1 - ease((time - 1.39) / 0.32))
    if (raised > 0) {
      // The elbow leads a small arc. The hand follows just behind it.
      const lag = sin(phase - 0.67) * ease((time - 0.32) / 0.27) * (1 - ease((time - 1.39) / 0.34))
      target.set(d * (0.489 + 0.054 * swing), 0.666 + 0.013 * cos(phase * 2), 0.28 + 0.024 * swing)
      pole.set(d * 0.48, -0.39, -0.095)
      const tilt = 0.047 + 0.26 * lag
      down.set(-d * sin(tilt), -cos(tilt), -0.075).normalize()
      across.set(0.31, 0, -d)
      reach(raised)
    }
    // A second wave or an early puzzle exit may reset the gesture clock
    // in mid-arc. Limit each joint's travel, independent of display rate.
    for (let j = 0; j < limbs.length; j++) {
      const next = limbs[j].quaternion
      if (initialized) next.copy(previous[j].rotateTowards(next, dt * 6.1))
      else previous[j].copy(next)
    }
    initialized = true
    for (const [i, name] of fingers.entries()) {
      const open = raised * ease((time - 0.1 - 0.018 * i) / 0.28)
      const curl = (0.13 + 0.043 * i + 0.04 * step) * (1 - open) + support * 0.06
      bones[name + side].rotation.set((i - 1.5) * 0.081 * open, 0, -d * curl)
      bones[name + '.tip' + side].rotation.z = -d * (curl * 1.14 + 0.04 * open)
    }
    bones['Thumb' + side].rotation.set(-0.32 * raised, -d * 0.13 * support, d * 0.07 * raised)
  }
}
export const greetingWeight = (time) => ease(time / 0.48) * (1 - ease((time - 1.48) / 0.49))
