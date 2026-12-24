import { closeCamera, dropModel, loadModel, openCamera } from './eyes'
import { isLooking } from './gaze'

// Opens the camera and reports each look, until it fails or the returned function is called.
export function watchEyes(onLook: (looking: boolean) => void, onFail: (error: unknown) => void) {
  const video = document.createElement('video')
  video.muted = video.playsInline = true
  const over = new AbortController()
  let stream: MediaStream | undefined

  function stop() {
    over.abort()
    closeCamera(stream)
    video.srcObject = null
  }
  function fail(error: unknown) {
    if (over.signal.aborted) return
    stop()
    onFail(error)
  }
  async function start() {
    const model = await loadModel()
    if (over.signal.aborted) return
    stream = await openCamera()
    // The drill may be over by the time the camera opens.
    if (over.signal.aborted) return closeCamera(stream)
    for (const track of stream.getTracks())
      track.addEventListener('ended', () => fail({ name: 'CameraStopped' }))
    video.srcObject = stream
    await video.play()
    if (over.signal.aborted) return
    let seen = -1
    let still = 0
    const look = () => {
      // A hidden tab is already charged as leaving, so it is never also a look away.
      if (document.hidden) {
        still = 0
        return onLook(true)
      }
      // A frozen picture says nothing about the player. Counted in checks, so a page that
      // slept does not trip it.
      const frames = video.getVideoPlaybackQuality().totalVideoFrames
      still = frames === seen ? still + 1 : 0
      if (still > 5) onLook(true)
      if (still === 20) fail({ name: 'CameraStopped' })
      if (still) return
      seen = frames
      try {
        // The model outlives the drill and needs times that only go up.
        onLook(isLooking(model.detectForVideo(video, performance.now())))
      } catch {
        dropModel()
        fail({ name: 'ModelStopped' })
      }
    }
    const id = setInterval(look, 100)
    over.signal.addEventListener('abort', () => clearInterval(id))
    document.addEventListener('visibilitychange', look, over)
  }
  start().catch(fail)
  return stop
}
