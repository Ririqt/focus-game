import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadBest, loadClimb, loadEyeCheck, loadMuted, loadNoise, loadSession, loadStreak, loadWork } from './storage'

// Loaded before the first render, so an empty screen never overwrites a saved drill.
const loads = [
  loadSession(),
  loadMuted(),
  loadNoise(),
  loadStreak(),
  loadClimb(),
  loadBest(),
  loadEyeCheck(),
  loadWork(),
] as const
Promise.all(loads).then(([saved, muted, noise, streak, climb, best, eyeCheck, work]) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App {...{ saved, muted, noise, streak, climb, best, eyeCheck, work }} />
    </StrictMode>,
  )
})
