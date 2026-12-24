import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import manifest from '../public/manifest.json'
import { APP_NAME } from './config'
import { changeWork, loadHistory, loadStreak, loadWork } from './storage'
import { fakeChrome, fakeLocks } from './test/chrome'
import { allowSite, startWork, takePass } from './work'

let fake: ReturnType<typeof fakeChrome>
const HOME = 'chrome-extension://id/index.html'
const fresh = (checkIns: unknown = false) =>
  startWork({ task: 'Read', minutes: 25, now: Date.now(), id: 'w', checkIns: checkIns === true })
// Past its first moment, when the tabs that were already open are dealt with.
const work = (checkIns: unknown = false) => ({ ...fresh(checkIns), swept: true })

beforeEach(async () => {
  fake = fakeChrome()
  fakeLocks()
  vi.resetModules()
  await import('./background')
  // It looks for a work lock as soon as it starts. Let that finish first.
  await vi.waitFor(() => expect(fake.chrome.alarms.clear).toHaveBeenCalled())
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('asks for little, and lets the page run WebAssembly but not eval', () => {
  expect(manifest).toMatchObject({ manifest_version: 3, name: APP_NAME })
  expect(manifest.permissions).toEqual(['storage', 'alarms', 'tabs', 'notifications'])
  expect(manifest.host_permissions).toEqual(['https://www.youtube.com/*'])
  const policy = manifest.content_security_policy.extension_pages
  expect(policy).toContain("script-src 'self' 'wasm-unsafe-eval';")
  expect(policy).toMatch(/connect-src 'self' https:\/\/www\.youtube\.com$/)
})

describe('the toolbar icon', () => {
  it('opens the drill', async () => {
    await fake.fire('click')
    expect(fake.chrome.tabs.create).toHaveBeenCalledExactlyOnceWith({ url: 'index.html' })
  })

  it('goes back to a drill that is already open, not to a reminder', async () => {
    fake.contexts.push({ tabId: 5, windowId: 1, documentUrl: 'chrome-extension://id/block.html' })
    fake.contexts.push({ tabId: 7, windowId: 3, documentUrl: HOME })
    await fake.fire('click')
    expect(fake.chrome.tabs.create).not.toHaveBeenCalled()
    expect(fake.chrome.tabs.update).toHaveBeenCalledWith(7, { active: true })
    expect(fake.chrome.windows.update).toHaveBeenCalledWith(3, { focused: true })
  })

  it('opens a new one when the old tab has just been closed', async () => {
    fake.contexts.push({ tabId: 7, windowId: 3, documentUrl: HOME })
    fake.chrome.tabs.update.mockRejectedValueOnce(new Error('No tab with id: 7.'))
    await fake.fire('click')
    expect(fake.chrome.tabs.create).toHaveBeenCalledOnce()
  })

  it('opens one drill on a double click', async () => {
    await Promise.all([fake.fire('click'), fake.fire('click')])
    expect(fake.chrome.tabs.create).toHaveBeenCalledOnce()
  })
})

it('wakes when the work lock ends, and counts it', async () => {
  const now = await changeWork(work)
  await fake.fire('changed', { 'bait-block:work': {} })
  expect(fake.chrome.alarms.create).toHaveBeenLastCalledWith('wake', { when: now!.endsAt })
  await changeWork((now) => ({ ...now!, endsAt: Date.now() }))
  await fake.fire('alarm')
  expect(fake.chrome.alarms.clear).toHaveBeenLastCalledWith('wake')
  expect(await loadStreak()).toMatchObject({ totalSessions: 1 })
})

it('sets a lost alarm again whenever Chrome starts it', async () => {
  const now = await changeWork(work)
  vi.resetModules()
  await import('./background')
  await vi.waitFor(() =>
    expect(fake.chrome.alarms.create).toHaveBeenLastCalledWith('wake', { when: now!.endsAt }),
  )
})

describe('blocked sites', () => {
  const visit = (id: number, url: string) => {
    fake.tabs.splice(0, fake.tabs.length, ...fake.tabs.filter((tab) => tab.id !== id), { id, windowId: 1, url })
    return fake.fire('updated', id, { url })
  }
  const urls = () => fake.tabs.map((tab) => tab.url)
  const strikes = async () => (await loadWork())?.strikes

  it('turns a visit into one strike, however often Chrome reports it', async () => {
    await changeWork(work)
    await Promise.all([
      visit(1, 'https://www.youtube.com/watch?v=abc'),
      fake.fire('activated', { tabId: 1 }),
      fake.fire('updated', 1, { status: 'loading' }),
    ])
    expect(await strikes()).toBe(1)
    const shown = new URL(urls()[0])
    expect(shown.pathname).toBe('/block.html')
    expect(shown.searchParams.get('from')).toBe('https://www.youtube.com/watch?v=abc')
    const { slips } = await loadHistory()
    expect(slips).toEqual([
      { id: shown.searchParams.get('slip'), at: expect.any(Number), site: 'youtube.com', choice: 'none' },
    ])
  })

  it('sends tabs that were already open to the reminder, without a strike or a slip', async () => {
    const open = ['https://www.youtube.com/watch?v=abc', 'https://reddit.com/', 'https://example.com/']
    fake.tabs.push(...open.map((url, i) => ({ id: i + 1, windowId: i + 1, url })))
    await changeWork(fresh)
    // Even if a tab reports first.
    await Promise.all([fake.fire('updated', 1, { status: 'loading' }), fake.fire('changed', { 'bait-block:work': {} })])
    expect(urls().map((url) => url.includes('block.html'))).toEqual([true, true, false])
    expect(new URL(urls()[0]).searchParams.get('from')).toBe(open[0])
    expect(await strikes()).toBe(0)
    expect((await loadHistory()).slips).toEqual([])
    // Only at the start: from now on a visit is a visit.
    await visit(3, 'https://reddit.com/')
    expect(await strikes()).toBe(1)
  })

  it('closes the door on the third visit', async () => {
    await changeWork(work)
    await visit(1, 'https://reddit.com/')
    await visit(1, 'https://x.com/home')
    await visit(1, 'https://reddit.com/r/all')
    expect((await loadHistory()).slips.map((slip) => slip.choice)).toEqual(['none', 'none', 'blocked'])
  })

  it('leaves other sites alone, and everything outside a work lock', async () => {
    await visit(1, 'https://www.youtube.com/')
    await changeWork(work)
    await visit(2, 'https://www.netflix.com/')
    await changeWork((now) => ({ ...now!, endsAt: Date.now() - 1 }))
    await visit(3, 'https://www.reddit.com/')
    expect(urls().filter((url) => url.includes('block.html'))).toEqual([])
    expect((await loadHistory()).slips).toEqual([])
  })

  it('lets one site through for 2 minutes, then sends all its tabs back as one strike', async () => {
    vi.useFakeTimers()
    await changeWork(work)
    await visit(1, 'https://www.reddit.com/')
    const until = Date.now() + 120_000
    await changeWork((now) => allowSite(now!, 'reddit.com', Date.now()))
    await visit(1, 'https://www.reddit.com/')
    await visit(2, 'https://old.reddit.com/r/all')
    await visit(3, 'https://example.com/')
    expect(await strikes()).toBe(1)
    await fake.fire('changed', { 'bait-block:work': {} })
    expect(fake.chrome.alarms.create).toHaveBeenLastCalledWith('wake', { when: until })

    vi.setSystemTime(until)
    await fake.fire('alarm')
    expect(urls().map((url) => url.includes('block.html'))).toEqual([true, true, false])
    expect(await strikes()).toBe(2)
    expect((await loadHistory()).slips).toHaveLength(2)
    expect((await loadWork())!.allowed).toBeNull()
  })
})

describe('a video with a pass', () => {
  const [VIDEO, OTHER] = ['dQw4w9WgXcQ', 'AAAAAAAAAAA'].map((id) => `https://www.youtube.com/watch?v=${id}`)
  const ended = (seconds: number) =>
    fake.fire('message', { type: 'videoEnded', seconds }, { tab: { id: 1 } })

  beforeEach(async () => {
    await changeWork((now) => takePass(now ?? work(), { videoId: 'dQw4w9WgXcQ', seconds: 213 }, true, Date.now()))
    fake.tabs.push({ id: 1, windowId: 1, url: VIDEO })
  })

  it('plays, and when it ends the tab gets a 60 second warning, not a strike', async () => {
    await fake.fire('updated', 1, { url: VIDEO })
    // An ad in the same player ends long before the video could.
    await ended(15)
    expect(fake.tabs[0].url).toBe(VIDEO)
    await ended(212.6)
    const closes = Number(new URL(fake.tabs[0].url).searchParams.get('closes'))
    expect(closes - Date.now()).toBeGreaterThan(59_000)
    expect(closes - Date.now()).toBeLessThanOrEqual(60_000)
    expect((await loadWork())!.strikes).toBe(0)
  })

  it('keeps playing when "Allow 2 minutes" runs out in another tab', async () => {
    vi.useFakeTimers()
    fake.tabs.push({ id: 2, windowId: 1, url: OTHER })
    await changeWork((now) => allowSite(now!, 'youtube.com', Date.now()))
    vi.setSystemTime(Date.now() + 120_000)
    await fake.fire('alarm')
    expect(fake.tabs.map((tab) => tab.url)).toEqual([VIDEO, expect.stringContaining('block.html?slip=')])
  })

  it('covers that video only', async () => {
    fake.tabs[0].url = OTHER
    await ended(213)
    expect(fake.tabs[0].url).toBe(OTHER)
    await fake.fire('updated', 1, { url: OTHER })
    expect(fake.tabs[0].url).toContain('block.html?slip=')
  })
})

describe('notifications', () => {
  const shown = () =>
    vi.mocked(fake.chrome.notifications.create).mock.calls.map((call) => (call as unknown[])[1])
  const MINUTE = 60_000

  it('asks "Still on it?" when it is due, once after a long sleep, and plans the next', async () => {
    vi.useFakeTimers()
    const { nextCheckAt } = (await changeWork(() => work(true)))!
    await fake.fire('alarm')
    expect(shown()).toEqual([])
    expect(fake.chrome.alarms.create).toHaveBeenLastCalledWith('wake', { when: nextCheckAt })
    vi.setSystemTime(nextCheckAt! + 10 * MINUTE)
    await Promise.all([fake.fire('alarm'), fake.fire('alarm')])
    expect(shown()).toEqual([expect.objectContaining({ title: 'Still on "Read"?' })])
    const next = (await loadWork())!.nextCheckAt
    expect(next === null || next >= Date.now() + 3 * MINUTE).toBe(true)
  })

  it('stays quiet when that is off, and tells the end once', async () => {
    vi.useFakeTimers()
    await changeWork(work)
    vi.setSystemTime(Date.now() + 24 * MINUTE)
    await fake.fire('alarm')
    expect(shown()).toEqual([])
    vi.setSystemTime(Date.now() + MINUTE)
    await fake.fire('alarm')
    await fake.fire('startup')
    expect(shown()).toEqual([expect.objectContaining({ title: 'Time is up', message: 'Done with "Read"?' })])
  })

  it('opens the drill page when one is clicked', async () => {
    await fake.fire('notified', 'work')
    expect(fake.chrome.tabs.create).toHaveBeenCalledOnce()
  })
})
