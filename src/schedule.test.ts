// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { climbStep, CUE_MS, dewdrops, FIRST_CLIMB, schedule, type Climb } from './schedule'

const LENGTHS = [300_000, 420_000, 600_000]

describe('schedule', () => {
  it('keeps every drill within the rules, whatever the seed', () => {
    for (const durationMs of LENGTHS) {
      for (let seed = 0; seed < 200; seed++) {
        const cues = schedule(seed, durationMs)
        const gaps = cues.map((cue, i) => cue.at - (cues[i - 1]?.at ?? 0))
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(20_000)
        expect(cues.at(-1)!.at + CUE_MS).toBeLessThanOrEqual(durationMs)

        const of = (kind: string) => cues.filter((cue) => cue.kind === kind)
        const [harvest, ...more] = of('earlyHarvest')
        expect(more).toEqual([])
        expect(harvest.at / durationMs).toBeGreaterThanOrEqual(0.83)
        expect(harvest.at / durationMs).toBeLessThanOrEqual(0.87)
        expect(of('stalledTimer').length).toBeGreaterThan(0)
      }
    }
  })

  it('uses every kind of bait, without moving any of them', () => {
    const kinds = new Set<string>()
    let times = 0
    for (let seed = 0; seed < 200; seed++) {
      for (const durationMs of LENGTHS) {
        for (const { at, kind } of schedule(seed, durationMs)) {
          kinds.add(kind)
          times = (times * 31 + at + Number(kind === 'earlyHarvest')) | 0
        }
      }
    }
    expect([...kinds].sort()).toEqual(
      ['earlyHarvest', 'halfSentence', 'stalledTimer', 'typo', 'vanishingSeed'],
    )
    // Taken from the schedule before the last three kinds were added.
    expect(times).toBe(-812176832)
  })

  it('gives one seed the same drill every time', () => {
    expect(schedule(7, 300_000)).toEqual(schedule(7, 300_000))
    expect(schedule(7, 300_000)).not.toEqual(schedule(8, 300_000))
  })
})

// Taps every dewdrop as it comes, so later ones are placed after a catch.
function catchAll(seed: number, durationMs: number, climb: Climb = FIRST_CLIMB) {
  const caught: number[] = []
  for (let more = true; more; ) {
    const at = dewdrops(seed, durationMs, climb, caught).ats.find((at) => !caught.includes(at))
    more = at !== undefined && caught.push(at) > 0
  }
  return caught
}

describe('climb', () => {
  it('follows the example in the design', () => {
    const second = climbStep(FIRST_CLIMB, 16, true)
    expect(second).toEqual([[1, 20], [21, 46]])
    expect(climbStep(second, 30, true)).toEqual([[1, 20], [21, 46], [47, 70]])
    expect(climbStep(second, 30, false)).toEqual(FIRST_CLIMB)
    expect(climbStep(FIRST_CLIMB, 5, false)).toEqual(FIRST_CLIMB)
  })

  it('places dewdrops after the last one leaves, clear of baits and the end', () => {
    for (const durationMs of LENGTHS) {
      for (let seed = 0; seed < 200; seed++) {
        const baits = schedule(seed, durationMs).map((cue) => cue.at)
        const missed = dewdrops(seed, durationMs, FIRST_CLIMB, []).ats
        const caught = catchAll(seed, durationMs)
        for (const ats of [missed, caught]) {
          expect(ats.at(-1)! + CUE_MS).toBeLessThanOrEqual(durationMs)
          for (const at of ats) expect(baits.every((b) => Math.abs(b - at) >= CUE_MS)).toBe(true)
        }
        // A wait a bait pushed on is left out: only the drawn waits follow the climb.
        const waits = (ats: number[]) =>
          ats.map((at, i) => (baits.includes(at - CUE_MS) ? NaN : at - (i && ats[i - 1] + CUE_MS)))
        const drawn = waits(missed).filter((wait) => !isNaN(wait))
        expect(Math.min(...drawn)).toBeGreaterThanOrEqual(1000)
        expect(Math.max(...drawn)).toBeLessThanOrEqual(20_000)
        const climbing = waits(caught)
        expect(climbing.every((wait, i) => !(wait <= climbing[i - 1]))).toBe(true)
        expect(dewdrops(seed, durationMs, FIRST_CLIMB, caught).climb).toHaveLength(caught.length + 1)
      }
    }
  })

  it('replays the same drill from the seed and the catches', () => {
    const caught = catchAll(7, 300_000)
    expect(dewdrops(7, 300_000, FIRST_CLIMB, caught)).toEqual(dewdrops(7, 300_000, FIRST_CLIMB, caught))
    expect(dewdrops(7, 300_000, FIRST_CLIMB, caught).ats).toEqual(caught)
  })

  it('starts a drill where the last one left off', () => {
    const high: Climb = [[1, 20], [21, 46], [47, 70]]
    expect(dewdrops(7, 600_000, high, []).ats[0]).toBeGreaterThanOrEqual(47_000)
    expect(dewdrops(7, 600_000, high, []).climb).not.toEqual(high)
  })
})
