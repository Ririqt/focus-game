import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadClimb, loadEyeCheck, loadMuted, loadSession, loadStreak } from './storage'

// Loaded before the first render, so an empty screen never overwrites a saved drill.
const loads = [loadSession(), loadMuted(), loadStreak(), loadClimb(), loadEyeCheck()] as const
Promise.all(loads).then(([saved, muted, streak, climb, eyeCheck]) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App saved={saved} muted={muted} streak={streak} climb={climb} eyeCheck={eyeCheck} />
    </StrictMode>,
  )
})
