import { expect, it } from 'vitest'
import { isLooking } from './gaze'

// A face turned by whole degrees, in MediaPipe's column-by-column 4x4 matrix.
function face(yaw: number, pitch: number, eyes: Record<string, number> = {}) {
  const [y, p] = [yaw, pitch].map((degrees) => (degrees * Math.PI) / 180)
  const data = Array(16).fill(0)
  data[2] = -Math.sin(y)
  data[6] = Math.cos(y) * Math.sin(p)
  data[10] = Math.cos(y) * Math.cos(p)
  const categories = Object.entries(eyes).map(([categoryName, score]) => ({ categoryName, score }))
  return { facialTransformationMatrixes: [{ data }], faceBlendshapes: [{ categories }] }
}
const both = (one: string, other: string, score: number) => ({ [one]: score, [other]: score })

it.each([
  ['a straight face', face(0, 0), true],
  ['a small turn and tilt', face(24, -19), true],
  ['a head turned left', face(-26, 0), false],
  ['a head turned right', face(26, 0), false],
  ['a head tilted down', face(0, 21), false],
  ['a head tilted up', face(0, -21), false],
  ['eyes a little aside', face(0, 0, both('eyeLookOutLeft', 'eyeLookInRight', 0.5)), true],
  ['eyes to the left', face(0, 0, both('eyeLookOutLeft', 'eyeLookInRight', 0.6)), false],
  ['eyes to the right', face(0, 0, both('eyeLookOutRight', 'eyeLookInLeft', 0.6)), false],
  // Crossed eyes: each looks in, so neither side is where the gaze goes.
  ['eyes on something close', face(0, 0, both('eyeLookInLeft', 'eyeLookInRight', 0.9)), true],
  ['eyes a little down', face(0, 0, both('eyeLookDownLeft', 'eyeLookDownRight', 0.55)), true],
  ['eyes down', face(0, 0, both('eyeLookDownLeft', 'eyeLookDownRight', 0.6)), false],
  ['no face', { facialTransformationMatrixes: [], faceBlendshapes: [] }, false],
])('reads %s', (_, result, looking) => expect(isLooking(result)).toBe(looking))
