import { expect, it } from 'vitest'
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
