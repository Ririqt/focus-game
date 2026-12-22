import { useEffect, useRef, useState } from 'react'
import { closeCamera, loadModel, openCamera, problemWith } from './eyes'
import { saveEyeCheck } from './storage'

export function useEyeCheck(saved: boolean) {
  const [on, setOn] = useState(saved)
  const [asking, setAsking] = useState(false)
  const [ready, setReady] = useState(false)
  const [problem, setProblem] = useState('')
  const attempt = useRef(0)

  useEffect(() => void saveEyeCheck(on), [on])

  // For now only the model is made ready. The camera opens with the drill once it is read.
  useEffect(() => {
    if (!on) return
    let current = true
    loadModel().then(
      () => current && setReady(true),
      (error) => current && setProblem(problemWith(error)),
    )
    return () => void (current = false)
  }, [on])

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
  return { on: on || asking, toggle, text: asking ? 'Allow the camera to use eye check.' : problem || state }
}
