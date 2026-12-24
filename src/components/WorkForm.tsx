import { useState, type FormEvent } from 'react'
import { DEFAULT_WORK_MINUTES, WORK_MINUTES, type WorkMinutes } from '../config'
import { LengthPicker } from './LengthPicker'
import { SiteList } from './SiteList'
import { FIELD, PRIMARY } from './styles'

interface WorkFormProps {
  task: string // from the last round, after "Not yet"
  streak?: string
  onStart: (task: string, minutes: WorkMinutes) => void
}

export function WorkForm({ task: lastTask, streak, onStart }: WorkFormProps) {
  const [task, setTask] = useState(lastTask)
  const [minutes, setMinutes] = useState<WorkMinutes>(DEFAULT_WORK_MINUTES)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (task.trim()) onStart(task.trim(), minutes)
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
        <button type="submit" className={`${PRIMARY} w-full`}>
          Start work lock
        </button>
      </form>
      <SiteList />
    </div>
  )
}
