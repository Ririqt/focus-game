import { act, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { loadModel } from './eyes'
import { loadEyeCheck } from './storage'

vi.mock('./eyes', async (real) => ({ ...(await real<typeof import('./eyes')>()), loadModel: vi.fn() }))

let tracks: (EventTarget & { live: boolean })[]
const getUserMedia = vi.fn()
const giveCamera = async () => {
  const track = Object.assign(new EventTarget(), { live: true, stop: () => (track.live = false) })
  tracks.push(track)
  return { getTracks: () => [track] }
}

beforeEach(() => {
  tracks = []
  getUserMedia.mockReset().mockImplementation(giveCamera)
  vi.mocked(loadModel).mockReset().mockResolvedValue({} as never)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
})
afterEach(() => void vi.unstubAllGlobals())

const pass = () => act(() => new Promise((done) => setTimeout(done)))
const eyeCheck = () => screen.getByRole('switch', { name: 'Eye check' })
const isOn = () => eyeCheck().getAttribute('aria-checked') === 'true'
const press = (button: HTMLElement) => (fireEvent.click(button), pass())

it('starts off, and then never touches the camera or the model', async () => {
  render(<App />)
  expect(isOn()).toBe(false)
  await press(screen.getByRole('button', { name: 'Start' }))
  expect(getUserMedia).not.toHaveBeenCalled()
  expect(loadModel).not.toHaveBeenCalled()
})

it('turning it on asks for the camera, closes it again and is remembered', async () => {
  render(<App />)
  await press(eyeCheck())
  expect(tracks).toMatchObject([{ live: false }])
  expect(screen.getByText('Eye check ready.')).toBeTruthy()
  expect(await loadEyeCheck()).toBe(true)
  await press(eyeCheck())
  expect(await loadEyeCheck()).toBe(false)
})

it('a refused camera gives the reason, loads nothing and switches back off', async () => {
  getUserMedia.mockRejectedValue(new DOMException('', 'NotAllowedError'))
  render(<App />)
  await press(eyeCheck())
  expect(screen.getByText(/camera was not allowed/)).toBeTruthy()
  expect(isOn()).toBe(false)
  expect(loadModel).not.toHaveBeenCalled()
})

it('stays off, camera closed, when switched off before the camera opens', async () => {
  let open = () => {}
  getUserMedia.mockReturnValue(new Promise((done) => (open = () => done(giveCamera()))))
  render(<App />)
  await press(eyeCheck())
  expect(isOn()).toBe(true)
  await press(eyeCheck())
  open()
  await pass()
  expect(tracks).toMatchObject([{ live: false }])
  expect(isOn()).toBe(false)
})

it('remembered, it loads the model again but leaves the camera alone', async () => {
  render(<App eyeCheck />, { wrapper: StrictMode })
  await pass()
  expect(screen.getByText('Eye check ready.')).toBeTruthy()
  expect(getUserMedia).not.toHaveBeenCalled()
})

it('says so when the model does not load', async () => {
  vi.mocked(loadModel).mockRejectedValue({ name: 'ModelFailed' })
  render(<App eyeCheck />)
  await pass()
  expect(screen.getByText(/face model did not load/)).toBeTruthy()
})
