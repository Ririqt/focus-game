import { useEffect, useRef } from 'react'
import { formatClock } from '../session'
import type { WorkSession } from '../work'
import { PRIMARY, QUIET } from './styles'

interface WorkScreenProps {
  work: WorkSession
  now: number
  onDone: () => void
  onNotYet: () => void
}

export function WorkScreen({ work, now, onDone, onNotYet }: WorkScreenProps) {
  const timer = useRef<HTMLDivElement>(null)
  useEffect(() => timer.current?.focus(), [])

  const left = Math.max(0, work.endsAt - now)

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-8 text-center">
      <h1 className="w-full text-2xl text-emerald-200 wrap-break-word">{work.task}</h1>
      <div
        ref={timer}
        role="timer"
        tabIndex={-1}
        className="rounded-2xl px-6 text-7xl font-light tabular-nums text-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
      >
        {formatClock(left)}
      </div>
      <p role="status" className="text-lg text-slate-400">
        {left ? 'Stay with it.' : 'Time is up. Done?'}
      </p>
      {left ? (
        <button type="button" onClick={onDone} className={QUIET}>
          End early
        </button>
      ) : (
        <div className="flex gap-3">
          <button type="button" onClick={onDone} className={PRIMARY}>
            Done
          </button>
          <button type="button" onClick={onNotYet} className={QUIET}>
            Not yet
          </button>
        </div>
      )}
    </div>
  )
}
