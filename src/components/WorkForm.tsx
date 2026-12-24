import { useEffect, useState, type FormEvent } from 'react'
import { DEFAULT_WORK_MINUTES, WORK_MINUTES, type WorkMinutes } from '../config'
import { loadCheckIns, saveCheckIns } from '../storage'
import { AiStatus } from './AiStatus'
import { LengthPicker } from './LengthPicker'
import { Plant } from './Plant'
import { Room } from './Room'
import { SiteList } from './SiteList'
import { FIELD, PRIMARY, TITLE } from './styles'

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

  const title = (
    <>
      <h1 className={TITLE}>Work lock</h1>
      <p className="mt-1 text-sm text-paper/80">One task, one stretch of time.</p>
      {streak && <p className="mt-1 text-sm text-leaf-bright">{streak}</p>}
    </>
  )

  return (
    <Room top={title} object={<Plant growth={0} seed={2} />}>
      <form onSubmit={submit} className="flex w-full max-w-md flex-col items-center gap-4">
        <label className="w-full text-center text-sm text-muted">
          Your task
          <input
            type="text"
            required
            autoFocus
            maxLength={120}
            value={task}
            onChange={(event) => setTask(event.target.value)}
            placeholder="Write chapter 2"
            className={`${FIELD} mt-2 text-base`}
          />
        </label>
        <LengthPicker legend="Length" options={WORK_MINUTES} chosen={minutes} onChoose={setMinutes} />
        <label className="flex cursor-pointer items-center gap-3 text-sm text-paper">
          <input
            type="checkbox"
            checked={checkIns}
            onChange={(event) => {
              setCheckIns(event.target.checked)
              void saveCheckIns(event.target.checked)
            }}
            className="size-5 accent-leaf focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-paper"
          />
          Ask now and then if I am still on it
        </label>
        <button type="submit" className={`${PRIMARY} w-full`}>
          Start work lock
        </button>
      </form>
      <div className="mt-6 flex w-full max-w-md flex-col gap-4">
        <SiteList />
        <AiStatus />
      </div>
    </Room>
  )
}
