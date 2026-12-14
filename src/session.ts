import { WARMUP_MS } from './config'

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
}

export type SessionAction =
  | { type: 'start'; now: number; durationMs: number; id: string; seed: number }
  | { type: 'tick'; now: number }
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
}

export function sessionReducer(session: GameSession, action: SessionAction): GameSession {
  switch (action.type) {
    case 'start': {
      if (session.phase !== 'idle') return session
      const { now, durationMs, id, seed } = action
      return {
        ...IDLE_SESSION,
        id,
        seed,
        durationMs,
        phase: 'warming',
        startedAt: now,
        endsAt: now + WARMUP_MS + durationMs,
        lastSeenAt: now,
      }
    }
    case 'tick': {
      const { phase, startedAt, endsAt } = session
      if (phase !== 'warming' && phase !== 'focused') return session
      const { now } = action
      const next =
        now >= endsAt! ? 'completed' : now >= startedAt! + WARMUP_MS ? 'focused' : 'warming'
      const focusedMs = clamp(session.durationMs - (endsAt! - now), session.durationMs)
      // Growth is kept: a clock moved backwards must not shrink the plant.
      const growth = Math.max(session.growth, focusedMs / session.durationMs)
      return { ...session, phase: next, growth, lastSeenAt: now }
    }
    case 'quit':
      return IDLE_SESSION
  }
}

const clamp = (ms: number, max: number) => Math.min(Math.max(ms, 0), max)

export const remainingMs = ({ endsAt, lastSeenAt, durationMs }: GameSession) =>
  clamp((endsAt ?? 0) - lastSeenAt, durationMs)

export const warmupRemainingMs = ({ startedAt, lastSeenAt }: GameSession) =>
  clamp((startedAt ?? 0) + WARMUP_MS - lastSeenAt, WARMUP_MS)

// Bloom is the finished drill; bud covers the 85% mark, where "early harvest" will appear.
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
