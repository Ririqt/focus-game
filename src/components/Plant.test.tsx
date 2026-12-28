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
    const parts = ['seed', 'stem', 'leaf', 'bud', 'petal']
    const drawn = [0, 0.2, 0.5, 0.8, 1].map((growth) => {
      const { container } = render(<Plant growth={growth} seed={7} />)
      return parts.map((part) => container.querySelectorAll(`[data-part=${part}]`).length)
    })
    expect(drawn).toEqual([
      // seed, stem, leaves, bud, petals
      [1, 0, 0, 0, 0],
      [0, 1, 2, 0, 0],
      [0, 1, 5, 0, 0],
      [0, 1, 8, 1, 0],
      [0, 1, 8, 0, 8],
    ])
  })

  it('looks different at every step of health, and says so', () => {
    const drawn = (['healthy', 'thirsty', 'wilting', 'dead'] as const).map((health) => {
      const { container } = render(<Plant growth={0.5} seed={7} health={health} />)
      return container.querySelector('[role=img]')!
    })
    expect(drawn.map((plant) => plant.getAttribute('aria-label'))).toEqual([
      'Plant: sapling',
      'Plant: sapling, thirsty',
      'Plant: sapling, wilting',
      'Plant: sapling, dead',
    ])
    expect(new Set(drawn.map((plant) => plant.innerHTML)).size).toBe(4)
  })
})
