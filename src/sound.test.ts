import { describe, expect, it } from 'vitest'
import { brownNoise } from './sound'

const step = (out: number) => ((out / 3.5 + 0.02) / 1.02) * 3.5

describe('brown noise loop', () => {
  it('follows the recurrence, round the seam too', () => {
    // With white noise held at 1 the wave is easy to follow by hand.
    const loop = brownNoise(1000, 100, () => 1)
    expect(loop).toHaveLength(1000)
    expect(loop[101]).toBeCloseTo(step(loop[100]), 5)
    expect(loop[0]).toBeCloseTo(step(loop[999]), 5)
  })
})
