import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StrictMode } from 'react'
import App from './App'
import { APP_NAME } from './config'
import { FIRST_CLIMB } from './schedule'
import { IDLE_SESSION, sessionReducer } from './session'
import { loadBest, loadClimb, loadMuted, loadNoise, loadSession, loadStreak } from './storage'
import { NO_STREAK, recordDrill } from './streak'

const slider = () => screen.getByRole<HTMLInputElement>('slider', { name: 'Drill length' })
const typed = () => screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Minutes' })
const start = () => screen.getByRole('button', { name: 'Start' })

describe('idle screen', () => {
  it('shows the name and a slider from 5 to 15 minutes, at 5', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: APP_NAME })).toBeTruthy()
    expect([slider().min, slider().max, slider().value]).toEqual(['5', '15', '5'])
    expect(typed().value).toBe('5')
  })

  it('starts the default length when nothing is touched', async () => {
    render(<App />)
    await userEvent.click(start())
    expect(screen.getByRole('status').textContent).toBe('Get ready. 5 minute drill.')
  })

  it('starts the chosen length', async () => {
    render(<App />)
    fireEvent.change(slider(), { target: { value: '12' } })
    expect(typed().value).toBe('12')
    await userEvent.click(start())
    expect(screen.getByRole('status').textContent).toBe('Get ready. 12 minute drill.')
  })

  it('takes a typed length past the end of the slider', async () => {
    render(<App />)
    await userEvent.clear(typed())
    await userEvent.type(typed(), '40{Enter}')
    expect(screen.getByRole('status').textContent).toBe('Get ready. 40 minute drill.')
  })

  it.each(['4', '181', '7.5', ''])('does not start with "%s" minutes', async (minutes) => {
    render(<App />)
    fireEvent.change(typed(), { target: { value: minutes } })
    await userEvent.click(start())
    expect(start()).toBeTruthy()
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
    expect(plant()).toMatch(/, dead$/)
    pass(150_000)
    // Nobody tapped a dewdrop: looking away does not win the bloom.
    expect(status()).toBe('Drill complete. No bloom: your plant died of thirst.')
    expect(plant()).toMatch(/, dead$/)
    fireEvent.click(screen.getByRole('button', { name: 'Back to start' }))
    expect(document.activeElement).toBe(start())
  })

  const button = (name: string) => screen.queryByRole('button', { name })

  it('blooms when the dewdrops are caught and the baits left alone, and climbs', async () => {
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
    expect((await loadClimb()).length).toBeGreaterThan(2)
    const { 5: best } = await loadBest()
    expect(best).toBeGreaterThan(200)
    expect(screen.getByText(`Dewdrop score: ${best}`)).toBeTruthy()
    expect(screen.getByText('New best for 5 minutes!')).toBeTruthy()
    // The next drill starts higher: no dewdrop in its first 20 seconds.
    fireEvent.click(button('Back to start')!)
    expect(screen.getByText(`Best for 5 minutes: ${best}`)).toBeTruthy()
    fireEvent.click(start())
    for (let second = 0; second < 26; second++, pass(1000)) expect(button('Catch dewdrop')).toBeNull()
  })

  it('starts a drill at the saved dewdrop level', () => {
    vi.useFakeTimers()
    render(<App climb={[[1, 20], [21, 46], [47, 70]]} />)
    fireEvent.click(start())
    for (let second = 0; second < 51; second++, pass(1000)) {
      expect(button('Catch dewdrop')).toBeNull()
    }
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
    const start = { type: 'start' as const, now: then - 10_000, durationMs: 300_000, id: 'a' }
    const drill = sessionReducer(IDLE_SESSION, { ...start, seed: 7, climb: FIRST_CLIMB })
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

  // The async clock lets the streak be read back after the drill ends.
  const finish = () => act(() => vi.advanceTimersByTimeAsync(306_000))
  const summary = () => screen.queryByRole('heading', { name: 'Round summary' })

  it('sums up a finished drill and counts it once', async () => {
    vi.useFakeTimers()
    render(<App />, { wrapper: StrictMode })
    fireEvent.click(start())
    expect(summary()).toBeNull()
    for (let i = 0; i < 1200 && !button('Timer stuck? Fix'); i++) pass(250)
    pass(300)
    fireEvent.click(button('Timer stuck? Fix')!)
    await finish()
    expect(summary()).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^Baits clicked: 1 of [1-9]$/),
      expect.stringMatching(/^Dewdrops caught: 0 of [1-9]\d*$/),
      'Resilience: 80',
      'Day streak: 1. Best: 1.',
    ])
    expect(screen.getByText("What's your next real action?")).toBeTruthy()
    expect((await loadStreak()).totalSessions).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: 'Back to start' }))
    expect(screen.getByText('Day streak: 1. Best: 1.')).toBeTruthy()
  })

  it('counts neither a quit drill nor an abandoned one', async () => {
    vi.useFakeTimers()
    const view = render(<App />)
    fireEvent.click(start())
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    fireEvent.click(screen.getByRole('button', { name: 'Quit' }))
    view.unmount()
    render(<App saved={savedDrill(120_000)} />)
    expect(status()).toContain('abandoned')
    expect(await loadStreak()).toEqual(NO_STREAK)
    expect(await loadClimb()).toEqual(FIRST_CLIMB)
  })

  it('shows a saved streak on the start screen, and 0 once it has lapsed', () => {
    const daysAgo = (days: number) => recordDrill(NO_STREAK, Date.now() - days * 86_400_000)
    const view = render(<App streak={daysAgo(0)} />)
    expect(screen.getByText('Day streak: 1. Best: 1.')).toBeTruthy()
    view.unmount()
    render(<App streak={daysAgo(3)} />)
    expect(screen.getByText('Day streak: 0. Best: 1.')).toBeTruthy()
  })

  it('quits from the warm-up', () => {
    render(<App />)
    fireEvent.click(start())
    fireEvent.click(screen.getByRole('button', { name: 'Quit' }))
    expect(document.activeElement).toBe(start())
  })

  // jsdom has no Web Audio. This one only records what is made, started and stopped.
  describe('sound', () => {
    const sources: { loop: boolean; buffer?: { length: number }; on?: boolean; stopAt?: number }[] = []
    const tones: { frequency: { value: number }; at?: number }[] = []
    const gains: { value: number }[] = []
    const fades: { from: number; to: number; at: number }[] = []
    const node = { connect() {} }

    class FakeAudio {
      state = 'running'
      currentTime = 0
      sampleRate = 100
      destination = node
      createBuffer(channels: number, length: number) {
        return { length: length * channels, getChannelData: () => new Float32Array(length) }
      }
      createGain() {
        const gain = {
          value: 1,
          cancelScheduledValues() {},
          setValueAtTime: (value: number) => (gain.value = value),
          linearRampToValueAtTime(to: number, at: number) {
            fades.push({ from: gain.value, to, at })
            gain.value = to
          },
          exponentialRampToValueAtTime() {},
        }
        gains.push(gain)
        return { ...node, gain }
      }
      createBiquadFilter() {
        return { ...node, type: '', frequency: { value: 0 } }
      }
      createBufferSource() {
        const source = { ...node, loop: false, on: false, stopAt: 0, start: () => {}, stop: () => {} }
        const stop = (stopAt = 0) => Object.assign(source, { on: false, stopAt })
        Object.assign(source, { start: () => (source.on = true), stop })
        sources.push(source)
        return source
      }
      createOscillator() {
        const tone = { ...node, frequency: { value: 0 }, at: 0, start: () => {}, stop() {} }
        Object.assign(tone, { start: (at: number) => (tone.at = at) })
        tones.push(tone)
        return tone
      }
    }

    beforeEach(() => {
      sources.length = tones.length = gains.length = fades.length = 0
      vi.stubGlobal('AudioContext', FakeAudio)
      vi.useFakeTimers()
    })
    afterEach(() => void vi.unstubAllGlobals())

    const playing = () => sources.filter((source) => source.on)
    const mute = () => screen.getByRole('button', { name: 'Mute' })

    it('plays no noise unless it is switched on, but still the chime', async () => {
      render(<App />)
      const noise = screen.getByRole('switch', { name: 'Background noise' })
      expect(noise.getAttribute('aria-checked')).toBe('false')
      fireEvent.click(start())
      expect(playing()).toHaveLength(0)
      pass(306_000)
      expect(tones).toHaveLength(3)
      fireEvent.click(screen.getByRole('button', { name: 'Back to start' }))
      fireEvent.click(screen.getByRole('switch', { name: 'Background noise' }))
      expect(await loadNoise()).toBe(true)
      fireEvent.click(start())
      expect(playing()).toHaveLength(1)
    })

    it('loops the noise from Start, but not while hidden or after Quit', () => {
      render(<App noise />)
      expect(gains).toHaveLength(0)
      fireEvent.click(start())
      expect(playing()).toMatchObject([{ loop: true, buffer: { length: 1000 } }])
      hide(true)
      expect(playing()).toHaveLength(0)
      hide(false)
      expect(playing()).toHaveLength(1)
      fireEvent.click(screen.getByRole('button', { name: 'Quit' }))
      expect(playing()).toHaveLength(0)
    })

    it('never cuts the noise in or out, which would pop', () => {
      render(<App noise />)
      fireEvent.click(start())
      expect(fades).toEqual([{ from: 0, to: expect.any(Number), at: 2 }])
      const level = fades[0].to
      fireEvent.click(mute())
      fireEvent.click(mute())
      expect(fades.slice(1)).toEqual([{ from: 1, to: 0, at: 0.05 }, { from: 0, to: 1, at: 0.05 }])
      fireEvent.click(screen.getByRole('button', { name: 'Quit' }))
      expect(fades[3]).toEqual({ from: level, to: 0, at: 0.3 })
      expect(sources[0].stopAt).toBe(0.3)
    })

    it('swaps the noise for one chime when the drill completes', () => {
      render(<App noise />)
      fireEvent.click(start())
      pass(306_000)
      expect(playing()).toHaveLength(0)
      expect(tones.map((tone) => tone.frequency.value)).toEqual([523.25, 783.99, 1046.5])
      expect(tones.map((tone) => tone.at)).toEqual([0, 0.12, 0.24])
    })

    it('mutes everything, and starts the way it was remembered', async () => {
      render(<App noise muted />)
      expect(mute().getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(start())
      expect(gains[0].value).toBe(0)
      fireEvent.click(mute())
      expect(gains[0].value).toBe(1)
      expect(await loadMuted()).toBe(false)
      fireEvent.click(mute())
      expect(gains[0].value).toBe(0)
      expect(await loadMuted()).toBe(true)
    })

    it.each(['pointerDown', 'keyDown'] as const)('wakes a restored drill on %s', (press) => {
      render(<App noise saved={savedDrill(1000)} />)
      expect(playing()).toHaveLength(0)
      fireEvent[press](document.body)
      expect(playing()).toHaveLength(1)
    })
  })
})
