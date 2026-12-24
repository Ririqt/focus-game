import { useEffect, useRef } from 'react'
import { formatClock } from '../session'
import { workGrowth, type WorkSession } from '../work'
import { Plant } from './Plant'
import { Room } from './Room'
import { DIAL, PRIMARY, QUIET } from './styles'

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

  const growth = workGrowth(work, now)

  return (
    <Room light={growth} object={<Plant growth={growth} seed={work.startedAt} />}>
      <div className="flex w-full max-w-md flex-col items-center gap-3 text-center">
        <h1 className="w-full text-2xl text-leaf-bright wrap-break-word">{work.task}</h1>
        <div
          ref={timer}
          role="timer"
          tabIndex={-1}
          className={DIAL}
        >
          {formatClock(left)}
        </div>
        <p role="status" className="mb-2 text-lg text-muted">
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
    </Room>
  )
}
