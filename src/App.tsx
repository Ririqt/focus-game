import { useEffect, useReducer, useState } from 'react'
import { DrillScreen } from './components/DrillScreen'
import { EyeDot } from './components/EyeDot'
import { IdleScreen } from './components/IdleScreen'
import type { DrillMinutes } from './config'
import { FIRST_CLIMB, type Climb } from './schedule'
import {
  ABANDONED_SESSION,
  climbAfter,
  IDLE_SESSION,
  isRunning,
  sessionReducer,
  type GameSession,
} from './session'
import { createSound } from './sound'
import { countDrill, saveClimb, saveMuted, saveSession } from './storage'
import { NO_STREAK, streakLine, type DailyStreak } from './streak'
import { useEyeCheck } from './useEyeCheck'

type Saved = { saved?: GameSession | null; muted?: boolean; streak?: DailyStreak; climb?: Climb }
type AppProps = Saved & { eyeCheck?: boolean }

function App({
  saved,
  muted: savedMuted = false,
  streak: savedStreak = NO_STREAK,
  climb: savedClimb = FIRST_CLIMB,
  eyeCheck: savedEyeCheck = false,
}: AppProps) {
  const [session, dispatch] = useReducer(sessionReducer, saved ?? IDLE_SESSION)
  const [returned, setReturned] = useState(false)
  const [muted, setMuted] = useState(savedMuted)
  const [streak, setStreak] = useState(savedStreak)
  const [climb, setClimb] = useState(savedClimb)
  const [sound] = useState(createSound)
  const running = isRunning(session.phase)
  const eyes = useEyeCheck(savedEyeCheck, running)
  const { awaySince } = eyes
  const abandoned = session === ABANDONED_SESSION

  // Every change is saved, so a reload finds a drill that was seen a moment ago.
  useEffect(() => void saveSession(session), [session])

  // Each tick only asks the reducer to read the clock again; nothing is counted.
  useEffect(() => {
    if (!running) return
    const tick = () => dispatch({ type: 'tick', now: Date.now(), awaySince })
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
  }, [running, awaySince])

  useEffect(() => {
    sound.setMuted(muted)
    void saveMuted(muted)
  }, [sound, muted])

  // Noise for as long as the drill is on screen. A restored drill had no Start click,
  // so any press may be the one that lets audio run.
  useEffect(() => {
    if (!running) return
    const follow = () => sound.setNoise(!document.hidden)
    follow()
    const stop = new AbortController()
    document.addEventListener('visibilitychange', follow, stop)
    document.addEventListener('pointerdown', sound.unlock, stop)
    document.addEventListener('keydown', sound.unlock, stop)
    return () => { stop.abort(); sound.setNoise(false) }
  }, [running, sound])

  useEffect(() => {
    if (session.phase === 'completed') sound.chime()
  }, [session.phase, sound])

  // A completed drill is never saved, so a reload cannot count it twice.
  useEffect(() => {
    if (session.phase === 'completed') void countDrill(session.endsAt!).then(setStreak)
  }, [session.phase, session.endsAt])

  // Like the streak, the dewdrop level only moves when a drill is finished.
  useEffect(() => {
    if (session.phase === 'completed') void saveClimb(climbAfter(session))
  }, [session])

  function start(minutes: DrillMinutes) {
    // Browsers only let audio begin inside a click, so this cannot wait for an effect.
    sound.unlock()
    dispatch({
      type: 'start',
      now: Date.now(),
      durationMs: minutes * 60_000,
      id: crypto.randomUUID(),
      seed: Math.floor(Math.random() * 2 ** 32),
      climb,
    })
  }

  function quit() {
    // "Back to start" is the only way from a finished drill to the next one.
    if (session.phase === 'completed') setClimb(climbAfter(session))
    dispatch({ type: 'quit' })
    setReturned(true)
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-950 px-6 text-slate-100">
      {session.phase === 'idle' ? (
        <IdleScreen
          onStart={start}
          eyes={eyes}
          focusStart={returned || abandoned}
          streak={streak.totalSessions ? streakLine(streak) : undefined}
          note={abandoned ? 'Your last drill was abandoned: you were away too long.' : undefined}
        />
      ) : (
        <DrillScreen session={session} streak={streak} dispatch={dispatch} onQuit={quit} />
      )}
      {running && <EyeDot awaySince={awaySince} problem={eyes.problem} />}
      {/* Last in the page, so Tab still reaches the drill controls first. */}
      <button
        type="button"
        aria-pressed={muted}
        onClick={() => setMuted(!muted)}
        className="fixed right-4 top-4 rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 aria-pressed:border-slate-300 aria-pressed:bg-slate-300 aria-pressed:text-slate-950"
      >
        Mute
      </button>
    </main>
  )
}

export default App
