import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Plant } from './Plant'

const markup = (seed: number) => render(<Plant growth={0.5} seed={seed} />).container.innerHTML

describe('Plant', () => {
  it('draws one seed the same way every time, and another seed differently', () => {
    expect(markup(7)).toBe(markup(7))
    expect(markup(7)).not.toBe(markup(8))
  })

  it('draws the parts that belong to each stage', () => {
    const parts = ['.fill-amber-600', '.stroke-emerald-600', '.fill-emerald-500', '.fill-rose-400', '.fill-rose-300']
    const drawn = [0, 0.2, 0.5, 0.8, 1].map((growth) => {
      const { container } = render(<Plant growth={growth} seed={7} />)
      return parts.map((part) => container.querySelectorAll(part).length)
    })
    expect(drawn).toEqual([
      // seed, stem, leaves, bud, petals
      [1, 0, 0, 0, 0],
      [0, 1, 2, 0, 0],
      [0, 1, 4, 0, 0],
      [0, 1, 6, 1, 0],
      [0, 1, 6, 0, 6],
    ])
  })
})
