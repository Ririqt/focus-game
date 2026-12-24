import type { ReactNode } from 'react'
import { workGrowth, type WorkSession } from '../work'
import { Plant } from './Plant'
import { Room } from './Room'

interface ShellProps {
  title: string
  work?: WorkSession | null // its plant, as far as it has grown
  now?: number
  children: ReactNode
}

export function Shell({ title, work, now = 0, children }: ShellProps) {
  const growth = work ? workGrowth(work, now) : 0
  return (
    <main>
      <Room light={growth} object={work && <Plant growth={growth} seed={work.startedAt} />}>
        <div className="flex w-full max-w-lg flex-col items-center gap-4 text-center">
          <h1 className="text-lg text-paper">{title}</h1>
          {children}
        </div>
      </Room>
    </main>
  )
}
