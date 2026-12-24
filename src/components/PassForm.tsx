import { useState, type FormEvent } from 'react'
import { judge } from '../judge'
import { addPass, answerSlip, changeWork, overrideInHistory } from '../storage'
import { readVideo, videoIdOf, watchUrl } from '../video'
import { MAX_PASSES, overridePass, takePass, type WorkSession } from '../work'
import { FIELD, QUIET } from './styles'

interface PassFormProps {
  work: WorkSession
  slip: string
  from: string
  open: (url: string) => void
}

export function PassForm({ work, slip, from, open }: PassFormProps) {
  const [link, setLink] = useState(() => {
    const id = videoIdOf(from)
    return id ? watchUrl(id) : ''
  })
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [refused, setRefused] = useState<{ entry: string; videoId: string; text: string }>()
  const left = MAX_PASSES - work.passes.length

  async function play(videoId: string) {
    await answerSlip(slip, 'pass')
    open(watchUrl(videoId))
  }

  async function ask(videoId: string) {
    // Already granted: no second pass for the same video. Read now, as `work` can be a second old.
    const latest = await changeWork((work) => work)
    if (latest?.passes.some((pass) => pass.videoId === videoId && pass.granted)) return play(videoId)
    const video = await readVideo(videoId)
    if (!video) return setProblem('That video could not be read. No pass was used.')
    const { related, by } = await judge(work.task, reason, video)
    const entry = crypto.randomUUID()
    const at = Date.now()
    let used = false
    // Judging takes a while, so what is left is checked again here.
    await changeWork(async (work) => {
      const next = work && takePass(work, { videoId, seconds: video.seconds }, related, at)
      if (next === work) return work
      used = true
      const verdict = related ? 'related' : 'unrelated'
      await addPass({ id: entry, at, title: video.title, reason: reason.trim(), verdict })
      return next
    })
    if (!used) return setProblem('There is no pass left.')
    if (related) return play(videoId)
    const who = by === 'ai' ? 'The AI judge says' : 'By its words,'
    setRefused({ entry, videoId, text: `${who} "${video.title}" is not related to your task.` })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setProblem('')
    setRefused(undefined)
    const id = videoIdOf(link)
    if (!id) return setProblem('Paste the link of one video. Shorts and lists are not covered.')
    setBusy(true)
    await ask(id)
    setBusy(false)
  }

  async function override({ entry, videoId }: { entry: string; videoId: string }) {
    let granted = false
    await changeWork(async (work) => {
      const next = work && overridePass(work, videoId, Date.now())
      granted = next !== work
      if (granted) await overrideInHistory(entry)
      return next
    })
    if (!granted) return
    setRefused(undefined)
    await play(videoId)
  }

  return (
    <section className="w-full border-t border-slate-800 pt-8">
      <h2 className="text-slate-300">Need a video for this task?</h2>
      <p className="mt-1 text-sm text-slate-400">
        {left ? `Passes left: ${left}. Each one is for a single video.` : 'No passes left.'}
      </p>
      {left > 0 && (
        <form onSubmit={submit} className="mt-5 flex flex-col gap-4 text-left">
          <label className="text-sm text-slate-400">
            Video link
            <input
              type="text"
              required
              value={link}
              onChange={(event) => setLink(event.target.value)}
              className={`${FIELD} mt-2 text-base`}
            />
          </label>
          <label className="text-sm text-slate-400">
            Why do you need it?
            <input
              type="text"
              required
              maxLength={200}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={`${FIELD} mt-2 text-base`}
            />
          </label>
          <button type="submit" disabled={busy} className={`${QUIET} disabled:opacity-60`}>
            {busy ? 'Checking the video' : 'Ask for a pass'}
          </button>
        </form>
      )}
      <div role="alert" className="mt-4 text-sm text-amber-200">
        {problem}
        {refused?.text}
      </div>
      {refused && !work.overrideUsed && (
        <button type="button" onClick={() => override(refused)} className={`${QUIET} mt-4`}>
          The judge is wrong
        </button>
      )}
    </section>
  )
}
