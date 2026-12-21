import { describe, expect, it } from 'vitest'
import {
  classify,
  DEFAULT_THRESHOLDS,
  eyeGaze,
  headPose,
  NEW_TALLY,
  overRule,
  track,
  type Verdict,
} from './gaze'

const rad = (deg: number) => (deg * Math.PI) / 180

// MediaPipe's 4x4 is column-major: data[col * 4 + row].
function matrix(yawDeg: number, pitchDeg: number): number[] {
  const [cy, sy, cx, sx] = [Math.cos(rad(yawDeg)), Math.sin(rad(yawDeg)), Math.cos(rad(pitchDeg)), Math.sin(rad(pitchDeg))]
  const r = [
    [cy, sy * sx, sy * cx],
    [0, cx, -sx],
    [-sy, cy * sx, cy * cx],
  ]
  const data = new Array(16).fill(0)
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) data[col * 4 + row] = r[row][col]
  data[15] = 1
  return data
}

const shapes = (scores: Record<string, number>) =>
  Object.entries(scores).map(([categoryName, score]) => ({ categoryName, score }))

describe('headPose', () => {
  it('reads yaw and pitch back from a rotation', () => {
    const pose = headPose(matrix(30, -15))
    expect(pose.yaw).toBeCloseTo(30)
    expect(pose.pitch).toBeCloseTo(-15)
  })

  it('reads a face square to the camera as zero', () => {
    expect(headPose(matrix(0, 0))).toEqual({ yaw: 0, pitch: 0 })
  })
})

describe('eyeGaze', () => {
  it('pairs one eye looking out with the other looking in', () => {
    const gaze = eyeGaze(shapes({ eyeLookOutLeft: 0.8, eyeLookInRight: 0.6, eyeLookDownLeft: 0.2, eyeLookDownRight: 0.4 }))
    expect(gaze.side).toBeCloseTo(0.7)
    expect(gaze.down).toBeCloseTo(0.3)
  })

  it('reads missing blendshapes as zero', () => {
    expect(eyeGaze([])).toEqual({ side: 0, down: 0 })
  })
})

describe('classify', () => {
  const straight = { yaw: 2, pitch: -3, side: 0.1, down: 0.2 }

  it('says no-face without a reading', () => {
    expect(classify(null, DEFAULT_THRESHOLDS)).toBe('no-face')
  })

  it('says looking when head and eyes are inside the thresholds', () => {
    expect(classify(straight, DEFAULT_THRESHOLDS)).toBe('looking')
  })

  it('says away when the head turns past the yaw threshold either way', () => {
    expect(classify({ ...straight, yaw: 40 }, DEFAULT_THRESHOLDS)).toBe('away')
    expect(classify({ ...straight, yaw: -40 }, DEFAULT_THRESHOLDS)).toBe('away')
  })

  it('says away when the head tips past the pitch threshold', () => {
    expect(classify({ ...straight, pitch: -35 }, DEFAULT_THRESHOLDS)).toBe('away')
  })

  it('says away when only the eyes look aside or down', () => {
    expect(classify({ ...straight, side: 0.8 }, DEFAULT_THRESHOLDS)).toBe('away')
    expect(classify({ ...straight, down: 0.8 }, DEFAULT_THRESHOLDS)).toBe('away')
  })
})

describe('track', () => {
  const run = (steps: [Verdict, number][]) => steps.reduce((t, [v, now]) => track(t, v, now), NEW_TALLY)

  it('counts frames, looking frames and each time it goes away', () => {
    const t = run([['looking', 0], ['away', 100], ['away', 200], ['looking', 300], ['no-face', 400], ['away', 500]])
    expect(t.frames).toBe(6)
    expect(t.looking).toBe(2)
    expect(t.aways).toBe(2)
  })

  it('keeps when the away began and clears it on looking', () => {
    const away = run([['looking', 0], ['away', 1000], ['no-face', 3000]])
    expect(away.awaySince).toBe(1000)
    expect(track(away, 'looking', 4000).awaySince).toBeNull()
  })

  it('counts an away at the very first frame', () => {
    expect(run([['away', 0]]).aways).toBe(1)
  })

  it('passes the rule only once the away has lasted that long', () => {
    const away = run([['away', 1000]])
    expect(overRule(away, 5999, 5000)).toBe(false)
    expect(overRule(away, 6000, 5000)).toBe(true)
    expect(overRule(NEW_TALLY, 99_999, 5000)).toBe(false)
  })
})
