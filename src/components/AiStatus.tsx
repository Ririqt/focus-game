import { useEffect, useState } from 'react'
import { aiState, downloadAi, type AiState } from '../ai'
import { SMALL } from './styles'

const TEXTS: Record<AiState, string> = {
  available: "Chrome's built-in AI judges the videos you ask for, on this computer.",
  downloadable: "Videos are judged by matching words. Chrome's built-in AI does it better.",
  downloading: 'Chrome is downloading its built-in AI.',
  unavailable: 'Videos are judged by matching words: this Chrome has no built-in AI.',
}

export function AiStatus() {
  const [state, setState] = useState<AiState>()
  const [loaded, setLoaded] = useState<number>()
  const [failed, setFailed] = useState(false)
  useEffect(() => void aiState().then(setState), [])
  if (!state) return null

  function download() {
    setFailed(false)
    setLoaded(0)
    downloadAi(setLoaded)
      .then(
        () => setState('available'),
        () => setFailed(true),
      )
      .finally(() => setLoaded(undefined))
  }

  const text =
    loaded === undefined
      ? failed
        ? 'The download did not finish.'
        : TEXTS[state]
      : `Downloading the AI judge: ${Math.round(loaded * 100)}%. Keep this page open.`

  return (
    <div className="text-center text-sm text-slate-400">
      <p role="status">{text}</p>
      {state === 'downloadable' && loaded === undefined && (
        <>
          <button type="button" onClick={download} className={`${SMALL} mt-3`}>
            Download the AI judge
          </button>
          <p className="mt-2">Several gigabytes. Chrome needs 22 GB free for it.</p>
        </>
      )}
    </div>
  )
}
