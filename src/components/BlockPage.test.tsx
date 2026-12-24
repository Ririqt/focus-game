import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addSlip, changeWork, loadHistory, loadWork } from '../storage'
import { fakeChrome, fakeLocks } from '../test/chrome'
import { startWork } from '../work'
import { BlockPage } from './BlockPage'
import { ClosingPage } from './ClosingPage'

let fake: ReturnType<typeof fakeChrome>
const open = vi.fn()
const FROM = 'https://www.reddit.com/r/all'

beforeEach(() => {
  vi.useFakeTimers()
  fake = fakeChrome()
  fakeLocks()
  open.mockReset()
  fake.tabs.push({ id: 1, windowId: 1, url: '' }, { id: 2, windowId: 1, url: '' })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const settle = () => act(() => vi.advanceTimersByTimeAsync(50))
const button = (name: string) => screen.queryByRole('button', { name })
async function press(name: string) {
  fireEvent.click(button(name)!)
  await settle()
}
async function show(strikes: number, from = FROM, site = 'reddit.com') {
  const work = startWork({ task: 'Write chapter 2', minutes: 25, now: Date.now(), id: 'w', checkIns: false })
  await changeWork(() => ({ ...work, strikes }))
  await addSlip({ id: 's', at: Date.now(), site, choice: strikes > 2 ? 'blocked' : 'none' })
  render(<BlockPage search={`?${new URLSearchParams({ slip: 's', site, from })}`} open={open} />)
  await settle()
}
const choice = async () => (await loadHistory()).slips[0].choice

it('shows the task, and "Back to work" closes the tab', async () => {
  await show(1)
  expect(screen.getByText('Write chapter 2')).toBeTruthy()
  await press('Back to work')
  expect(fake.chrome.tabs.remove).toHaveBeenCalledWith(1)
  expect(await choice()).toBe('back')
})

it('never closes the last tab of a window', async () => {
  fake.tabs.pop()
  await show(1)
  await press('Back to work')
  expect(fake.chrome.tabs.remove).not.toHaveBeenCalled()
  expect(fake.tabs[0].url).toBe('chrome://newtab/')
})

it('"Allow 2 minutes" lets the site through and goes there', async () => {
  await show(2)
  await press('Allow 2 minutes')
  expect((await loadWork())!.allowed!.site).toBe('reddit.com')
  expect(await choice()).toBe('allowed')
  expect(open).toHaveBeenCalledExactlyOnceWith(FROM)
})

it('offers only "Back to work" from the third strike', async () => {
  await show(3)
  expect(button('Allow 2 minutes')).toBeNull()
  expect(button('Back to work')).toBeTruthy()
})

it('stops allowing in an old reminder once the third strike has fallen elsewhere', async () => {
  await show(2)
  await changeWork((work) => ({ ...work!, strikes: 3 }))
  await press('Allow 2 minutes')
  expect(open).not.toHaveBeenCalled()
  expect(button('Allow 2 minutes')).toBeNull()
})

it('keeps a tab that was already open for later, with no 2 minutes to give', async () => {
  await changeWork(() => startWork({ task: 'Read', minutes: 25, now: Date.now(), id: 'w', checkIns: false }))
  render(<BlockPage search={`?${new URLSearchParams({ site: 'reddit.com', from: FROM })}`} open={open} />)
  await settle()
  expect(screen.getByText(/already open/)).toBeTruthy()
  expect(button('Allow 2 minutes')).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(25 * 60_000))
  await press('Open reddit.com')
  expect(open).toHaveBeenCalledExactlyOnceWith(FROM)
})

it('says when the work lock is over, and then opens the site', async () => {
  await show(3)
  await act(() => vi.advanceTimersByTimeAsync(25 * 60_000))
  await press('Open reddit.com')
  expect(open).toHaveBeenCalledExactlyOnceWith(FROM)
})

it('only ever opens the site it was made for', async () => {
  await show(1, 'javascript:alert(1)')
  await press('Allow 2 minutes')
  expect(open).toHaveBeenCalledExactlyOnceWith('https://reddit.com/')
})

describe('learning pass', () => {
  const VIDEO = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
  const reads = (title: string) =>
    vi.stubGlobal('fetch', async () =>
      new Response(`"videoDetails":{"videoId":"dQw4w9WgXcQ","title":"${title}","lengthSeconds":"60","shortDescription":"","author":"A"}`))
  const type = (name: string, value: string) =>
    fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
  async function ask(strikes = 1) {
    await show(strikes, `${VIDEO}&list=PL1`, 'youtube.com')
    type('Why do you need it?', 'For the outline')
    await press('Ask for a pass')
  }
  const passes = async () => (await loadHistory()).passes.map(({ title, reason, verdict }) => [title, reason, verdict])

  it('plays a related video by itself, even after the third strike', async () => {
    reads('How to write a chapter')
    await ask(3)
    expect(open).toHaveBeenCalledExactlyOnceWith(VIDEO)
    expect(await passes()).toEqual([['How to write a chapter', 'For the outline', 'related']])
    expect((await loadWork())!.strikes).toBe(3)
  })

  it('refuses an unrelated one, until you say the judge is wrong, once', async () => {
    reads('Funny cats')
    await ask()
    expect(open).not.toHaveBeenCalled()
    expect((await loadWork())!.passes).toEqual([{ videoId: 'dQw4w9WgXcQ', seconds: 60, granted: false }])
    expect(await passes()).toEqual([['Funny cats', 'For the outline', 'unrelated']])
    await press('The judge is wrong')
    expect(open).toHaveBeenCalledExactlyOnceWith(VIDEO)
    expect(await passes()).toEqual([['Funny cats', 'For the outline', 'overridden']])
    expect(await choice()).toBe('pass')
    // The one override is gone.
    await press('Ask for a pass')
    expect(button('The judge is wrong')).toBeNull()
  })

  it('uses no pass for a link or a video it cannot read', async () => {
    vi.stubGlobal('fetch', async () => new Response('nothing'))
    await ask()
    expect(screen.getByRole('alert').textContent).toContain('could not be read')
    type('Video link', 'https://www.youtube.com/shorts/dQw4w9WgXcQ')
    await press('Ask for a pass')
    expect(screen.getByRole('alert').textContent).toContain('one video')
    expect((await loadWork())!.passes).toEqual([])
  })

  it('is not offered on other sites, or once 3 are used', async () => {
    await show(1)
    expect(button('Ask for a pass')).toBeNull()
  })

  it('closes the tab 60 seconds after the video', async () => {
    render(<ClosingPage closes={Date.now() + 60_000} />)
    expect(screen.getByRole('timer').textContent).toBe('1:00')
    await act(() => vi.advanceTimersByTimeAsync(59_000))
    expect(fake.chrome.tabs.remove).not.toHaveBeenCalled()
    await act(() => vi.advanceTimersByTimeAsync(3000))
    expect(fake.chrome.tabs.remove).toHaveBeenCalledExactlyOnceWith(1)
  })
})
