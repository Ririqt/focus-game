import { expect, it } from 'vitest'
import { CUE_MS, dewdrops, FIRST_CLIMB, QUICK_MS } from './schedule'
import { bestAfter, scoreOf } from './score'
import { activeDewdrop, IDLE_SESSION, sessionReducer, type GameSession } from './session'

const drill = (seed = 7): GameSession => ({
  ...IDLE_SESSION,
  phase: 'focused',
  durationMs: 300_000,
  startedAt: 0,
  endsAt: 305_000,
  lastSeenAt: 305_000,
  seed,
})

// Plays a drill to its end and catches the dewdrops that are wanted.
function play(wanted: (index: number) => boolean, seed?: number) {
  const session = drill(seed)
  const caught: number[] = []
  for (let i = 0; ; i++) {
    const at = dewdrops(session.seed, 300_000, FIRST_CLIMB, caught).ats[i]
    if (at === undefined) return { ...session, caught }
    if (wanted(i)) caught.push(at)
  }
}

it('gives a point for every second waited, twice that when quick, and 5 more for each in a row', () => {
  const slow = play((i) => i < 3)
  const [a, b, c] = slow.caught
  const waits = [a, b - a - CUE_MS, c - b - CUE_MS].map((ms) => Math.round(ms / 1000))
  const sum = waits[0] + waits[1] + waits[2]
  expect(scoreOf(slow).total).toBe(sum + 5 + 10)
  expect(scoreOf({ ...slow, quick: [b] }).total).toBe(sum + waits[1] + 5 + 10)
})

it('starts the row again after a miss, but only once the dewdrop has gone', () => {
  const two = play((i) => i < 2)
  const third = dewdrops(7, 300_000, FIRST_CLIMB, two.caught).ats[2]
  const at = (elapsed: number) => scoreOf({ ...two, lastSeenAt: 5000 + elapsed })
  expect(at(third + CUE_MS - 1)).toMatchObject({ row: 2, last: { at: two.caught[1] } })
  expect(at(third + CUE_MS).row).toBe(0)
  expect(scoreOf(play((i) => i !== 1)).row).toBeGreaterThan(0)
  expect(scoreOf(play(() => false))).toEqual({ total: 0, row: 0, last: undefined })
})

it('never pays to miss dewdrops on purpose', () => {
  const average = (wanted: (index: number) => boolean) => {
    let sum = 0
    for (let seed = 0; seed < 200; seed++) sum += scoreOf(play(wanted, seed * 7919)).total
    return sum / 200
  }
  const all = average(() => true)
  for (const every of [2, 3, 4]) expect(all).toBeGreaterThan(1.2 * average((i) => i % every !== every - 1))
})

it('calls a catch quick within about two seconds', () => {
  const at = dewdrops(7, 300_000, FIRST_CLIMB, []).ats[0]
  const catchAt = (ms: number) => {
    const shown = { ...drill(), lastSeenAt: 5000 + at }
    expect(activeDewdrop(shown)).toEqual({ at })
    return sessionReducer(shown, { type: 'catch', now: 5000 + at + ms })
  }
  expect(catchAt(QUICK_MS)).toMatchObject({ caught: [at], quick: [at] })
  expect(catchAt(QUICK_MS + 1)).toMatchObject({ caught: [at], quick: [] })
})

it('keeps the best of each drill length', () => {
  const done = play(() => true)
  const { total } = scoreOf(done)
  expect(bestAfter({ 7: 12 }, done)).toEqual({ 5: total, 7: 12 })
  expect(bestAfter({ 5: total + 1 }, done)).toEqual({ 5: total + 1 })
})
