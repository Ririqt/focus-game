import { useEffect, useRef } from 'react'
import { formatClock, remainingMs, warmupRemainingMs, type GameSession } from '../session'
import { Plant } from './Plant'

export function DrillScreen({ session, onQuit }: { session: GameSession; onQuit: () => void }) {
  const timer = useRef<HTMLDivElement>(null)

  // The Start button is gone by now, so move keyboard focus to the countdown.
  useEffect(() => timer.current?.focus(), [])

  const warming = session.phase === 'warming'
  const completed = session.phase === 'completed'
  const message = warming
    ? `Get ready. ${session.durationMs / 60_000} minute drill.`
    : completed
      ? 'Drill complete.'
      : 'Stay with it.'

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <Plant growth={session.growth} seed={session.seed} />

      <div
        ref={timer}
        role="timer"
        tabIndex={-1}
        className="rounded-2xl px-6 text-7xl font-light tabular-nums text-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
      >
        {warming
          ? Math.ceil(warmupRemainingMs(session) / 1000)
          : formatClock(remainingMs(session))}
      </div>

      <p role="status" className="text-center text-lg text-slate-400">
        {message}
      </p>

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
