import { useEffect, useState } from 'react'
import { changeWork, settleWork } from './storage'
import type { WorkSession } from './work'

// The worker changes the session too, so the page reads it again every second.
export function useWork(saved: WorkSession | null) {
  const [seen, setSeen] = useState(() => ({ work: saved, now: Date.now() }))
  const show = (work: WorkSession | null) => setSeen({ work, now: Date.now() })
  const open = seen.work !== null

  useEffect(() => {
    if (!open) return
    const read = () => void settleWork(Date.now()).then(show)
    read()
    const id = setInterval(read, 1000)
    return () => clearInterval(id)
  }, [open])

  return { ...seen, setWork: (next: WorkSession | null) => void changeWork(() => next).then(show) }
}
