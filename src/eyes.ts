import type { FaceLandmarker } from '@mediapipe/tasks-vision'
// Served with the game. Left to itself, the library would fetch these from a CDN.
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'

const MODEL_PATH = `${import.meta.env.BASE_URL}face_landmarker.task`

const PROBLEMS: Record<string, string> = {
  NotAllowedError: 'the camera was not allowed. Allow it in the address bar and try again.',
  NotFoundError: 'no camera was found.',
  NotReadableError: 'the camera would not open. Another app may be using it.',
  CameraStopped: 'the camera stopped.',
  ModelStopped: 'the face model stopped.',
  ModelFailed: 'the face model did not load.',
}

export const problemWith = (error: unknown) =>
  `Eye check is not working: ${PROBLEMS[(error as Error)?.name] ?? 'the camera did not start.'}`

// Some drivers refuse a set size, so fall back to whatever the camera gives.
export async function openCamera(): Promise<MediaStream> {
  const { mediaDevices } = navigator
  try {
    return await mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
  } catch (error) {
    if (!['NotReadableError', 'OverconstrainedError'].includes((error as Error).name)) throw error
    return mediaDevices.getUserMedia({ video: true })
  }
}

export const closeCamera = (stream?: MediaStream) =>
  stream?.getTracks().forEach((track) => track.stop())

let model: Promise<FaceLandmarker> | undefined

// The library is large, so it is only fetched here, once eye check is on.
async function createModel() {
  const { FaceLandmarker } = await import('@mediapipe/tasks-vision')
  const create = (delegate: 'GPU' | 'CPU') =>
    FaceLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      {
        baseOptions: { modelAssetPath: MODEL_PATH, delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      },
    )
  return create('GPU').catch(() => create('CPU'))
}

export function loadModel() {
  model ??= createModel().catch((cause) => {
    model = undefined // so the next try starts over
    throw Object.assign(new Error('Face model', { cause }), { name: 'ModelFailed' })
  })
  return model
}

// A model that has thrown once keeps throwing, so the next load makes a new one.
export function dropModel() {
  model?.then((broken) => broken.close()).catch(() => {})
  model = undefined
}
