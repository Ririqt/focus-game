import { describe, expect, it } from 'vitest'
import { IDLE_SESSION, sessionReducer } from './session'
import { loadSession, saveSession } from './storage'

const start = { type: 'start', now: 1000, durationMs: 300_000, id: 'a', seed: 7 } as const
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
    for (const text of bad) {
      localStorage.setItem('bait-block:session', text)
      expect(await loadSession()).toBeNull()
    }
  })
})
