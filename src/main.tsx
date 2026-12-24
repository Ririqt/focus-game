import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadClimb, loadEyeCheck, loadMuted, loadNoise, loadSession, loadStreak, loadWork } from './storage'

// Loaded before the first render, so an empty screen never overwrites a saved drill.
const loads = [
  loadSession(),
  loadMuted(),
  loadNoise(),
  loadStreak(),
  loadClimb(),
  loadEyeCheck(),
  loadWork(),
] as const
Promise.all(loads).then(([saved, muted, noise, streak, climb, eyeCheck, work]) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App {...{ saved, muted, noise, streak, climb, eyeCheck, work }} />
    </StrictMode>,
  )
})
