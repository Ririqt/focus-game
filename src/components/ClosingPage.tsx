import { useEffect, useRef, useState } from 'react'
import { formatClock } from '../session'
import { closeTab } from '../tabs'
import { Shell } from './Shell'
import { PRIMARY } from './styles'

// After a video with a pass: a warning, then the tab closes.
export function ClosingPage({ closes }: { closes: number }) {
  const [left, setLeft] = useState(() => Math.max(0, closes - Date.now()))
  const closed = useRef(false)

  useEffect(() => {
    const timer = setInterval(() => {
      const left = Math.max(0, closes - Date.now())
      setLeft(left)
      if (left || closed.current) return
      closed.current = true
      void closeTab()
    }, 1000)
    return () => clearInterval(timer)
  }, [closes])

  return (
    <Shell title="The video is over. This tab closes in">
      <div role="timer" className="text-7xl font-light tabular-nums text-emerald-100">
        {formatClock(left)}
      </div>
      <button type="button" autoFocus onClick={closeTab} className={PRIMARY}>
        Back to work
      </button>
    </Shell>
  )
}
