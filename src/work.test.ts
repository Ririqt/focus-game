import { beforeEach, expect, it } from 'vitest'
import { DEFAULT_SITES } from './config'
import { cleanSite } from './sites'
import { addSlip, answerSlip, changeWork, loadHistory, loadStreak, loadWork, settleWork } from './storage'
import { fakeLocks } from './test/chrome'
import { allowSite, blockedSite, isWorking, nextCheck, overridePass, startWork, takePass, workGrowth } from './work'

const START = new Date(2026, 11, 28, 9).getTime()
const work = startWork({ task: 'Write chapter 2', minutes: 25, now: START, id: 'w', checkIns: false })
const END = START + 25 * 60_000

beforeEach(fakeLocks)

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

it('matches a site and its subdomains, and nothing that only looks like it', () => {
  const site = (url: string) => blockedSite(work, DEFAULT_SITES, url, START)
  expect(site('https://www.youtube.com/watch?v=1')).toBe('youtube.com')
  expect(site('http://YOUTUBE.com./')).toBe('youtube.com')
  expect(site('https://x.com/home')).toBe('x.com')
  const fine = ['https://netflix.com/', 'https://x.com.example.org/', 'https://example.org/?u=x.com']
  for (const url of [...fine, 'chrome://newtab/', 'about:blank', 'nonsense', '']) expect(site(url)).toBeUndefined()
})

it('allows one site for 2 minutes, and no more after the third strike', () => {
  const allowed = allowSite({ ...work, strikes: 2 }, 'x.com', START)
  const site = (url: string, now: number) => blockedSite(allowed, DEFAULT_SITES, url, now)
  expect(site('https://x.com/', START + 119_999)).toBeUndefined()
  expect(site('https://x.com/', START + 120_000)).toBe('x.com')
  expect(site('https://reddit.com/', START)).toBe('reddit.com')
  const third = { ...work, strikes: 3 }
  expect(allowSite(third, 'x.com', START)).toBe(third)
  // Nor once the work lock is over.
  expect(allowSite(work, 'x.com', END)).toBe(work)
})

it('reads a site out of whatever is typed', () => {
  expect(cleanSite(' https://www.Example.com/some/page?x=1 ')).toBe('example.com')
  expect(cleanSite('news.example.com')).toBe('news.example.com')
  for (const bad of ['', 'youtube', 'two words', 'http://']) expect(cleanSite(bad)).toBeUndefined()
})

it('keeps what was chosen, for 30 days', async () => {
  const DAY = 86_400_000
  const slip = (id: string, at: number) => ({ id, at, site: 'x.com', choice: 'none' as const })
  await addSlip(slip('old', Date.now() - 31 * DAY))
  await addSlip(slip('a', Date.now() - 29 * DAY))
  await addSlip(slip('b', Date.now()))
  expect(await answerSlip('b', 'allowed')).toBe(true)
  // The first answer stands.
  expect(await answerSlip('b', 'back')).toBe(false)
  expect((await loadHistory()).slips.map(({ id, choice }) => [id, choice])).toEqual([['a', 'none'], ['b', 'allowed']])
})

it('checks in after 3 to 8 minutes, and not past the end', () => {
  const MINUTE = 60_000
  expect(nextCheck(START, END, 0)).toBe(START + 3 * MINUTE)
  expect(nextCheck(START, END, 0.999999)).toBeLessThanOrEqual(START + 8 * MINUTE)
  expect(nextCheck(END - 3 * MINUTE, END, 0)).toBeNull()
})

it('gives 3 passes, granted or not, and one override', () => {
  const video = (videoId: string) => ({ videoId, seconds: 60 })
  const one = takePass(work, video('a'), false, START)
  const two = takePass(one, video('b'), false, START)
  const fixed = overridePass(two, 'a', START)
  expect(fixed.passes.map((pass) => pass.granted)).toEqual([true, false])
  expect(overridePass(fixed, 'b', START)).toBe(fixed)
  const three = takePass(fixed, video('c'), true, START)
  expect(takePass(three, video('d'), true, START)).toBe(three)
  expect(takePass(work, video('a'), true, END)).toBe(work)
})

it('grows its plant with the time that has passed', () => {
  const work = startWork({ task: 'Read', minutes: 25, now: 0, id: 'w', checkIns: false })
  expect([-1, 0, 750_000, 1_500_000, 9e9].map((now) => workGrowth(work, now))).toEqual([0, 0, 0.5, 1, 1])
})
