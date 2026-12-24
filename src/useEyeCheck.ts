import { useEffect, useRef, useState } from 'react'
import { closeCamera, loadModel, openCamera, problemWith } from './eyes'
import { saveEyeCheck } from './storage'
import { watchEyes } from './watchEyes'

export function useEyeCheck(saved: boolean, running: boolean) {
  const [on, setOn] = useState(saved)
  const [asking, setAsking] = useState(false)
  const [ready, setReady] = useState(false)
  const [problem, setProblem] = useState('')
  // When the look-away began, null while looking, undefined while nothing is watching.
  const [awaySince, setAwaySince] = useState<number | null>()
  const attempt = useRef(0)

  useEffect(() => void saveEyeCheck(on), [on])

  // The model is made ready between drills, and tried again after each one.
  useEffect(() => {
    if (!on) return
    let current = true
    loadModel().then(
      () => current && setReady(true),
      (error) => current && setProblem(problemWith(error)),
    )
    return () => void (current = false)
  }, [on, running])

  // The camera is open for as long as the drill runs. If it fails, the drill goes on.
  useEffect(() => {
    if (!on || !running) return
    const stop = watchEyes(
      (looking) => {
        const now = Date.now() // read here, because React may run the update later
        setProblem('')
        setAwaySince((since) => (looking ? null : (since ?? now)))
      },
      (error) => {
        setAwaySince(undefined)
        setProblem(problemWith(error))
      },
    )
    return () => {
      stop()
      setAwaySince(undefined)
    }
  }, [on, running])

  async function toggle() {
    const mine = ++attempt.current
    setProblem('')
    setOn(false)
    setAsking(!on && !asking)
    if (on || asking) return
    // Opened once so the browser asks now, not in the middle of a drill.
    const refusal = await openCamera().then(closeCamera).catch(problemWith)
    if (mine !== attempt.current) return
    setAsking(false)
    setOn(!refusal)
    setProblem(refusal ?? '')
  }

  const state = on && (ready ? 'Eye check ready.' : 'Getting eye check ready.')
  return { on: on || asking, toggle, problem, awaySince, text: asking ? 'Allow the camera to use eye check.' : problem || state }
}
