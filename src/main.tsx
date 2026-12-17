import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadMuted, loadSession, loadStreak } from './storage'

// Loaded before the first render, so an empty screen never overwrites a saved drill.
Promise.all([loadSession(), loadMuted(), loadStreak()]).then(([saved, muted, streak]) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App saved={saved} muted={muted} streak={streak} />
    </StrictMode>,
  )
})
