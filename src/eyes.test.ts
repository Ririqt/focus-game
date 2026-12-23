import { beforeEach, expect, it, vi } from 'vitest'
import page from '../index.html?raw'

const create = vi.hoisted(() => vi.fn())
vi.mock('@mediapipe/tasks-vision', () => ({ FaceLandmarker: { createFromOptions: create } }))

beforeEach(() => {
  create.mockReset().mockResolvedValue('model')
  vi.resetModules() // so each test starts with no model loaded
})

it('loads the model once, from the game itself, and falls back to the CPU', async () => {
  create.mockRejectedValueOnce(new Error('no GPU'))
  const { loadModel } = await import('./eyes')
  expect(await Promise.all([loadModel(), loadModel()])).toEqual(['model', 'model'])
  expect(create.mock.calls.map(([, options]) => options.baseOptions.delegate)).toEqual(['GPU', 'CPU'])
  const [files, { baseOptions }] = create.mock.calls[0]
  for (const url of [...Object.values(files), baseOptions.modelAssetPath]) expect(url).toMatch(/^\/[^/]/)
})

it('gives a plain reason when the model fails, and can try again', async () => {
  create.mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new Error())
  const { dropModel, loadModel, problemWith } = await import('./eyes')
  expect(await loadModel().catch(problemWith)).toContain('face model did not load')
  expect(await loadModel()).toBe('model')
  // One that breaks later is replaced too.
  dropModel()
  create.mockResolvedValue('new model')
  expect(await loadModel()).toBe('new model')
})

it('lets the page talk only to the game, so the library cannot report to Google', () => {
  expect(page).toContain(`http-equiv="Content-Security-Policy" content="connect-src 'self'"`)
})
