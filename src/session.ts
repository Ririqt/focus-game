import { GRACE_MS, LONG_GAP_MS, WARMUP_MS } from './config'
import { CUE_MS, dewdrops, FIRST_CLIMB, QUICK_MS, schedule, type Climb } from './schedule'

// Types from the design spec, section 6.
export type Phase = 'idle' | 'warming' | 'focused' | 'baiting' | 'interrupted' | 'completed'
export type BaitKind = 'earlyHarvest' | 'stalledTimer' | 'vanishingSeed' | 'halfSentence' | 'typo'

export type PlantStage = 'seed' | 'sprout' | 'sapling' | 'bud' | 'bloom'

export interface BaitEvent {
  id: string
  kind: BaitKind
  shownAt: number
  expiresAt: number
  outcome: 'pending' | 'resisted' | 'clicked'
  reactionMs?: number
}

export interface GameSession {
  schemaVersion: 1
  id: string
  phase: Phase
  durationMs: number
  startedAt: number | null
  endsAt: number | null
  pausedRemainingMs: number | null
  lastSeenAt: number
  resilience: number
  growth: number // 0..1, PlantStage is derived from it
  baits: BaitEvent[]
  seed: number
  caught: number[] // the `at` of each dewdrop tapped
  quick: number[] // those tapped at once, for the score
  climb: Climb // the dewdrop level this drill started at
}

export type SessionAction =
  | { type: 'start'; now: number; durationMs: number; id: string; seed: number; climb: Climb }
  // awaySince: when the player looked away, if eye check sees them doing so.
  | { type: 'tick'; now: number; awaySince?: number | null }
  | { type: 'bait' | 'catch' | 'recover'; now: number }
  | { type: 'quit' }

export const IDLE_SESSION: GameSession = {
  schemaVersion: 1,
  id: '',
  phase: 'idle',
  durationMs: 0,
  startedAt: null,
  endsAt: null,
  pausedRemainingMs: null,
  lastSeenAt: 0,
  resilience: 100,
  growth: 0,
  baits: [],
  seed: 0,
  caught: [],
  quick: [],
  climb: FIRST_CLIMB,
}

// An idle session the start screen can tell apart, so it can say what happened.
export const ABANDONED_SESSION: GameSession = { ...IDLE_SESSION }

const pushedBack = (session: GameSession, ms: number): GameSession => ({
  ...session,
  startedAt: session.startedAt! + ms,
  endsAt: session.endsAt! + ms,
})

const dimmed = (session: GameSession): GameSession => ({
  ...session,
  phase: 'interrupted',
  resilience: Math.max(0, session.resilience - 20),
  baits: session.baits.map((bait) =>
    bait.outcome === 'pending' ? { ...bait, outcome: 'resisted' } : bait,
  ),
})

const inWarmup = ({ lastSeenAt, startedAt }: GameSession) => lastSeenAt < startedAt! + WARMUP_MS

// Time away beyond the grace does not count towards the drill, and it costs resilience.
function afterAbsence(session: GameSession, now: number): GameSession {
  const { lastSeenAt } = session
  const gap = now - lastSeenAt
  // A drill that ran out within the grace simply finishes.
  if (gap <= GRACE_MS || session.endsAt! - lastSeenAt <= GRACE_MS) return session
  // Nothing has grown yet during the warm-up, so it just waits.
  if (inWarmup(session)) return pushedBack(session, gap)
  return dimmed(pushedBack(session, gap - GRACE_MS))
}

// Looking away costs the same, but the page keeps ticking, so the end moves a little each time.
function afterLookingAway(session: GameSession, now: number, awaySince: number): GameSession {
  const { lastSeenAt, endsAt, phase } = session
  const warming = inWarmup(session)
  const from = warming ? awaySince : awaySince + GRACE_MS
  const uncounted = now - Math.max(lastSeenAt, from)
  if (uncounted <= 0 || endsAt! <= from) return session
  const moved = pushedBack(session, uncounted)
  // Only the tick that passes the grace costs anything, and not if the plant is dim already.
  return warming || phase === 'interrupted' || lastSeenAt > from ? moved : dimmed(moved)
}

