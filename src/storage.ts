import { FIRST_CLIMB, type Climb } from './schedule'
import type { GameSession, Phase } from './session'
import { NO_STREAK, recordDrill, type DailyStreak } from './streak'

const KEY = 'bait-block:session'
const MUTE_KEY = 'bait-block:muted'
const EYE_KEY = 'bait-block:eye-check'
const STREAK_KEY = 'bait-block:streak'
const CLIMB_KEY = 'bait-block:climb'
const RUNNING: Phase[] = ['warming', 'focused', 'baiting', 'interrupted']

// The extension's own store, which its background worker can read too. Outside the extension
// (the dev server and the tests) it is localStorage. Both hold JSON text.
const extensionStore = () => globalThis.chrome?.storage?.local

// A full or blocked store never stops the drill: what was not saved just will not survive a
// reload. Nothing is awaited before the store is called, so saves land in the order they were made.
async function save(key: string, value: unknown) {
  try {
    const store = extensionStore()
    const text = JSON.stringify(value)
    if (store) await (value === null ? store.remove(key) : store.set({ [key]: text }))
    else if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, text)
  } catch {
    // Nothing to do, as above.
  }
}

// Null when there is nothing, or nothing readable. The callers check the shape.
async function load(key: string) {
  try {
    const store = extensionStore()
    const text = store ? (await store.get<Record<string, string>>(key))[key] : localStorage.getItem(key)
    return JSON.parse(text ?? 'null')
  } catch {
    return null
  }
}

// Only a running drill is kept.
export const saveSession = (session: GameSession) =>
  save(KEY, RUNNING.includes(session.phase) ? session : null)

export async function loadSession(): Promise<GameSession | null> {
  const saved = await load(KEY)
  const usable =
    saved?.schemaVersion === 1 &&
    RUNNING.includes(saved.phase) &&
    Array.isArray(saved.baits) &&
    Array.isArray(saved.caught) &&
    isClimb(saved.climb)
  return usable ? saved : null
}

export const saveMuted = (muted: boolean) => save(MUTE_KEY, muted)
export const loadMuted = async () => (await load(MUTE_KEY)) === true
export const saveEyeCheck = (on: boolean) => save(EYE_KEY, on)
export const loadEyeCheck = async () => (await load(EYE_KEY)) === true

export async function loadStreak(): Promise<DailyStreak> {
  const saved = await load(STREAK_KEY)
  const usable =
    [saved?.current, saved?.best, saved?.totalSessions].every(Number.isInteger) &&
    (saved.lastCompletedDay === null || typeof saved.lastCompletedDay === 'string')
  return usable ? saved : NO_STREAK
}

// Reads before writing, so a second open tab cannot overwrite the count with an old one.
export async function countDrill(at: number) {
  const next = recordDrill(await loadStreak(), at)
  await save(STREAK_KEY, next)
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
  const saved = await load(CLIMB_KEY)
  return isClimb(saved) ? saved : FIRST_CLIMB
}

export const saveClimb = (climb: Climb) => save(CLIMB_KEY, climb)
