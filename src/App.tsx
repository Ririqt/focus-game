import { useEffect, useReducer, useState } from 'react'
import { DrillScreen } from './components/DrillScreen'
import { EyeDot } from './components/EyeDot'
import { IdleScreen } from './components/IdleScreen'
import { HistoryScreen } from './components/HistoryScreen'
import { SMALL } from './components/styles'
import { WorkForm } from './components/WorkForm'
import { WorkScreen } from './components/WorkScreen'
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
import { bestAfter, type Best } from './score'
import { createSound } from './sound'
import { countDrill, loadStreak, saveBest, saveClimb, saveMuted, saveNoise, saveSession } from './storage'
import { NO_STREAK, streakLine, type DailyStreak } from './streak'
import { useEyeCheck } from './useEyeCheck'
import { useWork } from './useWork'
import { startWork, type WorkSession } from './work'

const VIEWS = { drill: 'Drill', work: 'Work lock', history: 'History' }
type View = keyof typeof VIEWS
type Saved = { saved?: GameSession | null; muted?: boolean; streak?: DailyStreak; climb?: Climb }
type AppProps = Saved & { best?: Best; noise?: boolean; eyeCheck?: boolean; work?: WorkSession | null }

function App({
  saved,
  muted: savedMuted = false,
  noise: savedNoise = false,
  best: savedBest = {},
  streak: savedStreak = NO_STREAK,
  climb: savedClimb = FIRST_CLIMB,
  eyeCheck: savedEyeCheck = false,
  work: savedWork = null,
}: AppProps) {
  const [session, dispatch] = useReducer(sessionReducer, saved ?? IDLE_SESSION)
  const [returned, setReturned] = useState(false)
  const [muted, setMuted] = useState(savedMuted)
  const [noise, setNoise] = useState(savedNoise)
  const [streak, setStreak] = useState(savedStreak)
  const [climb, setClimb] = useState(savedClimb)
  const [best, setBest] = useState(savedBest)
  const [sound] = useState(createSound)
  const { work, now, setWork } = useWork(savedWork)
  const [view, setView] = useState<View>(savedWork ? 'work' : 'drill')
  const [task, setTask] = useState('')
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

  useEffect(() => void saveNoise(noise), [noise])

  // Noise, if wanted, for as long as the drill is on screen. A restored drill had no Start click,
  // so any press may be the one that lets audio run.
  useEffect(() => {
    if (!running) return
    const follow = () => sound.setNoise(noise && !document.hidden)
    follow()
    const stop = new AbortController()
    document.addEventListener('visibilitychange', follow, stop)
    document.addEventListener('pointerdown', sound.unlock, stop)
    document.addEventListener('keydown', sound.unlock, stop)
    return () => { stop.abort(); sound.setNoise(false) }
  }, [running, noise, sound])

  useEffect(() => {
    if (session.phase === 'completed') sound.chime()
  }, [session.phase, sound])

  // A completed drill is never saved, so a reload cannot count it twice.
  useEffect(() => {
    if (session.phase === 'completed') void countDrill(session.endsAt!).then(setStreak)
  }, [session.phase, session.endsAt])

  // The worker may have counted a finished work lock, so the streak is read again.
  const counted = work?.counted
  useEffect(() => {
    if (counted) void loadStreak().then(setStreak)
  }, [counted])

  // Like the streak, the dewdrop level and the best score only move when a drill is finished.
  useEffect(() => {
    if (session.phase !== 'completed') return
    void saveClimb(climbAfter(session))
    void saveBest(bestAfter(best, session))
  }, [session, best])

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
    if (session.phase === 'completed') {
      setClimb(climbAfter(session))
      setBest(bestAfter(best, session))
    }
    dispatch({ type: 'quit' })
    setReturned(true)
  }

  function finish(nextTask: string) {
    setTask(nextTask)
    setWork(null)
  }

  const shownStreak = streak.totalSessions ? streakLine(streak) : undefined

  return (
    <main className="relative">
      {session.phase !== 'idle' ? (
        <DrillScreen {...{ session, streak, best, dispatch }} onQuit={quit} />
      ) : view === 'drill' ? (
        <IdleScreen
          onStart={start}
          eyes={eyes}
          noise={{ on: noise, toggle: () => setNoise(!noise) }}
          focusStart={returned || abandoned}
          streak={shownStreak}
          best={best}
          note={abandoned ? 'Your last drill was abandoned: you were away too long.' : undefined}
        />
      ) : view === 'history' ? (
        <HistoryScreen />
      ) : work ? (
        <WorkScreen {...{ work, now }} onDone={() => finish('')} onNotYet={() => finish(work.task)} />
      ) : (
        <WorkForm
          task={task}
          streak={shownStreak}
          onStart={(task, minutes, checkIns) => {
            const id = crypto.randomUUID()
            setWork(startWork({ task, minutes, checkIns, id, now: Date.now() }))
          }}
        />
      )}
      {running && <EyeDot awaySince={awaySince} problem={eyes.problem} />}
      {/* Last in the page, so Tab still reaches the controls of each screen first. */}
      {session.phase === 'idle' && (
        <nav className="absolute left-4 top-4 z-20 flex gap-2">
          {(Object.keys(VIEWS) as View[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={view === name}
              onClick={() => setView(name)}
              className={SMALL}
            >
              {VIEWS[name]}
            </button>
          ))}
        </nav>
      )}
      <button
        type="button"
        aria-pressed={muted}
        onClick={() => setMuted(!muted)}
        className={`absolute right-4 top-4 z-20 ${SMALL}`}
      >
        Mute
      </button>
    </main>
  )
}

export default App
