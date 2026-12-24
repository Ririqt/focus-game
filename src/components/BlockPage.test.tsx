import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { addSlip, changeWork, loadHistory, loadWork } from '../storage'
import { fakeChrome, fakeLocks } from '../test/chrome'
import { startWork } from '../work'
import { BlockPage } from './BlockPage'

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
async function show(strikes: number, from = FROM) {
  const work = startWork({ task: 'Write chapter 2', minutes: 25, now: Date.now(), id: 'w', checkIns: false })
  await changeWork(() => ({ ...work, strikes }))
  await addSlip({ id: 's', at: Date.now(), site: 'reddit.com', choice: strikes > 2 ? 'blocked' : 'none' })
  render(<BlockPage search={`?${new URLSearchParams({ slip: 's', site: 'reddit.com', from })}`} open={open} />)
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
