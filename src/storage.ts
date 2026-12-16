import type { GameSession, Phase } from './session'

const KEY = 'bait-block:session'
const MUTE_KEY = 'bait-block:muted'
const RUNNING: Phase[] = ['warming', 'focused', 'baiting', 'interrupted']

// Async, so chrome.storage.local can take over on day 8 without changing the callers.
// Only a running drill is kept. A full or blocked store never stops the drill.
export async function saveSession(session: GameSession) {
  try {
    if (RUNNING.includes(session.phase)) localStorage.setItem(KEY, JSON.stringify(session))
    else localStorage.removeItem(KEY)
  } catch {
    // Nothing to do: the drill just will not survive a reload.
  }
}

export async function loadSession(): Promise<GameSession | null> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    const usable =
      saved?.schemaVersion === 1 &&
      RUNNING.includes(saved.phase) &&
      Array.isArray(saved.baits) &&
      Array.isArray(saved.caught)
    return usable ? saved : null
  } catch {
    return null
  }
}

export async function saveMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, String(muted))
  } catch {
    // The setting just will not survive a reload.
  }
}

export async function loadMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true'
  } catch {
    return false
  }
}
