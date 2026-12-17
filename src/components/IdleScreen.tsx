import { useState, type FormEvent } from 'react'
import { APP_NAME, DEFAULT_MINUTES, DRILL_MINUTES, type DrillMinutes } from '../config'

interface IdleScreenProps {
  onStart: (minutes: DrillMinutes) => void
  focusStart?: boolean
  note?: string
  streak?: string
}

export function IdleScreen({ onStart, focusStart, note, streak }: IdleScreenProps) {
  const [minutes, setMinutes] = useState<DrillMinutes>(DEFAULT_MINUTES)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onStart(minutes)
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col items-center gap-10">
      <div className="text-center">
        <h1 className="text-4xl font-light tracking-wide text-emerald-200">{APP_NAME}</h1>
        <p className="mt-3 text-sm text-slate-400">Keep your eyes here. Let the plant grow.</p>
        {streak && <p className="mt-3 text-sm text-emerald-100">{streak}</p>}
        {note && (
          <p role="status" className="mt-3 text-sm text-amber-200">
            {note}
          </p>
        )}
      </div>

      <fieldset className="w-full">
        <legend className="mb-3 w-full text-center text-sm text-slate-400">Drill length</legend>
        <div className="grid grid-cols-3 gap-3">
          {DRILL_MINUTES.map((option) => (
            <label key={option} className="relative cursor-pointer">
              <input
                type="radio"
                name="minutes"
                value={option}
                checked={minutes === option}
                onChange={() => setMinutes(option)}
                className="peer sr-only"
              />
              <span className="block rounded-xl border border-slate-700 py-3 text-center text-slate-300 transition-colors peer-checked:border-emerald-400 peer-checked:bg-emerald-400/10 peer-checked:text-emerald-100 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-300 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-slate-950">
                {option} min
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        autoFocus={focusStart}
        className="w-full rounded-full bg-emerald-400 py-3 font-medium text-slate-950 transition-colors hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
      >
        Start
      </button>
    </form>
  )
}
