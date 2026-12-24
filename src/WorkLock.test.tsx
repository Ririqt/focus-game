import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { loadStreak, loadWork } from './storage'
import { startWork } from './work'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }))
  await pass(0)
}
const task = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Your task' })

async function begin(text = 'Write chapter 2') {
  render(<App />)
  await press('Work lock')
  fireEvent.change(task(), { target: { value: text } })
  await press('Start work lock')
}

it('counts down, asks "Done?" and counts for the streak', async () => {
  await begin()
  expect(screen.getByRole('heading', { name: 'Write chapter 2' })).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByRole('timer'))
  await pass(60_000)
  expect(screen.getByRole('timer').textContent).toBe('24:00')
  await pass(24 * 60_000)
  expect(screen.getByRole('status').textContent).toBe('Time is up. Done?')
  await press('Done')
  expect(screen.getByText(/Day streak: 1/)).toBeTruthy()
  expect(await loadWork()).toBeNull()
})

it('offers the same task again after "Not yet"', async () => {
  await begin()
  await pass(25 * 60_000)
  await press('Not yet')
  expect(task().value).toBe('Write chapter 2')
  await press('Start work lock')
  expect(screen.getByRole('timer').textContent).toBe('25:00')
})

it('counts nothing when it is ended early', async () => {
  await begin()
  await press('End early')
  expect(task()).toBeTruthy()
  expect(await loadWork()).toBeNull()
  expect((await loadStreak()).totalSessions).toBe(0)
})

it('does not start without a task', async () => {
  await begin('   ')
  expect(screen.queryByRole('timer')).toBeNull()
})

it('shows a session that is still running after a reload', async () => {
  render(<App work={startWork({ task: 'Read', minutes: 50, now: Date.now() - 60_000, id: 'w', checkIns: false })} />)
  expect(screen.getByRole('timer').textContent).toBe('49:00')
})

it('remembers when "Still on it?" is turned off', async () => {
  const asks = () => screen.getByRole<HTMLInputElement>('checkbox')
  const { unmount } = render(<App />)
  await press('Work lock')
  expect(asks().checked).toBe(true)
  fireEvent.click(asks())
  await pass(0)
  unmount()
  await begin()
  expect(await loadWork()).toMatchObject({ checkIns: false, nextCheckAt: null })
})
