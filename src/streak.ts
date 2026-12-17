// The type is from the design spec, section 6. Days are local calendar days.
export interface DailyStreak {
  current: number
  best: number
  lastCompletedDay: string | null // local YYYY-MM-DD
  totalSessions: number
}

export const NO_STREAK: DailyStreak = {
  current: 0,
  best: 0,
  lastCompletedDay: null,
  totalSessions: 0,
}

// Not toISOString(): that is the UTC day.
function localDay(date: Date) {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

// The stored count goes stale, so it only stands if the last drill was today or yesterday.
export function shownStreak({ current, lastCompletedDay }: DailyStreak, now: number) {
  const yesterday = new Date(now)
  // From noon, so a clock change cannot push the step back into the wrong day.
  yesterday.setHours(12)
  yesterday.setDate(yesterday.getDate() - 1)
  return lastCompletedDay !== null && lastCompletedDay >= localDay(yesterday) ? current : 0
}

export const streakLine = (streak: DailyStreak, now = Date.now()) =>
  `Day streak: ${shownStreak(streak, now)}. Best: ${streak.best}.`

export function recordDrill(streak: DailyStreak, at: number): DailyStreak {
  const day = localDay(new Date(at))
  const last = streak.lastCompletedDay
  // A last day after this one means the clock or the timezone moved back.
  const counted = last !== null && last >= day
  const current = counted ? streak.current : shownStreak(streak, at) + 1
  return {
    current,
    best: Math.max(streak.best, current),
    lastCompletedDay: counted ? last : day,
    totalSessions: streak.totalSessions + 1,
  }
}
