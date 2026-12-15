import { useEffect, useReducer, useState } from 'react'
import { DrillScreen } from './components/DrillScreen'
import { IdleScreen } from './components/IdleScreen'
import type { DrillMinutes } from './config'
import {
  ABANDONED_SESSION,
  IDLE_SESSION,
  isRunning,
  sessionReducer,
  type GameSession,
} from './session'
import { saveSession } from './storage'

function App({ saved }: { saved?: GameSession | null }) {
  const [session, dispatch] = useReducer(sessionReducer, saved ?? IDLE_SESSION)
  const [returned, setReturned] = useState(false)
  const running = isRunning(session.phase)
  const abandoned = session === ABANDONED_SESSION

  // Every change is saved, so a reload finds a drill that was seen a moment ago.
  useEffect(() => void saveSession(session), [session])

  // Each tick only asks the reducer to read the clock again; nothing is counted.
  useEffect(() => {
    if (!running) return
    const tick = () => dispatch({ type: 'tick', now: Date.now() })
    // A hidden page does not tick, so the reducer sees the whole absence on return.
    const watch = () => {
      if (!document.hidden) tick()
    }
    watch()
    const id = setInterval(watch, 250)
    // This one also ticks on hiding, which stamps the moment of leaving.
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])

  function start(minutes: DrillMinutes) {
    dispatch({
      type: 'start',
      now: Date.now(),
      durationMs: minutes * 60_000,
      id: crypto.randomUUID(),
      seed: Math.floor(Math.random() * 2 ** 32),
    })
  }

  function quit() {
    dispatch({ type: 'quit' })
    setReturned(true)
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-950 px-6 text-slate-100">
      {session.phase === 'idle' ? (
        <IdleScreen
          onStart={start}
          focusStart={returned || abandoned}
          note={abandoned ? 'Your last drill was abandoned: you were away too long.' : undefined}
        />
      ) : (
        <DrillScreen session={session} dispatch={dispatch} onQuit={quit} />
      )}
    </main>
  )
}

export default App
