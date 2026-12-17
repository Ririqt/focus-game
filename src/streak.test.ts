// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { NO_STREAK, recordDrill, shownStreak } from './streak'

// Local time on purpose, so the days are right in any timezone.
const at = (day: number, hour = 12, minute = 0) => new Date(2026, 11, day, hour, minute).getTime()
const first = recordDrill(NO_STREAK, at(18))

describe('recordDrill', () => {
  it('starts a streak with the first drill', () => {
    expect(first).toEqual({ current: 1, best: 1, lastCompletedDay: '2026-12-18', totalSessions: 1 })
  })

  it('counts a second drill that day without lengthening the streak', () => {
    expect(recordDrill(first, at(18, 23))).toEqual({ ...first, totalSessions: 2 })
  })

  it('treats 23:59 and 00:01 as two days', () => {
    const late = recordDrill(NO_STREAK, at(18, 23, 59))
    expect(recordDrill(late, at(19, 0, 1))).toMatchObject({ current: 2, best: 2 })
  })

  it('starts again after a skipped day, and keeps the best', () => {
    const two = recordDrill(first, at(19))
    expect(recordDrill(two, at(21))).toMatchObject({ current: 1, best: 2, totalSessions: 3 })
  })

  it('carries on across a new year', () => {
    const eve = recordDrill(NO_STREAK, at(31))
    expect(recordDrill(eve, at(32))).toMatchObject({ current: 2, lastCompletedDay: '2027-01-01' })
  })

  it('keeps the streak when the last drill is dated after today', () => {
    expect(recordDrill(first, at(17))).toEqual({ ...first, totalSessions: 2 })
  })
})

describe('shownStreak', () => {
  it('holds today and tomorrow, then shows 0', () => {
    expect(shownStreak(first, at(18))).toBe(1)
    expect(shownStreak(first, at(19, 23, 59))).toBe(1)
    expect(shownStreak(first, at(20, 0, 0))).toBe(0)
    expect(shownStreak(NO_STREAK, at(18))).toBe(0)
  })
})
