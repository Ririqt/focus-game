import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { changeWork, loadStreak, loadWork, settleWork } from './storage'
import { isWorking, startWork } from './work'

const START = new Date(2026, 11, 28, 9).getTime()
const work = startWork({ task: 'Write chapter 2', minutes: 25, now: START, id: 'w' })
const END = START + 25 * 60_000

beforeEach(() => {
  // Web Locks as the browser has them: one holder at a time for each name.
  const last = new Map<string, Promise<unknown>>()
  const request = (name: string, job: () => Promise<unknown>) => {
    const turn = (last.get(name) ?? Promise.resolve()).then(job)
    last.set(name, turn.catch(() => {}))
    return turn
  }
  vi.stubGlobal('navigator', { locks: { request } })
})
afterEach(() => vi.unstubAllGlobals())

it('runs until its end', () => {
  expect(work).toMatchObject({ task: 'Write chapter 2', endsAt: END, counted: false })
  expect([isWorking(work, END - 1), isWorking(work, END), isWorking(null, START)]).toEqual([true, false, false])
})

it('counts for the streak once, even when the page and the worker both see the end', async () => {
  await changeWork(() => work)
  await settleWork(END - 1)
  expect(await loadStreak()).toMatchObject({ totalSessions: 0 })
  await Promise.all([settleWork(END), settleWork(END + 5)])
  expect(await loadStreak()).toMatchObject({ totalSessions: 1, lastCompletedDay: '2026-12-28' })
  expect(await loadWork()).toMatchObject({ counted: true })
})

it('ignores a saved session it cannot use', async () => {
  for (const bad of ['{oops', '{}', JSON.stringify({ ...work, schemaVersion: 2 }), JSON.stringify({ ...work, endsAt: 'x' })]) {
    localStorage.setItem('bait-block:work', bad)
    expect(await loadWork()).toBeNull()
  }
})

it('makes changes one after another, so none is lost', async () => {
  await changeWork(() => work)
  const longer = () => changeWork((now) => now && { ...now, endsAt: now.endsAt + 1 })
  await Promise.all([longer(), longer(), longer()])
  expect(await loadWork()).toMatchObject({ endsAt: END + 3 })
})
