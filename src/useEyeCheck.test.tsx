import { act, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { dropModel, loadModel } from './eyes'
import { FIRST_CLIMB } from './schedule'
import { IDLE_SESSION, sessionReducer } from './session'
import { loadEyeCheck } from './storage'

vi.mock('./eyes', async (real) => ({ ...(await real<typeof import('./eyes')>()), loadModel: vi.fn(), dropModel: vi.fn() }))

let tracks: (EventTarget & { live: boolean })[]
const getUserMedia = vi.fn()
const detectForVideo = vi.fn()
const play = vi.fn()
const playback = vi.fn()
const giveCamera = async () => {
  const track = Object.assign(new EventTarget(), { live: true, stop: () => (track.live = false) })
  tracks.push(track)
  return { getTracks: () => [track] }
}

const LOOKING = {
  facialTransformationMatrixes: [{ data: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }],
  faceBlendshapes: [{ categories: [] }],
}
const NO_FACE = { facialTransformationMatrixes: [], faceBlendshapes: [] }

beforeEach(() => {
  tracks = []
  getUserMedia.mockReset().mockImplementation(giveCamera)
  vi.mocked(loadModel).mockReset().mockResolvedValue({ detectForVideo } as never)
  vi.mocked(dropModel).mockReset()
  detectForVideo.mockReset().mockReturnValue(LOOKING)
  // jsdom plays no video. This one has a new frame at every look.
  let totalVideoFrames = 0
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play.mockReset().mockResolvedValue(undefined))
  playback.mockReset().mockImplementation(() => ({ totalVideoFrames: ++totalVideoFrames }))
  HTMLVideoElement.prototype.getVideoPlaybackQuality = playback
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Reflect.deleteProperty(document, 'hidden')
})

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

it('says so when the model does not load, and is ready once a drill has loaded it', async () => {
  vi.mocked(loadModel).mockRejectedValueOnce({ name: 'ModelFailed' })
  render(<App eyeCheck />)
  await pass()
  expect(screen.getByText(/face model did not load/)).toBeTruthy()
  vi.useFakeTimers()
  await click('Start')
  await click('Quit')
  expect(screen.getByText('Eye check ready.')).toBeTruthy()
})

const live = () => tracks.filter((track) => track.live).length
const dot = () => screen.queryByLabelText(/^Eye check: /)?.getAttribute('aria-label')
const later = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const click = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }))
  await later(200)
}

it('keeps one camera open for each drill, and closes it on Quit and at the end', async () => {
  vi.useFakeTimers()
  render(<App eyeCheck />, { wrapper: StrictMode })
  for (const end of [() => click('Quit'), () => later(306_000)]) {
    await click('Start')
    expect(live()).toBe(1)
    expect(dot()).toBe('Eye check: looking')
    await end()
    expect(live()).toBe(0)
    expect(dot()).toBeUndefined()
  }
})

// A drill saved just now, so its baits and dewdrops come at the same times in every run.
function restore() {
  vi.useFakeTimers()
  const start = { type: 'start' as const, now: Date.now(), durationMs: 300_000, id: 'a', seed: 7, climb: FIRST_CLIMB }
  render(<App eyeCheck saved={sessionReducer(IDLE_SESSION, start)} />)
}
const status = () => screen.getByRole('status').textContent

it('fills the dot on looking away, in a restored drill too, and clears it in a hidden tab', async () => {
  restore()
  detectForVideo.mockReturnValue(NO_FACE)
  await later(200)
  expect(dot()).toBe('Eye check: looking away')
  Object.defineProperty(document, 'hidden', { configurable: true, value: true })
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(dot()).toBe('Eye check: looking')
})

it.each([['camera', getUserMedia], ['video', play]])('closes a %s still starting at Quit', async (_, step) => {
  vi.useFakeTimers()
  let go = () => {}
  step.mockReturnValue(new Promise((done) => (go = () => done(step === play ? undefined : giveCamera()))))
  render(<App eyeCheck />)
  await click('Start')
  await click('Quit')
  go()
  await later(500)
  expect(tracks).toMatchObject([{ live: false }])
  expect(detectForVideo).not.toHaveBeenCalled()
})

it.each([
  ['camera stopped', () => tracks[0].dispatchEvent(new Event('ended'))],
  ['face model stopped', () => detectForVideo.mockImplementationOnce(() => { throw new Error() })],
])('says so when the %s, and the drill goes on', async (problem, fail) => {
  vi.useFakeTimers()
  render(<App eyeCheck />)
  await click('Start')
  fail()
  await later(6000)
  expect(screen.getByText(new RegExp(problem))).toBeTruthy()
  expect(live()).toBe(0)
  expect(dot()).toBeUndefined()
  expect(screen.getByRole('status').textContent).toBe('Stay with it.')
  expect(dropModel).toHaveBeenCalledTimes(problem.startsWith('face') ? 1 : 0)
  await click('Quit')
  await click('Start')
  expect(screen.queryByText(new RegExp(problem))).toBeNull()
  expect(live()).toBe(1)
})

// React only draws between steps, so time passes in steps as short as a tick.
async function pageTime(ms: number) {
  for (let passed = 0; passed < ms; passed += 250) await later(250)
}

it('dims the plant past 5 s of looking away, holds the clock, and abandons after 60 s', async () => {
  restore()
  await pageTime(6000)
  detectForVideo.mockReturnValue(NO_FACE)
  await pageTime(4500)
  expect(status()).toBe('Stay with it.')
  await pageTime(1000)
  expect(status()).toBe('Your plant dimmed.')
  const clock = screen.getByRole('timer').textContent
  await pageTime(10_000)
  expect(screen.getByRole('timer').textContent).toBe(clock)
  detectForVideo.mockReturnValue(LOOKING)
  await click('Relight the plant')
  await pageTime(3000)
  expect(status()).toBe('Stay with it.')
  expect(screen.getByRole('timer').textContent).not.toBe(clock)
  detectForVideo.mockReturnValue(NO_FACE)
  await pageTime(61_000)
  expect(status()).toContain('abandoned')
  expect(live()).toBe(0)
})

it('takes a frozen picture for a stopped camera, not for looking away', async () => {
  restore()
  await pageTime(6000)
  detectForVideo.mockReturnValue(NO_FACE)
  await pageTime(4000)
  // Chrome keeps currentTime running on a frozen picture. Only the frame count stops.
  playback.mockReturnValue({ totalVideoFrames: 40 })
  await pageTime(4000)
  expect(status()).toBe('Stay with it.')
  expect(screen.getByText(/camera stopped/)).toBeTruthy()
  expect(live()).toBe(0)
})
