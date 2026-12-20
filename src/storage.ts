import { FIRST_CLIMB, type Climb } from './schedule'
import type { GameSession, Phase } from './session'
import { NO_STREAK, recordDrill, type DailyStreak } from './streak'

const KEY = 'bait-block:session'
const MUTE_KEY = 'bait-block:muted'
const STREAK_KEY = 'bait-block:streak'
const CLIMB_KEY = 'bait-block:climb'
const RUNNING: Phase[] = ['warming', 'focused', 'baiting', 'interrupted']

// Async, so chrome.storage.local can take over on day 8 without changing the callers.
// Only a running drill is kept. A full or blocked store never stops the drill.
export async function saveSession(session: GameSession) {
  try {
    if (RUNNING.includes(session.phase)) localStorage.setItem(KEY, JSON.stringify(session))
    else localStorage.removeItem(KEY)
  } catch {
    // Nothing to do: the drill just will not survive a reload.
  }
}

export async function loadSession(): Promise<GameSession | null> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    const usable =
      saved?.schemaVersion === 1 &&
      RUNNING.includes(saved.phase) &&
      Array.isArray(saved.baits) &&
      Array.isArray(saved.caught) &&
      isClimb(saved.climb)
    return usable ? saved : null
  } catch {
    return null
  }
}

export async function saveMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, String(muted))
  } catch {
    // The setting just will not survive a reload.
  }
}

export async function loadMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true'
  } catch {
    return false
  }
}

export async function loadStreak(): Promise<DailyStreak> {
  try {
    const saved = JSON.parse(localStorage.getItem(STREAK_KEY) ?? 'null')
    const usable =
      [saved?.current, saved?.best, saved?.totalSessions].every(Number.isInteger) &&
      (saved.lastCompletedDay === null || typeof saved.lastCompletedDay === 'string')
    return usable ? saved : NO_STREAK
  } catch {
    return NO_STREAK
  }
}

// Reads before writing, so a second open tab cannot overwrite the count with an old one.
export async function countDrill(at: number) {
  const next = recordDrill(await loadStreak(), at)
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(next))
  } catch {
    // The streak just will not survive a reload.
  }
  return next
}

// Ranges of whole seconds, each at least 1 s and running low to high.
const isClimb = (climb: unknown): climb is Climb =>
  Array.isArray(climb) &&
  climb.length > 0 &&
  climb.every((range) => {
    const [low, high, ...more] = Array.isArray(range) ? range : []
    return [low, high].every(Number.isInteger) && 1 <= low && low <= high && !more.length
  })

export async function loadClimb(): Promise<Climb> {
  try {
    const saved = JSON.parse(localStorage.getItem(CLIMB_KEY) ?? 'null')
    return isClimb(saved) ? saved : FIRST_CLIMB
  } catch {
    return FIRST_CLIMB
  }
}

export async function saveClimb(climb: Climb) {
  try {
    localStorage.setItem(CLIMB_KEY, JSON.stringify(climb))
  } catch {
    // The level just starts over next time.
  }
}
