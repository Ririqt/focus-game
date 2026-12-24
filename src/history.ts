export type SlipChoice = 'none' | 'back' | 'allowed' | 'blocked' | 'pass'

// A visit to a blocked site: when, which site and what was chosen. Never the full address.
export interface Slip {
  id: string
  at: number
  site: string
  choice: SlipChoice
}

export interface History {
  slips: Slip[]
}

const KEEP_MS = 30 * 86_400_000

export const recent = ({ slips }: History, now: number): History => ({
  slips: slips.filter((slip) => slip.at > now - KEEP_MS),
})

// The one that comes up most; the earliest of them on a tie.
function most<T>(values: T[]) {
  const counts = new Map<T, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].reduce<[T?, number?]>((top, next) => (next[1] > (top[1] ?? 0) ? next : top), [])[0]
}

export const worstSite = (slips: Slip[]) => most(slips.map((slip) => slip.site))

export function worstHour(slips: Slip[]) {
  const hour = most(slips.map((slip) => new Date(slip.at).getHours()))
  return hour === undefined ? undefined : `${hour}:00 to ${(hour + 1) % 24}:00`
}
