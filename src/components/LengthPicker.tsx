interface LengthPickerProps<T extends number> {
  legend: string
  options: readonly T[]
  chosen: T
  best?: Record<string, number>
  onChoose: (minutes: T) => void
}

export function LengthPicker<T extends number>(props: LengthPickerProps<T>) {
  const { legend, options, chosen, best, onChoose } = props
  return (
    <fieldset className="w-full">
      <legend className="mb-2 w-full text-center text-sm text-muted">{legend}</legend>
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
            <span className="flex h-full flex-col items-center justify-center rounded-xl border border-edge bg-black/25 py-3 text-center font-dial text-lg leading-none text-paper transition-colors hover:border-muted peer-checked:border-leaf peer-checked:bg-leaf/20 peer-checked:shadow-[inset_0_1px_0_#fff3] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-paper">
              {`${option} min `}
              {best?.[option] ? (
                <span className="mt-1 font-sans text-xs text-muted">{`Best ${best[option]}`}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
