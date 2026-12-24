import { useState, type FormEvent } from 'react'
import { APP_NAME, DEFAULT_MINUTES, DRILL_MINUTES, type DrillMinutes } from '../config'
import { LengthPicker } from './LengthPicker'

const SWITCH =
  'rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 aria-checked:border-slate-300 aria-checked:bg-slate-300 aria-checked:text-slate-950'

interface IdleScreenProps {
  onStart: (minutes: DrillMinutes) => void
  noise: { on: boolean; toggle: () => void }
  eyes: { on: boolean; toggle: () => void; text: string | false }
  focusStart?: boolean
  note?: string
  streak?: string
}

export function IdleScreen({ onStart, noise, eyes, focusStart, note, streak }: IdleScreenProps) {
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

      <LengthPicker legend="Drill length" options={DRILL_MINUTES} chosen={minutes} onChoose={setMinutes} />

      <div className="text-center">
        <div className="flex justify-center gap-3">
          <button type="button" role="switch" aria-checked={eyes.on} onClick={eyes.toggle} className={SWITCH}>
            Eye check
          </button>
          <button type="button" role="switch" aria-checked={noise.on} onClick={noise.toggle} className={SWITCH}>
            Background noise
          </button>
        </div>
        <p aria-live="polite" className="mt-3 text-sm text-slate-400">
          {eyes.text || 'Eye check dims the plant when you look away for 5 seconds. No video is saved or sent.'}
        </p>
      </div>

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
