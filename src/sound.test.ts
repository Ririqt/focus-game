// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { brownNoise, createSound } from './sound'

const step = (out: number) => ((out / 3.5 + 0.02) / 1.02) * 3.5

describe('brown noise loop', () => {
  // With white noise held at 1 the wave is easy to follow by hand.
  const loop = brownNoise(1000, 100, () => 1)

  it('follows the recurrence', () => {
    expect(loop).toHaveLength(1000)
    expect(loop[101]).toBeCloseTo(step(loop[100]), 5)
  })

  it('has no seam: the first sample carries on from the last', () => {
    expect(loop[0]).toBeCloseTo(step(loop[999]), 5)
  })
})

describe('sound without Web Audio', () => {
  it('does nothing', () => {
    const sound = createSound()
    expect(() => {
      sound.setNoise(true)
      sound.unlock()
      sound.setMuted(true)
      sound.chime()
      sound.setNoise(false)
    }).not.toThrow()
  })
})
