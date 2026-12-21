// Throwaway webcam test page. Camera glue only; the logic lives in gaze.ts.
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import {
  classify,
  DEFAULT_THRESHOLDS,
  eyeGaze,
  headPose,
  NEW_TALLY,
  overRule,
  track,
  type Reading,
  type Thresholds,
} from './gaze'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const KEYS = ['yaw', 'pitch', 'side', 'down'] as const

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const video = $<HTMLVideoElement>('video')
const show = (id: string, text: string) => ($(id).textContent = text)

for (const k of KEYS) $<HTMLInputElement>(`t-${k}`).value = String(DEFAULT_THRESHOLDS[k])
const thresholds = (): Thresholds =>
  Object.fromEntries(KEYS.map((k) => [k, Number($<HTMLInputElement>(`t-${k}`).value)])) as Thresholds
const ruleMs = () => Number($<HTMLInputElement>('t-rule').value) * 1000

let landmarker: FaceLandmarker | null = null
let stream: MediaStream | null = null
let tally = NEW_TALLY
let lastVideoTime = -1
let fpsWindow: number[] = []

async function load() {
  const files = await FilesetResolver.forVisionTasks('/node_modules/@mediapipe/tasks-vision/wasm')
  const options = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: 'VIDEO' as const,
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  })
  try {
    landmarker = await FaceLandmarker.createFromOptions(files, options('GPU'))
    show('status', 'Model ready (GPU).')
  } catch {
    landmarker = await FaceLandmarker.createFromOptions(files, options('CPU'))
    show('status', 'Model ready (CPU).')
  }
  $<HTMLButtonElement>('start').disabled = false
}

const CAMERA_ERRORS: Record<string, string> = {
  NotAllowedError: 'Camera access was denied. Allow it in the address bar, and in Windows Settings > Privacy > Camera.',
  NotFoundError: 'No camera found. Plug one in and press Start again.',
  NotReadableError:
    'The camera would not open. Windows may not see it (replug it and check Device Manager), or another app (Zoom, Teams, Discord, the Camera app, another tab) is using it.',
}

// Some drivers refuse a set size, so fall back to whatever the camera gives.
async function openCamera(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
  } catch (e) {
    if (!['NotReadableError', 'OverconstrainedError'].includes((e as DOMException).name)) throw e
    return navigator.mediaDevices.getUserMedia({ video: true, audio: false })
  }
}

async function start() {
  show('message', '')
  if (!navigator.mediaDevices?.getUserMedia) {
    show('message', 'This browser cannot use a camera here. Open the page on localhost or https.')
    return
  }
  try {
    stream = await openCamera()
  } catch (e) {
    const name = (e as DOMException).name
    show('message', CAMERA_ERRORS[name] ?? `Camera failed: ${name}`)
    return
  }
  video.srcObject = stream
  await video.play()
  $<HTMLButtonElement>('start').disabled = true
  $<HTMLButtonElement>('stop').disabled = false
  requestAnimationFrame(frame)
}

function stop() {
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
  video.srcObject = null
  $<HTMLButtonElement>('start').disabled = !landmarker
  $<HTMLButtonElement>('stop').disabled = true
}

function frame() {
  if (!stream || !landmarker) return
  requestAnimationFrame(frame)
  if (video.currentTime === lastVideoTime) return
  lastVideoTime = video.currentTime
  const now = performance.now()
  const result = landmarker.detectForVideo(video, now)
  const matrix = result.facialTransformationMatrixes[0]
  const shapes = result.faceBlendshapes[0]
  const reading: Reading | null = matrix && shapes ? { ...headPose(matrix.data), ...eyeGaze(shapes.categories) } : null
  const t = thresholds()
  const verdict = classify(reading, t)
  tally = track(tally, verdict, now)
  fpsWindow = [...fpsWindow.filter((f) => now - f < 1000), now]

  const state = $('state')
  state.textContent = verdict
  state.className = verdict
  for (const k of KEYS) {
    const cell = $(`v-${k}`)
    cell.textContent = reading ? reading[k].toFixed(k === 'yaw' || k === 'pitch' ? 0 : 2) : '–'
    cell.className = reading && Math.abs(reading[k]) > t[k] ? 'tripped' : ''
  }
  const awayS = tally.awaySince === null ? 0 : (now - tally.awaySince) / 1000
  show('timer', tally.awaySince === null ? '\u00a0' : `away ${awayS.toFixed(1)} s${overRule(tally, now, ruleMs()) ? ' — past the rule, counts as leaving' : ''}`)
  const pct = tally.frames ? Math.round((100 * tally.looking) / tally.frames) : 0
  show('tally', `${pct}% looking · ${tally.aways} times away · ${fpsWindow.length} fps · ${tally.frames} frames`)
}

$('start').addEventListener('click', start)
$('stop').addEventListener('click', stop)
$('reset').addEventListener('click', () => (tally = NEW_TALLY))
window.addEventListener('pagehide', stop)
load().catch((e) => show('status', `Model failed to load: ${e}`))
