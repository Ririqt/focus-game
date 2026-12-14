import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Plant } from './Plant'

const markup = (seed: number) => render(<Plant growth={0.5} seed={seed} />).container.innerHTML

describe('Plant', () => {
  it('draws one seed the same way every time, and another seed differently', () => {
    expect(markup(7)).toBe(markup(7))
    expect(markup(7)).not.toBe(markup(8))
  })
})
