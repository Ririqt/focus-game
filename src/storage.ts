import { DEFAULT_SITES } from './config'
import { recent, type History, type PassUse, type Slip, type SlipChoice } from './history'
import { FIRST_CLIMB, type Climb } from './schedule'
import type { Best } from './score'
import type { GameSession, Phase } from './session'
import { NO_STREAK, recordDrill, type DailyStreak } from './streak'
import type { WorkSession } from './work'

const KEY = 'bait-block:session'
const MUTE_KEY = 'bait-block:muted'
const NOISE_KEY = 'bait-block:noise'
const EYE_KEY = 'bait-block:eye-check'
const STREAK_KEY = 'bait-block:streak'
const CLIMB_KEY = 'bait-block:climb'
const BEST_KEY = 'bait-block:best-score'
const CHECK_INS_KEY = 'bait-block:check-ins'
const SITES_KEY = 'bait-block:sites'
const HISTORY_KEY = 'bait-block:history'
export const WORK_KEY = 'bait-block:work'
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

// The page and the worker change the same things, so a read and its write are one turn.
// Turns of one name never nest: the streak has a name of its own.
const inTurn = <T>(name: string, job: () => Promise<T>): Promise<T> =>
  globalThis.navigator?.locks ? navigator.locks.request(name, job).then((done) => done) : job()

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
  // A drill from before there were scores has no `quick`.
  return usable ? { ...saved, quick: Array.isArray(saved.quick) ? saved.quick : [] } : null
}

export const saveMuted = (muted: boolean) => save(MUTE_KEY, muted)
export const loadMuted = async () => (await load(MUTE_KEY)) === true
export const saveNoise = (on: boolean) => save(NOISE_KEY, on)
export const loadNoise = async () => (await load(NOISE_KEY)) === true
export const saveEyeCheck = (on: boolean) => save(EYE_KEY, on)
export const loadEyeCheck = async () => (await load(EYE_KEY)) === true

export async function loadStreak(): Promise<DailyStreak> {
  const saved = await load(STREAK_KEY)
  const usable =
    [saved?.current, saved?.best, saved?.totalSessions].every(Number.isInteger) &&
    (saved.lastCompletedDay === null || typeof saved.lastCompletedDay === 'string')
  return usable ? saved : NO_STREAK
}

// Counts any finished round, a drill or a work lock.
export const countDrill = (at: number) =>
  inTurn('streak', async () => {
    const next = recordDrill(await loadStreak(), at)
    await save(STREAK_KEY, next)
    return next
  })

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

export async function loadBest(): Promise<Best> {
  const saved = await load(BEST_KEY)
  const usable =
    saved !== null &&
    typeof saved === 'object' &&
    !Array.isArray(saved) &&
    Object.values(saved).every((score) => Number.isInteger(score) && Number(score) >= 0)
  return usable ? saved : {}
}

export const saveBest = (best: Best) => save(BEST_KEY, best)

export async function loadWork(): Promise<WorkSession | null> {
  const saved = await load(WORK_KEY)
  const usable =
    saved?.schemaVersion === 1 &&
    typeof saved.task === 'string' &&
    [saved.startedAt, saved.endsAt, saved.strikes].every(Number.isFinite)
  return usable ? saved : null
}

type WorkChange = (work: WorkSession | null) => WorkSession | null | Promise<WorkSession | null>

export const changeWork = (change: WorkChange) =>
  inTurn('work', async () => {
    const before = await loadWork()
    const after = await change(before)
    if (after !== before) await save(WORK_KEY, after)
    return after
  })

// A work lock that has ended counts once, whoever sees it first.
export const settleWork = (now: number) =>
  changeWork(async (work) => {
    if (!work || work.counted || now < work.endsAt) return work
    await countDrill(work.endsAt)
    return { ...work, counted: true }
  })

export async function loadSites(): Promise<string[]> {
  const saved = await load(SITES_KEY)
  return Array.isArray(saved) && saved.every((site) => typeof site === 'string') ? saved : DEFAULT_SITES
}

export const saveSites = (sites: string[]) => save(SITES_KEY, sites)

// On until it is turned off.
export const saveCheckIns = (on: boolean) => save(CHECK_INS_KEY, on)
export const loadCheckIns = async () => (await load(CHECK_INS_KEY)) !== false

export async function loadHistory(): Promise<History> {
  const saved = await load(HISTORY_KEY)
  const list = (name: keyof History) => (Array.isArray(saved?.[name]) ? saved[name] : [])
  return recent({ slips: list('slips'), passes: list('passes') }, Date.now())
}

const changeHistory = (change: (history: History) => History) =>
  inTurn('history', async () => save(HISTORY_KEY, change(await loadHistory())))

export const clearHistory = () => changeHistory(() => ({ slips: [], passes: [] }))

export const addSlip = (slip: Slip) =>
  changeHistory((history) => ({ ...history, slips: [...history.slips, slip] }))

// Only the first answer to a reminder counts. Says whether this was it.
export async function answerSlip(id: string, choice: SlipChoice) {
  let first = false
  await changeHistory((history) => ({
    ...history,
    slips: history.slips.map((slip) => {
      if (slip.id !== id || slip.choice !== 'none') return slip
      first = true
      return { ...slip, choice }
    }),
  }))
  return first
}

export const addPass = (pass: PassUse) =>
  changeHistory((history) => ({ ...history, passes: [...history.passes, pass] }))

export const overrideInHistory = (id: string) =>
  changeHistory((history) => ({
    ...history,
    passes: history.passes.map((pass) => (pass.id === id ? { ...pass, verdict: 'overridden' } : pass)),
  }))
