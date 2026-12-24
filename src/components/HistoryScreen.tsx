import { useEffect, useState } from 'react'
import { worstHour, worstSite, type Slip, type SlipChoice } from '../history'
import { clearHistory, loadHistory } from '../storage'
import { QUIET } from './styles'

const CHOICES: Record<SlipChoice, string> = {
  none: 'No choice made',
  back: 'Back to work',
  allowed: 'Allowed 2 minutes',
  blocked: 'Blocked',
  pass: 'Learning pass',
}

const when = (at: number) =>
  new Date(at).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

export function HistoryScreen() {
  const [slips, setSlips] = useState<Slip[]>()
  const [sure, setSure] = useState(false)
  useEffect(() => void loadHistory().then((history) => setSlips(history.slips)), [])
  if (!slips) return null

  async function clear() {
    if (!sure) return setSure(true)
    await clearHistory()
    setSlips([])
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-8 py-20">
      <h1 className="text-4xl font-light tracking-wide text-emerald-200">History</h1>
      {slips.length === 0 ? (
        <p className="text-slate-400">No slips in the last 30 days.</p>
      ) : (
        <>
          <dl className="grid w-full grid-cols-2 gap-6 text-center">
            <Fact name="Worst site" value={worstSite(slips)} />
            <Fact name="Worst time" value={worstHour(slips)} />
          </dl>
          <ul className="w-full divide-y divide-slate-800">
            {slips.toReversed().map((slip) => (
              <li key={slip.id} className="py-3">
                <div className="flex justify-between gap-3">
                  <span className="min-w-0 text-slate-200 wrap-break-word">{slip.site}</span>
                  <span className="shrink-0 text-sm text-slate-400">{when(slip.at)}</span>
                </div>
                <p className="text-sm text-slate-400">{CHOICES[slip.choice]}</p>
              </li>
            ))}
          </ul>
          <button type="button" onClick={clear} className={QUIET}>
            {sure ? 'Clear it for good' : 'Clear history'}
          </button>
        </>
      )}
    </div>
  )
}

const Fact = ({ name, value }: { name: string; value?: string }) => (
  <div>
    <dt className="text-sm text-slate-400">{name}</dt>
    <dd className="mt-1 text-lg text-emerald-100 wrap-break-word">{value}</dd>
  </div>
)
