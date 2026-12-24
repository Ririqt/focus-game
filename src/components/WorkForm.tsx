import { useEffect, useState, type FormEvent } from 'react'
import { DEFAULT_WORK_MINUTES, WORK_MINUTES, type WorkMinutes } from '../config'
import { loadCheckIns, saveCheckIns } from '../storage'
import { AiStatus } from './AiStatus'
import { LengthPicker } from './LengthPicker'
import { SiteList } from './SiteList'
import { FIELD, PRIMARY } from './styles'

interface WorkFormProps {
  task: string // from the last round, after "Not yet"
  streak?: string
  onStart: (task: string, minutes: WorkMinutes, checkIns: boolean) => void
}

export function WorkForm({ task: lastTask, streak, onStart }: WorkFormProps) {
  const [task, setTask] = useState(lastTask)
  const [minutes, setMinutes] = useState<WorkMinutes>(DEFAULT_WORK_MINUTES)

  const [checkIns, setCheckIns] = useState(true)
  useEffect(() => void loadCheckIns().then(setCheckIns), [])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (task.trim()) onStart(task.trim(), minutes, checkIns)
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-8 py-20">
      <form onSubmit={submit} className="flex flex-col items-center gap-10">
        <div className="text-center">
          <h1 className="text-4xl font-light tracking-wide text-emerald-200">Work lock</h1>
          <p className="mt-3 text-sm text-slate-400">One task, one stretch of time.</p>
          {streak && <p className="mt-3 text-sm text-emerald-100">{streak}</p>}
        </div>
        <label className="w-full text-center text-sm text-slate-400">
          Your task
          <input
            type="text"
            required
            autoFocus
            maxLength={120}
            value={task}
            onChange={(event) => setTask(event.target.value)}
            placeholder="Write chapter 2"
            className={`${FIELD} mt-3 text-base`}
          />
        </label>
        <LengthPicker legend="Length" options={WORK_MINUTES} chosen={minutes} onChoose={setMinutes} />
        <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={checkIns}
            onChange={(event) => {
              setCheckIns(event.target.checked)
              void saveCheckIns(event.target.checked)
            }}
            className="size-5 accent-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          />
          Ask now and then if I am still on it
        </label>
        <button type="submit" className={`${PRIMARY} w-full`}>
          Start work lock
        </button>
      </form>
      <SiteList />
      <AiStatus />
    </div>
  )
}
