interface LengthPickerProps<T extends number> {
  legend: string
  options: readonly T[]
  chosen: T
  onChoose: (minutes: T) => void
}

export function LengthPicker<T extends number>(props: LengthPickerProps<T>) {
  const { legend, options, chosen, onChoose } = props
  return (
    <fieldset className="w-full">
      <legend className="mb-3 w-full text-center text-sm text-slate-400">{legend}</legend>
      <div className="grid grid-cols-3 gap-3">
        {options.map((option) => (
          <label key={option} className="relative cursor-pointer">
            <input
              type="radio"
              name="minutes"
              value={option}
              checked={chosen === option}
              onChange={() => onChoose(option)}
              className="peer sr-only"
            />
            <span className="block rounded-xl border border-slate-700 py-3 text-center text-slate-300 transition-colors peer-checked:border-emerald-400 peer-checked:bg-emerald-400/10 peer-checked:text-emerald-100 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-300 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-slate-950">
              {option} min
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
