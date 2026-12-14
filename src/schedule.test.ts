// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { CUE_MS, schedule } from './schedule'

describe('schedule', () => {
  it('keeps every drill within the rules, whatever the seed', () => {
    for (const durationMs of [300_000, 420_000, 600_000]) {
      for (let seed = 0; seed < 200; seed++) {
        const cues = schedule(seed, durationMs)
        const gaps = cues.map((cue, i) => cue.at - (cues[i - 1]?.at ?? 0))
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(20_000)
        expect(Math.max(...gaps)).toBeLessThanOrEqual(75_000)
        expect(cues.at(-1)!.at + CUE_MS).toBeLessThanOrEqual(durationMs)

        const of = (kind: string) => cues.filter((cue) => cue.kind === kind)
        const [harvest, ...more] = of('earlyHarvest')
        expect(more).toEqual([])
        expect(harvest.at / durationMs).toBeGreaterThanOrEqual(0.83)
        expect(harvest.at / durationMs).toBeLessThanOrEqual(0.87)
        expect(of('dewdrop').length).toBeGreaterThanOrEqual(of('stalledTimer').length - 1)
      }
    }
  })

  it('gives one seed the same drill every time', () => {
    expect(schedule(7, 300_000)).toEqual(schedule(7, 300_000))
    expect(schedule(7, 300_000)).not.toEqual(schedule(8, 300_000))
  })
})
