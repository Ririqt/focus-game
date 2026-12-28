import { DRILL_MINUTES } from '../config'
import type { Best } from '../score'

const { min, max, limit } = DRILL_MINUTES

interface LengthSliderProps {
  minutes: string // as typed, so the box can be empty for a moment
  best: Best
  onChange: (minutes: string) => void
}

// Drag for the usual lengths, or type a longer one. The form does not start on a length out of range.
export function LengthSlider({ minutes, best, onChange }: LengthSliderProps) {
  const record = best[Number(minutes)]
  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="length" className="text-sm text-muted">
          Drill length
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="number"
            aria-label="Minutes"
            aria-describedby="length-hint"
            required
            min={min}
            max={limit}
            step={1}
            value={minutes}
            onChange={(event) => onChange(event.target.value)}
            className="w-20 rounded-xl border border-edge bg-black/30 px-3 py-1.5 text-center font-dial text-xl text-paper invalid:border-gold focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-paper"
          />
          min
        </label>
      </div>
      <input
        id="length"
        type="range"
        min={min}
        max={max}
        step={1}
        // Past the end of the slider the thumb rests at the end. An empty box leaves it at the start.
        value={Math.min(max, Math.max(min, Number(minutes)))}
        aria-valuetext={`${minutes || min} minutes`}
        onChange={(event) => onChange(event.target.value)}
        className="mt-3 h-6 w-full cursor-pointer accent-leaf focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-paper"
      />
      <div aria-hidden="true" className="flex justify-between font-dial text-sm text-muted">
        <span>{min}</span>
        <span>{max}</span>
      </div>
      <p id="length-hint" className="text-center text-sm text-muted">
        {record ? `Best for ${Number(minutes)} minutes: ${record}` : `Want longer? Type up to ${limit} minutes.`}
      </p>
    </div>
  )
}
