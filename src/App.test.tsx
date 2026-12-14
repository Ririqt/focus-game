import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { APP_NAME } from './config'

const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name })
const start = () => screen.getByRole('button', { name: 'Start' })

describe('idle screen', () => {
  it('shows the name and three lengths with 5 minutes chosen', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: APP_NAME })).toBeTruthy()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(radio('5 min').checked).toBe(true)
  })

  it('starts the default length when nothing is touched', async () => {
    render(<App />)
    await userEvent.click(start())
    expect(screen.getByRole('status').textContent).toBe('Get ready. 5 minute drill.')
  })

  it('starts the chosen length', async () => {
    render(<App />)
    await userEvent.click(radio('10 min'))
    await userEvent.click(start())
    expect(screen.getByRole('status').textContent).toBe('Get ready. 10 minute drill.')
  })

  it('works with the keyboard only', async () => {
    render(<App />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}{Enter}')
    expect(screen.getByRole('status').textContent).toBe('Get ready. 7 minute drill.')
  })
})

describe('drill countdown', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  const status = () => screen.getByRole('status').textContent
  const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
  const plant = () => screen.getByRole('img').getAttribute('aria-label')

  it('warms up, counts down, completes and returns to Start', () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(start())
    const timer = screen.getByRole('timer')
    expect(document.activeElement).toBe(timer)
    expect(timer.textContent).toBe('5')

    pass(5000)
    expect(status()).toBe('Stay with it.')
    expect(timer.textContent).toBe('5:00')
    expect(plant()).toBe('Plant: seed')
    pass(1000)
    expect(timer.textContent).toBe('4:59')

    pass(149_000)
    expect(plant()).toBe('Plant: sapling')
    pass(150_000)
    expect(status()).toBe('Drill complete.')
    expect(plant()).toBe('Plant: bloom')
    fireEvent.click(screen.getByRole('button', { name: 'Back to start' }))
    expect(document.activeElement).toBe(start())
  })

  it('quits from the warm-up', () => {
    render(<App />)
    fireEvent.click(start())
    fireEvent.click(screen.getByRole('button', { name: 'Quit' }))
    expect(document.activeElement).toBe(start())
  })
})
