import { Vector3, Quaternion, Euler } from 'three'
import { answerDuration } from './finale.js'
import { ease } from './outings.js'

// The elbow leads two unequal arcs. The soft mitten follows a few frames later.
const beats = [
  [0, 0],
  [0.31, 1],
  [0.73, -0.68],
  [1.11, 0.75],
  [1.51, -0.36],
  [1.84, 0],
]
function arc(t) {
  if (t <= 0) return 0
  for (let i = 1; i < beats.length; i++) {
    const [end, b] = beats[i]
    if (t <= end) {
      const [start, a] = beats[i - 1]
      return a + (b - a) * (0.5 - 0.5 * Math.cos((Math.PI * (t - start)) / (end - start)))
    }
  }
  return 0
}

export function greeting(s) {
  // The clock keeps running across a quick F press and the cut to the platform.
  if (s.stage === 'arrival') return s.arrival - 5
  if (s.stage === 'hello' || s.stage === 'offer' || s.stage === 'board') return s.atWindow
  return null
}

export function theoArm(shoulder, elbow, wrist) {
  const upper = elbow.position.clone().normalize()
  const direction = new Vector3()
  const rotation = new Euler()
  const forearm = new Quaternion(),
    palm = new Quaternion()
  return (s) => {
    const first = greeting(s)
    const time =
      first ?? (s.stage === 'answer' ? s.age : s.stage === 'farewell' ? answerDuration + s.age : -5)
    const start = first === null ? 1.94 : -0.78
    const end = first === null ? 9.43 : 2.62
    const raised = (delay) =>
      ease((time - start - delay) / 0.61) * (1 - ease((time - end - delay) / 0.74))
    const lift = raised(0),
      reach = raised(0.07),
      open = raised(0.135)
    const tap = (at) => ease((time - at + 0.17) / 0.17) * (1 - ease((time - at) / 0.17))
    const knock = first === null ? 0 : tap(0.34) + tap(0.71)
    const wave = (delay) =>
      first !== null
        ? arc(time - 0.88 - delay)
        : arc(time - 2.77 - delay) +
          0.74 * arc(time - 5.2 - delay) +
          0.93 * arc(time - answerDuration - 0.03 - delay)
    const lead = wave(0),
      sweep = wave(0.06),
      follow = wave(0.13)
    // Let the elbow relax as the little robot looks up, without dropping
    // the arm back to the sill between the reply and the departure.
    const settle = first === null ? ease((time - 4.2) / 0.69) * (1 - ease((time - 6.85) / 0.76)) : 0
    // Pose each segment in coat space. Keep the lengths and the bind offsets
    // of the exported sleeve, so rotation at the elbow cannot twist the cuff.
    direction.set(
      -0.101 - 0.096 * lift - 0.024 * lead,
      -0.194 + 0.078 * lift + 0.023 * lead - 0.04 * settle,
      0.118 + 0.021 * lift + 0.049 * knock,
    )
    shoulder.quaternion.setFromUnitVectors(upper, direction.normalize())
    forearm.setFromEuler(
      rotation.set(
        1.46 * (1 - reach) + 0.32 * knock + 0.12 * settle,
        0.28 * (1 - reach),
        0.135 * reach + 0.23 * sweep,
        'YXZ',
      ),
    )
    palm.setFromEuler(
      rotation.set(
        1.59 * (1 - open) + 0.37 * knock + 0.09 * settle,
        0.46 * (1 - open) - 0.06 * open + 0.075 * follow,
        0.035 * open + 0.4 * follow,
        'YXZ',
      ),
    )
    elbow.quaternion.copy(shoulder.quaternion).invert().multiply(forearm)
    wrist.quaternion.copy(forearm).invert().multiply(palm)
  }
}
