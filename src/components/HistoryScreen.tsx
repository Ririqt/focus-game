import { useEffect, useState } from 'react'
import { worstHour, worstSite, type History, type PassUse, type SlipChoice } from '../history'
import { clearHistory, loadHistory } from '../storage'
import { Room } from './Room'
import { QUIET, TITLE } from './styles'

const CHOICES: Record<SlipChoice, string> = {
  none: 'No choice made',
  back: 'Back to work',
  allowed: 'Allowed 2 minutes',
  blocked: 'Blocked',
  pass: 'Learning pass',
}

const VERDICTS: Record<PassUse['verdict'], string> = {
  related: 'Related',
  unrelated: 'Refused',
  overridden: 'You overruled the judge',
}

const when = (at: number) =>
  new Date(at).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

export function HistoryScreen() {
  const [history, setHistory] = useState<History>()
  const [sure, setSure] = useState(false)
  useEffect(() => void loadHistory().then(setHistory), [])
  if (!history) return null
  const { slips, passes } = history

  async function clear() {
    if (!sure) return setSure(true)
    await clearHistory()
    setHistory({ slips: [], passes: [] })
  }

  return (
    <Room top={<h1 className={TITLE}>History</h1>}>
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        {slips.length + passes.length === 0 ? (
          <p className="text-muted">No slips in the last 30 days.</p>
        ) : (
          <>
            {slips.length > 0 && (
              <dl className="grid w-full grid-cols-2 rounded-2xl border border-edge/60 bg-black/20 px-4 py-4 text-center">
                <Fact name="Worst site" value={worstSite(slips)} />
                <Fact name="Worst time" value={worstHour(slips)} />
              </dl>
            )}
            <ul className="w-full divide-y divide-edge/50">
              {slips.toReversed().map((slip) => (
                <Row key={slip.id} name={slip.site} at={slip.at} text={CHOICES[slip.choice]} />
              ))}
            </ul>
            {passes.length > 0 && (
              <section className="w-full">
                <h2 className="text-center text-sm text-muted">Learning passes</h2>
                <ul className="mt-2 divide-y divide-edge/50">
                  {passes.toReversed().map((pass) => (
                    <Row
                      key={pass.id}
                      name={pass.title}
                      at={pass.at}
                      text={`${VERDICTS[pass.verdict]}. Your reason: ${pass.reason}`}
                    />
                  ))}
                </ul>
              </section>
            )}
            <button type="button" onClick={clear} className={QUIET}>
              {sure ? 'Clear it for good' : 'Clear history'}
            </button>
          </>
        )}
      </div>
    </Room>
  )
}

const Row = ({ name, at, text }: { name: string; at: number; text: string }) => (
  <li className="py-3">
    <div className="flex justify-between gap-3">
      <span className="min-w-0 text-paper wrap-break-word">{name}</span>
      <span className="shrink-0 text-sm text-muted">{when(at)}</span>
    </div>
    <p className="text-sm text-muted wrap-break-word">{text}</p>
  </li>
)

const Fact = ({ name, value }: { name: string; value?: string }) => (
  <div>
    <dt className="text-sm text-muted">{name}</dt>
    <dd className="mt-1 font-dial text-xl text-leaf-bright wrap-break-word">{value}</dd>
  </div>
)
