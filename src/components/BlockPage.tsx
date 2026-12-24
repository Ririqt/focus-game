import { useEffect, useState } from 'react'
import type { Slip } from '../history'
import { formatClock } from '../session'
import { siteOf } from '../sites'
import { answerSlip, changeWork, loadHistory, settleWork } from '../storage'
import { closeTab } from '../tabs'
import { allowSite, isWorking, MAX_STRIKES, type WorkSession } from '../work'
import { PassForm } from './PassForm'
import { Shell } from './Shell'
import { PRIMARY, QUIET } from './styles'

interface Seen {
  work: WorkSession | null
  slip?: Slip
  now: number
}

interface BlockPageProps {
  search: string // which visit this is, written by the worker
  open: (url: string) => void
}

export function BlockPage({ search, open }: BlockPageProps) {
  const params = new URLSearchParams(search)
  const id = params.get('slip') ?? ''
  const site = params.get('site') ?? ''
  const from = params.get('from') ?? ''
  const address = siteOf(from, [site]) ? from : `https://${site}/`
  const [seen, setSeen] = useState<Seen>()

  // The strikes and the end of the work lock can change while this page is open.
  useEffect(() => {
    const read = async () => {
      const now = Date.now()
      const [work, { slips }] = await Promise.all([settleWork(now), loadHistory()])
      setSeen({ work, slip: slips.find((slip) => slip.id === id), now })
    }
    void read()
    const timer = setInterval(read, 1000)
    return () => clearInterval(timer)
  }, [id])

  async function back() {
    await answerSlip(id, 'back')
    await closeTab()
  }

  async function allow() {
    const now = Date.now()
    let allowed = false
    const work = await changeWork(async (work) => {
      const next = work && allowSite(work, site, now)
      // Each reminder is answered once, so an old one cannot be used again.
      allowed = next !== work && (await answerSlip(id, 'allowed'))
      return allowed ? next : work
    })
    if (allowed) open(address)
    else setSeen({ work, now })
  }

  if (!seen) return null
  const { work, slip, now } = seen

  if (!isWorking(work, now))
    return (
      <Shell title="The work lock is over." work={work} now={now}>
        <button type="button" onClick={() => open(address)} className={QUIET}>
          {`Open ${site}`}
        </button>
      </Shell>
    )

  const locked = work.strikes >= MAX_STRIKES
  return (
    <Shell title={locked ? `${site} is blocked until the work lock ends.` : 'You are working on'} work={work} now={now}>
      <p className="w-full text-4xl text-leaf-bright wrap-break-word">{work.task}</p>
      <p className="text-muted">
        {id
          ? `Visit ${work.strikes} to a blocked site. `
          : `${site} was already open. You can open it again from here when the work lock ends. `}
        {`${formatClock(work.endsAt - now)} left.`}
        {id && !locked && ` From visit ${MAX_STRIKES} on, they stay blocked.`}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" autoFocus onClick={back} className={PRIMARY}>
          Back to work
        </button>
        {!locked && slip?.choice === 'none' && (
          <button type="button" onClick={allow} className={QUIET}>
            Allow 2 minutes
          </button>
        )}
      </div>
      {siteOf(address, ['youtube.com']) && <PassForm work={work} slip={id} from={from} open={open} />}
    </Shell>
  )
}
