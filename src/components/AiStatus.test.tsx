import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { AiStatus } from './AiStatus'

afterEach(() => vi.unstubAllGlobals())

it('says so when Chrome has no built-in AI', async () => {
  render(<AiStatus />)
  expect(await screen.findByText(/by matching words/)).toBeTruthy()
  expect(screen.queryByRole('button')).toBeNull()
})

it('downloads only when asked, with progress', async () => {
  let progress = (_loaded: number) => {}
  let done = () => {}
  const create = vi.fn(({ monitor }) => {
    const target = new EventTarget()
    monitor(target)
    progress = (loaded) => target.dispatchEvent(Object.assign(new Event('downloadprogress'), { loaded }))
    return new Promise((ready) => (done = () => ready({ destroy: () => {} })))
  })
  vi.stubGlobal('LanguageModel', { availability: async () => 'downloadable', create })
  render(<AiStatus />)
  const button = await screen.findByRole('button', { name: 'Download the AI judge' })
  expect(create).not.toHaveBeenCalled()
  fireEvent.click(button)
  act(() => progress(0.42))
  expect(screen.getByRole('status').textContent).toContain('42%')
  await act(async () => done())
  expect(screen.getByRole('status').textContent).toContain('built-in AI')
  expect(screen.queryByRole('button')).toBeNull()
})

it('says when the download fails, and lets you try again', async () => {
  const create = () => Promise.reject(new Error('disk'))
  vi.stubGlobal('LanguageModel', { availability: async () => 'downloadable', create })
  render(<AiStatus />)
  fireEvent.click(await screen.findByRole('button'))
  expect(await screen.findByText(/did not finish/)).toBeTruthy()
  expect(screen.getByRole('button')).toBeTruthy()
})
