import { describe, expect, it } from 'vitest'
import { FIRST_CLIMB } from './schedule'
import { IDLE_SESSION, sessionReducer } from './session'
import { countDrill, loadClimb, loadSession, loadStreak, saveClimb, saveSession } from './storage'
import { NO_STREAK } from './streak'

const start = { type: 'start', now: 1000, durationMs: 300_000, id: 'a', seed: 7, climb: FIRST_CLIMB } as const
const drill = { ...sessionReducer(IDLE_SESSION, start), caught: [25_000] }

describe('storage', () => {
  it('gives back the running drill, caught dewdrops included', async () => {
    await saveSession(drill)
    expect(await loadSession()).toEqual(drill)
  })

  it('forgets a drill that is over', async () => {
    await saveSession(drill)
    await saveSession({ ...drill, phase: 'completed' })
    expect(await loadSession()).toBeNull()
  })

  it('ignores what it cannot use', async () => {
    const bad = ['{oops', 'null', JSON.stringify({ ...drill, schemaVersion: 2 })]
    bad.push(JSON.stringify({ ...drill, phase: 'idle' }), JSON.stringify({ ...drill, baits: 0 }))
    // Saved before the dewdrops climbed.
    bad.push(JSON.stringify({ ...drill, climb: undefined }))
    for (const text of bad) {
      localStorage.setItem('bait-block:session', text)
      expect(await loadSession()).toBeNull()
    }
  })
})

describe('streak storage', () => {
  const noon = new Date(2026, 11, 18, 12).getTime()

  it('builds on what is stored, not on what a caller remembers', async () => {
    await countDrill(noon)
    expect(await countDrill(noon)).toMatchObject({ current: 1, totalSessions: 2 })
    expect(await loadStreak()).toMatchObject({ totalSessions: 2 })
  })

  it('starts over from what it cannot use', async () => {
    const good = { current: 1, best: 1, lastCompletedDay: '2026-12-18', totalSessions: 1 }
    const bad = ['{oops', 'null', '{}', JSON.stringify({ ...good, current: '1' })]
    bad.push(JSON.stringify({ ...good, lastCompletedDay: 7 }))
    for (const text of bad) {
      localStorage.setItem('bait-block:streak', text)
      expect(await loadStreak()).toEqual(NO_STREAK)
    }
  })
})

describe('dewdrop level storage', () => {
  it('gives back the saved level', async () => {
    expect(await loadClimb()).toEqual(FIRST_CLIMB)
    await saveClimb([[1, 20], [21, 46]])
    expect(await loadClimb()).toEqual([[1, 20], [21, 46]])
  })

  it('starts over from what it cannot use', async () => {
    const bad = ['{oops', 'null', '[]', '[[0, 20]]', '[[30, 20]]', '[[1, 2, 3]]', '[[1.5, 20]]']
    for (const text of bad) {
      localStorage.setItem('bait-block:climb', text)
      expect(await loadClimb()).toEqual(FIRST_CLIMB)
    }
  })
})
