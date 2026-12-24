// The work lock. See docs/superpowers/specs/2026-12-24-work-lock-design.md.
export interface WorkSession {
  schemaVersion: 1
  id: string
  task: string
  startedAt: number
  endsAt: number
  counted: boolean // added to the streak
}

interface WorkStart {
  task: string
  minutes: number
  now: number
  id: string
}

export const startWork = ({ task, minutes, now, id }: WorkStart): WorkSession => ({
  schemaVersion: 1,
  id,
  task,
  startedAt: now,
  endsAt: now + minutes * 60_000,
  counted: false,
})

export const isWorking = (work: WorkSession | null, now: number): work is WorkSession =>
  work !== null && now < work.endsAt
