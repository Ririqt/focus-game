import { afterEach, describe, expect, it, vi } from 'vitest'
import { FIRST_CLIMB } from './schedule'
import { IDLE_SESSION, sessionReducer } from './session'
import {
  countDrill,
  loadBest,
  loadClimb,
  loadEyeCheck,
  loadMuted,
  loadSession,
  loadStreak,
  saveBest,
  saveClimb,
  saveEyeCheck,
  saveMuted,
  saveSession,
} from './storage'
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

describe('inside the extension', () => {
  const noon = new Date(2026, 11, 24, 12).getTime()
  afterEach(() => vi.unstubAllGlobals())

  // Like Chrome's store, it answers later and keeps the order of the calls.
  function chromeStore() {
    const data = new Map<string, unknown>()
    const later = <T>(work: () => T) => new Promise<T>((done) => setTimeout(() => done(work())))
    const local = {
      get: (key: string) => later(() => (data.has(key) ? { [key]: data.get(key) } : {})),
      set: (items: object) =>
        later(() => Object.entries(items).forEach(([key, value]) => data.set(key, value))),
      remove: (key: string) => later(() => void data.delete(key)),
    }
    vi.stubGlobal('chrome', { storage: { local } })
    return data
  }

  it('keeps everything in the store of the extension', async () => {
    const data = chromeStore()
    await Promise.all([saveSession(drill), saveClimb([[1, 20], [21, 46]]), saveMuted(true)])
    await countDrill(noon)
    expect(await countDrill(noon)).toMatchObject({ totalSessions: 2 })
    expect(await loadSession()).toEqual(drill)
    expect(await loadClimb()).toEqual([[1, 20], [21, 46]])
    expect([await loadMuted(), await loadEyeCheck()]).toEqual([true, false])
    expect([data.size, localStorage.length]).toEqual([4, 0])
  })

  it('does not bring back a drill that was quit right after a save', async () => {
    chromeStore()
    await Promise.all([saveSession(drill), saveSession(IDLE_SESSION)])
    expect(await loadSession()).toBeNull()
  })

  it('carries on when the store refuses', async () => {
    const refuse = () => Promise.reject(new Error('Extension context invalidated.'))
    vi.stubGlobal('chrome', { storage: { local: { get: refuse, set: refuse, remove: refuse } } })
    await Promise.all([saveSession(drill), saveSession(IDLE_SESSION), saveEyeCheck(true), saveClimb([[1, 20]])])
    expect(await countDrill(noon)).toMatchObject({ totalSessions: 1 })
    expect(await loadSession()).toBeNull()
    expect(await loadStreak()).toEqual(NO_STREAK)
    expect(await loadClimb()).toEqual(FIRST_CLIMB)
    expect(await loadMuted()).toBe(false)
  })
})

it('keeps the best scores, and gives none for anything else', async () => {
  localStorage.clear()
  expect(await loadBest()).toEqual({})
  await saveBest({ 5: 120 })
  expect(await loadBest()).toEqual({ 5: 120 })
  for (const odd of ['[1]', '{"5":"x"}', '{"5":-1}', '3', '{']) {
    localStorage.setItem('bait-block:best-score', odd)
    expect(await loadBest()).toEqual({})
  }
})

it('opens a drill that was saved before there were scores', async () => {
  const { quick: _, ...old } = drill
  localStorage.setItem('bait-block:session', JSON.stringify(old))
  expect(await loadSession()).toEqual({ ...drill, quick: [] })
})
