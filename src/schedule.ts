export const CUE_MS = 8000
const GAP_MIN = 20_000
const GAP_MAX = 75_000

export interface Cue {
  at: number // focused milliseconds since the warm-up ended
  kind: 'dewdrop' | 'earlyHarvest' | 'stalledTimer'
}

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

export function schedule(seed: number, durationMs: number): Cue[] {
  const next = random(seed ^ 0x5eed)
  const gap = (max = GAP_MAX) => Math.round(GAP_MIN + next() * (max - GAP_MIN))
  const harvest = Math.round(durationMs * (0.83 + next() * 0.04))

  // Walk back from the harvest, so no gap around it falls outside the range.
  const times: number[] = []
  for (let t = harvest; t > GAP_MAX; times.unshift(t)) t -= gap(Math.min(GAP_MAX, t - GAP_MIN))
  for (let t = harvest + gap(); t <= durationMs - CUE_MS; t += gap()) times.push(t)

  // Each pair holds one dewdrop and one bait, in random order.
  let dewFirst = true
  const cues = times.map((at, i): Cue => {
    if (i % 2 === 0) dewFirst = next() < 0.5
    return { at, kind: (i % 2 === 0) === dewFirst ? 'dewdrop' : 'stalledTimer' }
  })
  return [...cues, { at: harvest, kind: 'earlyHarvest' as const }].sort((a, b) => a.at - b.at)
}
