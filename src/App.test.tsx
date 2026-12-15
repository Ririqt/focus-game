import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { APP_NAME } from './config'
import { IDLE_SESSION, sessionReducer } from './session'
import { loadSession } from './storage'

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
    Reflect.deleteProperty(document, 'hidden')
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
    // Nobody tapped a dewdrop: looking away does not win the bloom.
    expect(status()).toBe('Drill complete. No bloom: too many dewdrops got away.')
    expect(plant()).toBe('Plant: bud')
    fireEvent.click(screen.getByRole('button', { name: 'Back to start' }))
    expect(document.activeElement).toBe(start())
  })

  const button = (name: string) => screen.queryByRole('button', { name })

  it('blooms when the dewdrops are caught and the baits left alone', () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(start())
    for (let second = 0; second < 305; second++) {
      pass(1000)
      const drop = button('Catch dewdrop')
      if (drop) fireEvent.click(drop)
    }
    expect(status()).toBe('Drill complete. Your plant bloomed.')
    expect(plant()).toBe('Plant: bloom')
  })

  it('freezes the clock for a stalled timer, and "Fix" dims the plant until relit', () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(start())
    const timer = screen.getByRole('timer')
    for (let i = 0; i < 1200 && !button('Timer stuck? Fix'); i++) pass(250)
    const frozen = timer.textContent
    pass(2000)
    expect(timer.textContent).toBe(frozen)
    expect(document.activeElement).toBe(timer)

    fireEvent.click(button('Timer stuck? Fix')!)
    expect(plant()).toContain('dimmed')
    expect(timer.textContent).not.toBe(frozen)
    pass(300)
    fireEvent.click(button('Relight the plant')!)
    expect(plant()).not.toContain('dimmed')
  })

  function hide(hidden: boolean) {
    Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
  }

  it('pauses while the page is hidden, and charges on return', () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(start())
    pass(15_000)
    hide(true)
    pass(30_000)
    expect(status()).toBe('Stay with it.')
    hide(false)
    expect(status()).toBe('Your plant dimmed.')
    expect(screen.getByRole('timer').textContent).toBe('4:45')
  })

  // A drill saved `awayMs` ago, 10 seconds after it started.
  function savedDrill(awayMs: number) {
    const then = Date.now() - awayMs
    const start = { type: 'start' as const, now: then - 10_000, durationMs: 300_000, id: 'a', seed: 7 }
    const drill = sessionReducer(IDLE_SESSION, start)
    return sessionReducer({ ...drill, lastSeenAt: then }, { type: 'tick', now: then })
  }

  it('carries on a saved drill, and keeps saving it', async () => {
    vi.useFakeTimers()
    render(<App saved={savedDrill(1000)} />)
    expect(status()).toBe('Stay with it.')
    pass(1000)
    expect((await loadSession())?.lastSeenAt).toBe(Date.now())
    fireEvent.click(screen.getByRole('button', { name: 'Quit' }))
    expect(await loadSession()).toBeNull()
  })

  it('says so when a saved drill was left too long', () => {
    render(<App saved={savedDrill(120_000)} />)
    expect(status()).toContain('abandoned')
    expect(document.activeElement).toBe(start())
  })

  it('waits until a page restored in the background is shown', () => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    render(<App saved={savedDrill(120_000)} />)
    expect(status()).toBe('Stay with it.')
    hide(false)
    expect(status()).toContain('abandoned')
  })

  it('quits from the warm-up', () => {
    render(<App />)
    fireEvent.click(start())
    fireEvent.click(screen.getByRole('button', { name: 'Quit' }))
    expect(document.activeElement).toBe(start())
  })
})
