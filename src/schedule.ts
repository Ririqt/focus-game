export const CUE_MS = 8000
// Two seconds, and the quarter it can take to be drawn.
export const QUICK_MS = 2250
const GAP_MIN = 20_000
const GAP_MAX = 75_000

export interface Cue {
  at: number // focused milliseconds since the warm-up ended
  kind: 'earlyHarvest' | OtherKind
}

const OTHERS = ['stalledTimer', 'vanishingSeed', 'halfSentence', 'typo'] as const
type OtherKind = (typeof OTHERS)[number]

// A small seeded generator (mulberry32), so one session always plays out the same way.
export function random(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Kinds have random numbers of their own, so a seed keeps the bait times it always had.
// One bait is always a stalled timer; the rest are any kind, never twice in a row.
function kindsOf(seed: number, count: number) {
  const next = random(seed ^ 0xba17)
  const stalled = Math.floor(next() * count)
  const kinds: OtherKind[] = []
  for (let i = 0; i < count; i++) {
    const options = OTHERS.filter(
      (kind) => kind !== kinds[i - 1] && !(i === stalled - 1 && kind === 'stalledTimer'),
    )
    kinds.push(i === stalled ? 'stalledTimer' : options[Math.floor(next() * options.length)])
  }
  return kinds
}

export function schedule(seed: number, durationMs: number): Cue[] {
  const next = random(seed ^ 0x5eed)
  const gap = (max = GAP_MAX) => Math.round(GAP_MIN + next() * (max - GAP_MIN))
  const harvest = Math.round(durationMs * (0.83 + next() * 0.04))

  // Walk back from the harvest, so no gap around it falls outside the range.
  const times: number[] = []
  for (let t = harvest; t > GAP_MAX; times.unshift(t)) t -= gap(Math.min(GAP_MAX, t - GAP_MIN))
  for (let t = harvest + gap(); t <= durationMs - CUE_MS; t += gap()) times.push(t)

  // Each pair once held one dewdrop and one bait, in random order. The dewdrop slots now
  // stay empty, so a seed keeps the bait times it always had.
  let dewFirst = true
  const ats = times.filter((_, i) => {
    if (i % 2 === 0) dewFirst = next() < 0.5
    return (i % 2 === 0) !== dewFirst
  })
  const kinds = kindsOf(seed, ats.length)
  const cues = ats.map((at, i): Cue => ({ at, kind: kinds[i] }))
  return [...cues, { at: harvest, kind: 'earlyHarvest' as const }].sort((a, b) => a.at - b.at)
}

// The dewdrop level: a stack of wait ranges in whole seconds, lowest step first.
// See docs/superpowers/specs/2026-12-18-dewdrop-climb-design.md.
export type Climb = [number, number][]
export const FIRST_CLIMB: Climb = [[1, 20]]

// A catch adds a range from the last wait, 10 s wider than the one before, and only above
// its top. A miss goes back to the range below; the first range is the floor.
export function climbStep(climb: Climb, wait: number, caught: boolean): Climb {
  if (!caught) return climb.length > 1 ? climb.slice(0, -1) : climb
  return [...climb, [climb.at(-1)![1] + 1, wait + 10 * climb.length + 20]]
}

// Each wait starts when the last dewdrop leaves, and depends only on dewdrops already gone,
// so the seed and the catches replay a drill. Returns the times and the level left behind.
export function dewdrops(seed: number, durationMs: number, climb: Climb, caught: number[]) {
  const next = random(seed ^ 0xd3d0)
  const baits = schedule(seed, durationMs)
  const ats: number[] = []
  for (let after = 0; ; after = ats.at(-1)! + CUE_MS) {
    const [low, high] = climb.at(-1)!
    const wait = low + Math.floor(next() * (high - low + 1))
    // One cue at a time: wait for a bait that would share the screen. Baits are 20 s apart.
    const bait = baits.find((cue) => Math.abs(cue.at - (after + wait * 1000)) < CUE_MS)
    const at = bait ? bait.at + CUE_MS : after + wait * 1000
    if (at + CUE_MS > durationMs) return { ats, climb }
    ats.push(at)
    climb = climbStep(climb, wait, caught.includes(at))
  }
}
