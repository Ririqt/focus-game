import { useState, type FormEvent } from 'react'
import { APP_NAME, DEFAULT_MINUTES, DRILL_MINUTES, type DrillMinutes } from '../config'
import type { Best } from '../score'
import { LengthPicker } from './LengthPicker'
import { Plant } from './Plant'
import { Room } from './Room'
import { PRIMARY, SMALL, TITLE } from './styles'

interface IdleScreenProps {
  onStart: (minutes: DrillMinutes) => void
  noise: { on: boolean; toggle: () => void }
  eyes: { on: boolean; toggle: () => void; text: string | false }
  focusStart?: boolean
  note?: string
  best: Best
  streak?: string
}

export function IdleScreen({ onStart, noise, eyes, focusStart, note, streak, best }: IdleScreenProps) {
  const [minutes, setMinutes] = useState<DrillMinutes>(DEFAULT_MINUTES)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onStart(minutes)
  }

  const title = (
    <>
      <h1 className={TITLE}>{APP_NAME}</h1>
      <p className="mt-1 text-sm text-paper/80">Keep your eyes here. Let the plant grow.</p>
      {streak && <p className="mt-1 text-sm text-leaf-bright">{streak}</p>}
      {note && (
        <p role="status" className="mt-1 text-sm text-gold">
          {note}
        </p>
      )}
    </>
  )

  return (
    <Room top={title} object={<Plant growth={0} seed={1} />}>
      <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col items-center gap-4">
        <LengthPicker legend="Drill length" options={DRILL_MINUTES} chosen={minutes} best={best} onChoose={setMinutes} />

        <div className="text-center">
          <div className="flex justify-center gap-3">
            <button type="button" role="switch" aria-checked={eyes.on} onClick={eyes.toggle} className={SMALL}>
              Eye check
            </button>
            <button type="button" role="switch" aria-checked={noise.on} onClick={noise.toggle} className={SMALL}>
              Background noise
            </button>
          </div>
          <p aria-live="polite" className="mt-2 text-sm text-muted">
            {eyes.text || 'Eye check dims the plant when you look away for 5 seconds. No video is saved or sent.'}
          </p>
        </div>

        <button type="submit" autoFocus={focusStart} className={`${PRIMARY} w-full`}>
          Start
        </button>
      </form>
    </Room>
  )
}
