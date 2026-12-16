import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadMuted, loadSession } from './storage'

// Loaded before the first render, so an empty screen never overwrites a saved drill.
Promise.all([loadSession(), loadMuted()]).then(([saved, muted]) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App saved={saved} muted={muted} />
    </StrictMode>,
  )
})
