import { afterEach, describe, expect, it, vi } from 'vitest'
import { judge } from './judge'

const video = { id: 'x', title: '', channel: '', description: '', seconds: 1 }
const related = async (task: string, details: object) =>
  (await judge(task, 'I need it', { ...video, ...details })).related

it('finds the subject of the task in the title or the channel', async () => {
  expect(await related('Study cell biology', { title: 'Biology 101' })).toBe(true)
  expect(await related('Learn React hooks', { title: 'React in 100 seconds' })).toBe(true)
  // Another form of the same word.
  expect(await related('Write about volcanoes', { title: 'How a volcano erupts' })).toBe(true)
  expect(await related('Study cell biology', { title: 'Funny cats', channel: 'Cats Daily' })).toBe(false)
})

it('wants more than one word when only the description mentions them', async () => {
  const description = 'Subscribe! Also see my biology channel.'
  expect(await related('Study cell biology', { title: 'Vlog', description })).toBe(false)
  expect(await related('Study cell biology', { title: 'Vlog', description: 'Biology of a cell' })).toBe(true)
})

it('is not talked round by the reason, or by words that say nothing', async () => {
  const cats = { ...video, title: 'Funny cats, how to laugh' }
  expect((await judge('Finish my essay', 'It has funny cats', cats)).related).toBe(false)
  expect(await related('How to write the report', { title: 'How to cook the rice' })).toBe(false)
})

describe('with the built-in AI', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  const destroy = vi.fn()
  function ai(state: string, prompt: (text: string, options: object) => Promise<string>) {
    const create = vi.fn(async (_options: object) => ({ prompt: vi.fn(prompt), destroy }))
    vi.stubGlobal('LanguageModel', { availability: async () => state, create })
    return create
  }
  // By words alone this one is refused.
  const video = { id: 'x', title: 'Mitochondria', channel: 'Bio', description: '', seconds: 1 }
  const ask = () => judge('Study how cells make energy', 'Exam', video)

  it('takes its word when it is ready, and tidies up', async () => {
    ai('available', async () => '{"related":true}')
    expect(await ask()).toEqual({ related: true, by: 'ai' })
    expect(destroy).toHaveBeenCalledOnce()
  })

  it('never starts a download by itself', async () => {
    const create = ai('downloadable', async () => '{"related":true}')
    expect(await ask()).toEqual({ related: false, by: 'words' })
    expect(create).not.toHaveBeenCalled()
  })

  it('falls back to words when it fails, rambles or says nothing', async () => {
    ai('available', () => Promise.reject(new Error('crashed')))
    expect((await ask()).by).toBe('words')
    for (const odd of ['Sure!', '{}', 'null', '{"related":"yes"}']) {
      ai('available', async () => odd)
      expect((await ask()).by).toBe('words')
    }
    vi.useFakeTimers()
    ai('available', () => new Promise(() => {}))
    const answer = ask()
    await vi.advanceTimersByTimeAsync(30_000)
    expect((await answer).by).toBe('words')
  })

  it('does not wait for ever to hear whether the AI is there', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('LanguageModel', { availability: () => new Promise(() => {}) })
    const answer = ask()
    await vi.advanceTimersByTimeAsync(30_000)
    expect((await answer).by).toBe('words')
  })
})
