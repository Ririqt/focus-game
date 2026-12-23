import { AWAY } from './config'

// The part of MediaPipe's FaceLandmarkerResult that is read here.
interface FaceResult {
  facialTransformationMatrixes: { data: number[] }[]
  faceBlendshapes: { categories: { categoryName: string; score: number }[] }[]
}

const degrees = (radians: number) => (radians * 180) / Math.PI

// No face in view counts as away.
export function isLooking({ facialTransformationMatrixes, faceBlendshapes }: FaceResult) {
  const matrix = facialTransformationMatrixes[0]?.data
  const shapes = faceBlendshapes[0]?.categories
  if (!matrix || !shapes) return false
  // 4x4, stored column by column: matrix[column * 4 + row].
  const yaw = degrees(Math.asin(Math.max(-1, Math.min(1, -matrix[2]))))
  const pitch = degrees(Math.atan2(matrix[6], matrix[10]))
  const pair = (...names: string[]) =>
    names.reduce((sum, name) => sum + (shapes.find((s) => s.categoryName === name)?.score ?? 0), 0) / 2
  // Looking to one side turns one eye out and the other in.
  const left = pair('eyeLookOutLeft', 'eyeLookInRight')
  const right = pair('eyeLookOutRight', 'eyeLookInLeft')
  return (
    Math.abs(yaw) <= AWAY.yaw &&
    Math.abs(pitch) <= AWAY.pitch &&
    Math.max(left, right) <= AWAY.aside &&
    pair('eyeLookDownLeft', 'eyeLookDownRight') <= AWAY.down
  )
}
