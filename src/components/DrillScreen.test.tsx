import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { dewdrops, FIRST_CLIMB } from '../schedule'
import { IDLE_SESSION, sessionReducer, type BaitKind, type GameSession } from '../session'
import { NO_STREAK } from '../streak'
import { DrillScreen } from './DrillScreen'

const start = { type: 'start', now: 0, durationMs: 300_000, id: 'a', seed: 7, climb: FIRST_CLIMB } as const
const drill = sessionReducer(IDLE_SESSION, start)

// One second into a bait of this kind.
const showing = (kind: BaitKind, lastSeenAt = 61_000): GameSession => ({
  ...drill,
  phase: 'baiting',
  lastSeenAt,
  baits: [{ id: '1', kind, shownAt: 60_000, expiresAt: 68_000, outcome: 'pending' }],
})
const dispatch = vi.fn()
const screenOf = (session: GameSession) => (
  <DrillScreen session={session} streak={NO_STREAK} best={{ 5: 40 }} dispatch={dispatch} onQuit={() => {}} />
)
const icon = () => document.querySelector('link')!.getAttribute('href')

beforeEach(() => {
  dispatch.mockReset()
  document.title = 'Game'
  document.head.innerHTML += '<link rel="icon" href="/favicon.svg" />'
})

it.each([
  ['earlyHarvest', /Collect bloom/],
  ['stalledTimer', /Timer stuck\? Fix/],
  ['vanishingSeed', /Rare seed, gone in 7/],
  ['halfSentence', /unusual because\.\.\..*Read more/],
  ['typo', /Fix the typo/],
] as const)('offers a button for %s', (kind, name) => {
  render(screenOf(showing(kind)))
  fireEvent.click(screen.getByRole('button', { name }))
  expect(dispatch).toHaveBeenCalledWith({ type: 'bait', now: expect.any(Number) })
})

it('misspells its own message for the typo, and only then', () => {
  const { rerender } = render(screenOf(showing('typo')))
  expect(screen.getByRole('status').textContent).toBe('Stay wiht it.')
  rerender(screenOf({ ...drill, phase: 'focused', lastSeenAt: 6000 }))
  expect(screen.getByRole('status').textContent).toBe('Stay with it.')
})

it('says what missed dewdrops do to the plant', () => {
  const { ats } = dewdrops(7, 300_000, FIRST_CLIMB, [])
  const after = (gone: number) => screenOf({ ...drill, phase: 'focused', lastSeenAt: 5000 + ats[gone - 1] + 8000 })
  const { rerender } = render(after(1))
  expect(screen.getByRole('status').textContent).toMatch(/thirsty/)
  rerender(after(2))
  expect(screen.getByRole('status').textContent).toMatch(/wilting/)
  rerender(after(3))
  expect(screen.getByRole('status').textContent).toMatch(/died of thirst/)
  expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/dead/)
})

it('counts the seed down on one and the same button', () => {
  const { rerender } = render(screenOf(showing('vanishingSeed')))
  const button = screen.getByRole('button', { name: /gone in 7/ })
  rerender(screenOf(showing('vanishingSeed', 66_500)))
  expect(screen.getByRole('button', { name: /gone in 2/ })).toBe(button)
})

it('changes the tab along with a bait, and puts it back, also when you quit', () => {
  const { rerender, unmount } = render(screenOf(showing('vanishingSeed')))
  expect([document.title, icon()]).toEqual(['(1) Rare seed', 'favicon-dot.svg'])
  rerender(screenOf(showing('stalledTimer')))
  expect([document.title, icon()]).toEqual(['Game', '/favicon.svg'])
  rerender(screenOf(showing('halfSentence')))
  expect(document.title).toBe('(1) About your focus')
  unmount()
  expect([document.title, icon()]).toEqual(['Game', '/favicon.svg'])
})

it('keeps the keyboard on the timer after a tap, when the button goes away', () => {
  render(screenOf(showing('stalledTimer')))
  const button = screen.getByRole('button', { name: /Fix/ })
  button.focus()
  fireEvent.click(button)
  expect(document.activeElement).toBe(screen.getByRole('timer'))
})

it('shows the score, the row and what the last dewdrop was worth', () => {
  const [at] = dewdrops(7, 300_000, FIRST_CLIMB, []).ats
  const points = Math.round(at / 1000)
  const playing = { ...drill, phase: 'focused', lastSeenAt: 5000 + at + 1000 } as const
  const { rerender } = render(screenOf(playing))
  expect(screen.getByText('Dewdrop score: 0')).toBeTruthy()
  rerender(screenOf({ ...playing, caught: [at], quick: [at] }))
  expect(screen.getByText(`Dewdrop score: ${2 * points}`)).toBeTruthy()
  expect(screen.getByText(`+${2 * points}`)).toBeTruthy()
  expect(screen.getByText('Quick! x2')).toBeTruthy()
  // Gone once the dewdrop would have been.
  rerender(screenOf({ ...playing, caught: [at], quick: [at], lastSeenAt: 5000 + at + 8000 }))
  expect(screen.queryByText(`+${2 * points}`)).toBeNull()
})

it('ends with the score, next to the best so far', () => {
  const [at] = dewdrops(7, 300_000, FIRST_CLIMB, []).ats
  const over = { ...drill, phase: 'completed', lastSeenAt: 305_000 } as const
  const { rerender } = render(screenOf(over))
  expect(screen.getByText('Dewdrop score: 0')).toBeTruthy()
  expect(screen.getByText('Best for 5 minutes: 40')).toBeTruthy()
  rerender(
    <DrillScreen
      session={{ ...over, caught: [at] }}
      streak={NO_STREAK}
      best={{ 7: 900 }}
      dispatch={dispatch}
      onQuit={() => {}}
    />,
  )
  expect(screen.getByText('New best for 5 minutes!')).toBeTruthy()
})
