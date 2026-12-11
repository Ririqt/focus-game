import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name })
const start = () => screen.getByRole('button', { name: 'Start' })

describe('idle screen', () => {
  it('shows the name and three lengths with 5 minutes chosen', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Bait Block' })).toBeTruthy()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(radio('5 min').checked).toBe(true)
  })

  it('starts the default length when nothing is touched', async () => {
    render(<App />)
    await userEvent.click(start())
    expect(screen.getByRole('status').textContent).toContain('5 minute drill')
  })

  it('starts the chosen length', async () => {
    render(<App />)
    await userEvent.click(radio('10 min'))
    await userEvent.click(start())
    expect(screen.getByRole('status').textContent).toContain('10 minute drill')
  })

  it('works with the keyboard only', async () => {
    render(<App />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}{Enter}')
    expect(screen.getByRole('status').textContent).toContain('7 minute drill')
  })
})