export function sessionReducer(session: GameSession, action: SessionAction): GameSession {
  switch (action.type) {
    case 'start': {
      if (session.phase !== 'idle') return session
      const { now, durationMs, id, seed, climb } = action
      return {
        ...IDLE_SESSION,
        id,
        seed,
        climb,
        durationMs,
        phase: 'warming',
        startedAt: now,
        endsAt: now + WARMUP_MS + durationMs,
        lastSeenAt: now,
      }
    }
    case 'tick': {
      if (!isRunning(session.phase)) return session
      const { now, awaySince } = action
      const gap = now - session.lastSeenAt
      if (Math.max(gap, now - (awaySince ?? now)) >= LONG_GAP_MS) return ABANDONED_SESSION
      // A page that slept while the player looked away is charged for the sleep only.
      const current =
        awaySince && gap <= GRACE_MS
          ? afterLookingAway(session, now, awaySince)
          : afterAbsence(session, now)
      const { phase, startedAt, endsAt } = current
      const done = now >= endsAt!
      const elapsed = focusedMs(current, now)
      // Growth is kept: a clock moved backwards must not shrink the plant.
      const growth = Math.max(current.growth, elapsed / current.durationMs)

      let baits = current.baits.map((bait): BaitEvent =>
        bait.outcome === 'pending' && (done || now >= bait.expiresAt)
          ? { ...bait, outcome: 'resisted' }
          : bait,
      )
      // Only a cue that is still open shows, so a sleeping tab gets no late baits.
      const cue = cueAt(current, elapsed)
      const id = String(cue?.at)
      if (!done && phase !== 'interrupted' && cue) {
        const expiresAt = now + cue.at + CUE_MS - elapsed
        if (!baits.some((bait) => bait.id === id))
          baits = [...baits, { id, kind: cue.kind, shownAt: now, expiresAt, outcome: 'pending' }]
      }

      const next = done
        ? 'completed'
        : phase === 'interrupted'
          ? 'interrupted'
          : baits.some((bait) => bait.outcome === 'pending')
            ? 'baiting'
            : now >= startedAt! + WARMUP_MS
              ? 'focused'
              : 'warming'
      return { ...current, phase: next, growth, baits, lastSeenAt: now }
    }
    case 'bait': {
      const { now } = action
      const bait = pendingBait(session)
      // A tap already on its way when the bait appeared is not a slip.
      if (!bait || now - bait.shownAt < 300 || now >= bait.expiresAt) return session
      const clicked: BaitEvent = { ...bait, outcome: 'clicked', reactionMs: now - bait.shownAt }
      return {
        ...session,
        phase: 'interrupted',
        resilience: Math.max(0, session.resilience - 20),
        baits: session.baits.map((other) => (other === bait ? clicked : other)),
      }
    }
    case 'catch': {
      const cue = isRunning(session.phase) && activeDewdrop(session, action.now)
      if (!cue) return session
      const fast = focusedMs(session, action.now) - cue.at <= QUICK_MS
      return {
        ...session,
        caught: [...session.caught, cue.at],
        quick: fast ? [...session.quick, cue.at] : session.quick,
      }
    }
    case 'recover': {
      if (session.phase !== 'interrupted') return session
      // This button appears where the bait was, so a double tap must not relight at once.
      const slip = session.baits.findLast((bait) => bait.outcome === 'clicked')
      if (slip && action.now - (slip.shownAt + slip.reactionMs!) < 300) return session
      // Zero is final: the plant relights, but the bloom stays lost.
      const resilience = session.resilience && Math.min(100, session.resilience + 5)
      return { ...session, phase: 'focused', resilience }
    }
    case 'quit':
      return IDLE_SESSION
  }
}

const clamp = (ms: number, max: number) => Math.min(Math.max(ms, 0), max)

export const isRunning = (phase: Phase) => phase !== 'idle' && phase !== 'completed'

// Read from the time left, so it stays right when a pause moves the end.
const focusedMs = ({ durationMs, endsAt }: GameSession, now: number) =>
  clamp(durationMs - (endsAt! - now), durationMs)

export const elapsedMs = (session: GameSession) => focusedMs(session, session.lastSeenAt)

const cueAt = ({ seed, durationMs }: GameSession, elapsed: number) =>
  schedule(seed, durationMs).find((cue) => cue.at <= elapsed && elapsed < cue.at + CUE_MS)

export const pendingBait = ({ baits }: GameSession) =>
  baits.find((bait) => bait.outcome === 'pending')

// Dewdrops still to come are placed as if the one showing were missed; a catch moves them.
export const dewdropsOf = ({ seed, durationMs, climb, caught }: GameSession) =>
  dewdrops(seed, durationMs, climb, caught)

export function activeDewdrop(session: GameSession, now = session.lastSeenAt) {
  const elapsed = focusedMs(session, now)
  const at = dewdropsOf(session).ats.find((at) => at <= elapsed && elapsed < at + CUE_MS)
  return at === undefined || session.caught.includes(at) ? undefined : { at }
}

// Only read once a drill is over, when every dewdrop placed has been shown.
export const dewdropCount = (session: GameSession) => dewdropsOf(session).ats.length
export const climbAfter = (session: GameSession) => dewdropsOf(session).climb

// Missed dewdrops dry the plant out one step at a time and a catch waters it back one step.
// Death is final, and `growth` is where the plant stopped.
export const HEALTH = ['healthy', 'thirsty', 'wilting', 'dead'] as const
export type PlantHealth = (typeof HEALTH)[number]

export function plantHealth(session: GameSession): { health: PlantHealth; growth: number } {
  const elapsed = elapsedMs(session)
  let dry = 0
  for (const at of dewdropsOf(session).ats) {
    if (session.caught.includes(at)) dry = Math.max(0, dry - 1)
    else if (elapsed < at + CUE_MS) break // still there, or still to come
    else if (HEALTH[++dry] === 'dead') return { health: 'dead', growth: (at + CUE_MS) / session.durationMs }
  }
  return { health: HEALTH[dry], growth: session.growth }
}

// Why a drill would end without a bloom, or null if nothing stands in the way.
export function missedBloom(session: GameSession) {
  const { resilience, baits, caught } = session
  if (resilience <= 0) return 'your resilience ran out'
  if (baits.some((bait) => bait.kind === 'earlyHarvest' && bait.outcome === 'clicked'))
    return 'the bloom was collected early'
  if (plantHealth(session).health === 'dead') return 'your plant died of thirst'
  // 60% of every dewdrop shown, so looking away cannot win. With none shown, none was missed.
  return caught.length * 5 < dewdropCount(session) * 3 ? 'too many dewdrops got away' : null
}

export const remainingMs = ({ endsAt, lastSeenAt, durationMs }: GameSession) =>
  clamp((endsAt ?? 0) - lastSeenAt, durationMs)

export const warmupRemainingMs = ({ startedAt, lastSeenAt }: GameSession) =>
  clamp((startedAt ?? 0) + WARMUP_MS - lastSeenAt, WARMUP_MS)

// Bloom is the finished drill; bud covers the 85% mark, where "early harvest" appears.
export const plantStage = (growth: number): PlantStage =>
  growth >= 1
    ? 'bloom'
    : growth >= 0.65
      ? 'bud'
      : growth >= 0.35
        ? 'sapling'
        : growth >= 0.1
          ? 'sprout'
          : 'seed'

export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
