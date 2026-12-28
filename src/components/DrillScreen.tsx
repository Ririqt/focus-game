import { useEffect, useRef, type Dispatch } from 'react'
import { CUE_MS, random } from '../schedule'
import { scoreOf, type Best } from '../score'
import {
  activeDewdrop,
  elapsedMs,
  formatClock,
  missedBloom,
  pendingBait,
  plantHealth,
  remainingMs,
  warmupRemainingMs,
  type BaitEvent,
  type GameSession,
  type PlantHealth,
  type SessionAction,
} from '../session'
import type { DailyStreak } from '../streak'
import { useTabBait } from '../useTabBait'
import { Plant } from './Plant'
import { Room } from './Room'
import { RoundSummary } from './RoundSummary'
import { PointsFloat, Score } from './Score'
import { BAIT, DIAL, PRIMARY, QUIET } from './styles'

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

const HEALTH_LINE: Record<PlantHealth, string> = {
  healthy: 'Stay with it.',
  thirsty: 'Your plant is thirsty. Catch the next dewdrop.',
  wilting: 'Your plant is wilting. One more miss and it dies.',
  dead: 'Your plant died of thirst. You can still finish the drill.',
}

interface DrillScreenProps {
  session: GameSession
  streak: DailyStreak
  best: Best // before this drill
  dispatch: Dispatch<SessionAction>
  onQuit: () => void
}

export function DrillScreen({ session, streak, best, dispatch, onQuit }: DrillScreenProps) {
  const timer = useRef<HTMLDivElement>(null)

  // The Start button is gone by now, so move keyboard focus to the countdown.
  useEffect(() => timer.current?.focus(), [])

  const warming = session.phase === 'warming'
  const completed = session.phase === 'completed'
  const dimmed = session.phase === 'interrupted'
  const missed = completed ? missedBloom(session) : null
  const { health, growth } = plantHealth(session)
  const bait = pendingBait(session)
  useTabBait(bait?.kind)
  const message = warming
    ? `Get ready. ${session.durationMs / 60_000} minute drill.`
    : completed
      ? `Drill complete. ${missed ? `No bloom: ${missed}.` : `Your plant bloomed${health === 'healthy' ? '' : `, but it is ${health}`}.`}`
      : dimmed
        ? 'Your plant dimmed.'
        : bait?.kind === 'typo'
          ? 'Stay wiht it.'
          : HEALTH_LINE[health]

  // A stalled timer only freezes what is drawn; the real clock keeps running.
  const clock = bait?.kind === 'stalledTimer' ? { ...session, lastSeenAt: bait.shownAt } : session
  const drop = activeDewdrop(session)
  const { total, row, last } = scoreOf(session)
  const placeOf = (at: number) => {
    const next = random(session.seed + at)
    return { left: `${30 + next() * 40}%`, top: `${25 + next() * 45}%` }
  }
  const offer = dimmed
    ? { type: 'recover' as const, key: 'recover', label: 'Relight the plant', style: PRIMARY }
    : bait && {
        type: 'bait' as const,
        key: bait.id,
        label: baitLabel(bait, session.lastSeenAt),
        style: BAIT,
      }

  function tap(type: 'bait' | 'catch' | 'recover') {
    dispatch({ type, now: Date.now() })
    // The button is about to go, and focus would fall back to the page.
    timer.current?.focus()
  }

  const plant = (
    <div className="relative size-full">
      <Plant growth={growth} seed={session.seed} health={health} dim={dimmed} noBloom={missed !== null} />
      {drop && (
        <button
          type="button"
          aria-label="Catch dewdrop"
          onClick={() => tap('catch')}
          style={placeOf(drop.at)}
          className="absolute grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-paper"
        >
          <span className="size-7 rounded-full bg-[radial-gradient(circle_at_35%_28%,#fff_0_14%,var(--color-dew)_38%,#2f8fd0_85%)] shadow-[0_0_0_2px_#0b1a22,0_0_18px_6px_#8fd6ffaa] motion-safe:animate-swell" />
        </button>
      )}
      {last && !completed && elapsedMs(session) < last.at + CUE_MS && (
        <PointsFloat key={last.at} {...last} place={placeOf(last.at)} />
      )}
    </div>
  )

  return (
    <>
      {!completed && <Score total={total} row={row} />}
      <Room light={session.growth} dim={dimmed} object={plant}>
        <div className="flex w-full max-w-lg flex-col items-center gap-3">
          <div ref={timer} role="timer" tabIndex={-1} className={completed ? `${DIAL} text-5xl` : DIAL}>
            {warming
              ? Math.ceil(warmupRemainingMs(session) / 1000)
              : formatClock(remainingMs(clock))}
          </div>
  
          <p role="status" className="text-center text-lg text-muted">
            {message}
          </p>
  
          {completed && <RoundSummary {...{ session, streak, best }} />}
          {/* A fixed slot, so Quit never moves under a finger when a bait appears. */}
          <div className={completed ? 'hidden' : 'flex h-16 items-center'}>
            {offer && (
              // Keyed, so a new button never inherits focus and a held Enter cannot click it.
              <button
                key={offer.key}
                type="button"
                onClick={() => tap(offer.type)}
                className={`${offer.style} max-w-xs leading-tight tabular-nums`}
              >
                {offer.label}
              </button>
            )}
          </div>
  
          <button type="button" onClick={onQuit} className={QUIET}>
            {completed ? 'Back to start' : 'Quit'}
          </button>
        </div>
      </Room>
    </>
  )
}
