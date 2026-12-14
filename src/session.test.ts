// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  formatClock,
  IDLE_SESSION,
  plantStage,
  remainingMs,
  sessionReducer,
  warmupRemainingMs,
  type SessionAction,
} from './session'

const start: SessionAction = { type: 'start', now: 1000, durationMs: 300_000, id: 'a', seed: 7 }
const warming = sessionReducer(IDLE_SESSION, start)
const tick = (now: number, from = warming) => sessionReducer(from, { type: 'tick', now })

describe('sessionReducer', () => {
  it('starts warming with stored timestamps', () => {
    expect(warming).toMatchObject({ phase: 'warming', startedAt: 1000, endsAt: 306_000 })
    expect(warming).toMatchObject({ id: 'a', seed: 7, resilience: 100, growth: 0 })
  })

  it('is focused from the 5 second mark', () => {
    expect(tick(5999).phase).toBe('warming')
    expect(tick(6000).phase).toBe('focused')
  })

  it('completes at endsAt', () => {
    const focused = tick(6000)
    expect(tick(305_999, focused).phase).toBe('focused')
    expect(tick(306_000, focused).phase).toBe('completed')
  })

  it('completes on one late tick, as after a sleeping tab', () => {
    expect(tick(999_999).phase).toBe('completed')
  })

  it('quits to idle from any running or finished phase', () => {
    for (const session of [warming, tick(6000), tick(306_000)]) {
      expect(sessionReducer(session, { type: 'quit' })).toBe(IDLE_SESSION)
    }
  })

  it('ignores a second start, and ticks while idle', () => {
    expect(sessionReducer(warming, { ...start, id: 'b' })).toBe(warming)
    expect(tick(6000, IDLE_SESSION)).toBe(IDLE_SESSION)
  })

  it('never shows more than the chosen length if the clock moves back', () => {
    expect(remainingMs(tick(0))).toBe(300_000)
    expect(warmupRemainingMs(tick(0))).toBe(5000)
  })
})

describe('growth', () => {
  it('follows the focused time, not the warm-up', () => {
    expect(tick(5999).growth).toBe(0)
    expect(tick(156_000).growth).toBe(0.5)
  })

  it('is full after one late tick', () => {
    expect(tick(999_999).growth).toBe(1)
  })

  it('reads the time left, so a pushed-back end does not count as growth', () => {
    const resumed = { ...tick(6000), endsAt: 366_000 }
    expect(tick(216_000, resumed).growth).toBe(0.5)
  })

  it('never goes down if the clock moves back', () => {
    expect(tick(6000, tick(156_000)).growth).toBe(0.5)
  })

  it('names five stages, with bloom only when full', () => {
    const at = [0, 0.099, 0.1, 0.349, 0.35, 0.649, 0.65, 0.85, 0.999, 1]
    expect(at.map(plantStage)).toEqual(
      'seed seed sprout sprout sapling sapling bud bud bud bloom'.split(' '),
    )
  })
})

describe('formatClock', () => {
  it('rounds seconds up so a running drill never reads 0:00', () => {
    expect([300_000, 61_000, 1, 0].map(formatClock)).toEqual(['5:00', '1:01', '0:01', '0:00'])
  })
})
