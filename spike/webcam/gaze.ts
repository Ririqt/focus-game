// Throwaway webcam test: turns MediaPipe face output into looking / away / no-face.
export type Verdict = 'looking' | 'away' | 'no-face'
export type Reading = { yaw: number; pitch: number; side: number; down: number }
export type Thresholds = { yaw: number; pitch: number; side: number; down: number }
export type Blendshape = { categoryName: string; score: number }

export const DEFAULT_THRESHOLDS: Thresholds = { yaw: 25, pitch: 20, side: 0.5, down: 0.55 }

const deg = (r: number) => (r * 180) / Math.PI

// The facial transformation matrix is 4x4, column-major: data[col * 4 + row].
export function headPose(data: number[]): { yaw: number; pitch: number } {
  const r20 = data[2]
  const r21 = data[6]
  const r22 = data[10]
  return { yaw: deg(Math.asin(Math.max(-1, Math.min(1, -r20)))), pitch: deg(Math.atan2(r21, r22)) }
}

// Left/Right are the subject's own eyes. A glance to one side moves one eye out and the other in.
export function eyeGaze(shapes: Blendshape[]): { side: number; down: number } {
  const s = (name: string) => shapes.find((b) => b.categoryName === name)?.score ?? 0
  const toLeft = (s('eyeLookOutLeft') + s('eyeLookInRight')) / 2
  const toRight = (s('eyeLookOutRight') + s('eyeLookInLeft')) / 2
  return { side: Math.max(toLeft, toRight), down: (s('eyeLookDownLeft') + s('eyeLookDownRight')) / 2 }
}

export function classify(reading: Reading | null, t: Thresholds): Verdict {
  if (!reading) return 'no-face'
  const headAway = Math.abs(reading.yaw) > t.yaw || Math.abs(reading.pitch) > t.pitch
  const eyesAway = reading.side > t.side || reading.down > t.down
  return headAway || eyesAway ? 'away' : 'looking'
}

export type Tally = { frames: number; looking: number; aways: number; awaySince: number | null }
export const NEW_TALLY: Tally = { frames: 0, looking: 0, aways: 0, awaySince: null }

// No face counts as away, like leaving the seat.
export function track(t: Tally, verdict: Verdict, now: number): Tally {
  const looking = verdict === 'looking'
  const startsAway = !looking && t.awaySince === null
  return {
    frames: t.frames + 1,
    looking: t.looking + (looking ? 1 : 0),
    aways: t.aways + (startsAway ? 1 : 0),
    awaySince: looking ? null : startsAway ? now : t.awaySince,
  }
}

export function overRule(t: Tally, now: number, ruleMs: number): boolean {
  return t.awaySince !== null && now - t.awaySince >= ruleMs
}
