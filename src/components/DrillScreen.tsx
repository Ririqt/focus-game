import { useEffect, useRef, type Dispatch } from 'react'
import { random } from '../schedule'
import {
  activeDewdrop,
  formatClock,
  missedBloom,
  pendingBait,
  remainingMs,
  warmupRemainingMs,
  type BaitEvent,
  type GameSession,
  type SessionAction,
} from '../session'
import type { DailyStreak } from '../streak'
import { useTabBait } from '../useTabBait'
import { Plant } from './Plant'
import { RoundSummary } from './RoundSummary'

function baitLabel({ kind, expiresAt }: BaitEvent, now: number) {
  switch (kind) {
    case 'earlyHarvest':
      return 'Collect bloom'
    case 'stalledTimer':
      return 'Timer stuck? Fix'
    case 'vanishingSeed':
      return `Rare seed, gone in ${Math.max(1, Math.ceil((expiresAt - now) / 1000))}`
    case 'halfSentence':
      return 'Your focus score is unusual because... Read more'
    case 'typo':
      return 'Fix the typo'
  }
}

interface DrillScreenProps {
  session: GameSession
  streak: DailyStreak
  dispatch: Dispatch<SessionAction>
  onQuit: () => void
}

export function DrillScreen({ session, streak, dispatch, onQuit }: DrillScreenProps) {
  const timer = useRef<HTMLDivElement>(null)

  // The Start button is gone by now, so move keyboard focus to the countdown.
  useEffect(() => timer.current?.focus(), [])

  const warming = session.phase === 'warming'
  const completed = session.phase === 'completed'
  const dimmed = session.phase === 'interrupted'
  const missed = completed ? missedBloom(session) : null
  const bait = pendingBait(session)
  useTabBait(bait?.kind)
  const message = warming
    ? `Get ready. ${session.durationMs / 60_000} minute drill.`
    : completed
      ? `Drill complete. ${missed ? `No bloom: ${missed}.` : 'Your plant bloomed.'}`
      : dimmed
        ? 'Your plant dimmed.'
        : bait?.kind === 'typo'
          ? 'Stay wiht it.'
          : 'Stay with it.'

  // A stalled timer only freezes what is drawn; the real clock keeps running.
  const clock = bait?.kind === 'stalledTimer' ? { ...session, lastSeenAt: bait.shownAt } : session
  const drop = activeDewdrop(session)
  const place = random(session.seed + (drop?.at ?? 0))
  const offer = dimmed
    ? { type: 'recover' as const, key: 'recover', label: 'Relight the plant', color: 'bg-emerald-400' }
    : bait && {
        type: 'bait' as const,
        key: bait.id,
        label: baitLabel(bait, session.lastSeenAt),
        color: 'bg-amber-300',
      }

  function tap(type: 'bait' | 'catch' | 'recover') {
    dispatch({ type, now: Date.now() })
    // The button is about to go, and focus would fall back to the page.
    timer.current?.focus()
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <div className="relative">
        <Plant growth={session.growth} seed={session.seed} dim={dimmed} noBloom={missed !== null} />
        {drop && (
          <button
            type="button"
            aria-label="Catch dewdrop"
            onClick={() => tap('catch')}
            style={{ left: `${30 + place() * 40}%`, top: `${25 + place() * 45}%` }}
            className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
          >
            <span className="size-5 rounded-full bg-sky-300 ring-4 ring-sky-300/30 motion-safe:animate-pulse" />
          </button>
        )}
      </div>

      <div
        ref={timer}
        role="timer"
        tabIndex={-1}
        className="rounded-2xl px-6 text-7xl font-light tabular-nums text-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
      >
        {warming
          ? Math.ceil(warmupRemainingMs(session) / 1000)
          : formatClock(remainingMs(clock))}
      </div>

      <p role="status" className="text-center text-lg text-slate-400">
        {message}
      </p>

      {completed && <RoundSummary session={session} streak={streak} />}
      {/* A fixed slot, so Quit never moves under a finger when a bait appears. */}
      <div className={completed ? 'hidden' : 'flex h-16 items-center'}>
        {offer && (
          // Keyed, so a new button never inherits focus and a held Enter cannot click it.
          <button
            key={offer.key}
            type="button"
            onClick={() => tap(offer.type)}
            className={`${offer.color} max-w-xs rounded-full px-8 py-3 leading-tight font-medium text-slate-950 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-100`}
          >
            {offer.label}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onQuit}
        className="rounded-full border border-slate-700 px-8 py-3 text-slate-300 transition-colors hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
      >
        {completed ? 'Back to start' : 'Quit'}
      </button>
    </div>
  )
}
