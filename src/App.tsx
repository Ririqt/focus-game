import { useEffect, useReducer, useState } from 'react'
import { DrillScreen } from './components/DrillScreen'
import { IdleScreen } from './components/IdleScreen'
import type { DrillMinutes } from './config'
import { IDLE_SESSION, sessionReducer } from './session'

function App() {
  const [session, dispatch] = useReducer(sessionReducer, IDLE_SESSION)
  const [returned, setReturned] = useState(false)
  const running = session.phase === 'warming' || session.phase === 'focused'

  // Each tick only asks the reducer to read the clock again; nothing is counted.
  useEffect(() => {
    if (!running) return
    const tick = () => dispatch({ type: 'tick', now: Date.now() })
    const id = setInterval(tick, 250)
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
        <IdleScreen onStart={start} focusStart={returned} />
      ) : (
        <DrillScreen session={session} onQuit={quit} />
      )}
    </main>
  )
}

export default App
