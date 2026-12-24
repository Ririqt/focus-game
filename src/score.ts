import { CUE_MS } from './schedule'
import { dewdropsOf, elapsedMs, type GameSession } from './session'

// Each dewdrop is worth the seconds you waited for it. A flat price would reward missing some
// on purpose: the waits grow with every catch, so a careless player is shown more of them.
const ROW_BONUS = 5
const ROW_MAX = 5

export interface Points {
  at: number // which dewdrop
  points: number
  quick: boolean
}

export function scoreOf(session: GameSession) {
  const { caught, quick } = session
  const elapsed = elapsedMs(session)
  let total = 0
  let row = 0
  let before = 0 // when the wait began
  let last: Points | undefined
  for (const at of dewdropsOf(session).ats) {
    if (caught.includes(at)) {
      const fast = quick.includes(at)
      const waited = Math.round((at - before) / 1000)
      const points = waited * (fast ? 2 : 1) + ROW_BONUS * Math.min(row, ROW_MAX)
      total += points
      row += 1
      last = { at, points, quick: fast }
    } else if (elapsed < at + CUE_MS) break // still there, or still to come
    else row = 0
    before = at + CUE_MS
  }
  return { total, row, last }
}

// The best score of each drill length, in minutes: a longer drill has more to win.
export type Best = Record<string, number>

export function bestAfter(best: Best, session: GameSession): Best {
  const minutes = session.durationMs / 60_000
  return { ...best, [minutes]: Math.max(best[minutes] ?? 0, scoreOf(session).total) }
}
