import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadSession } from './storage'

// Loaded before the first render, so an empty screen never overwrites a saved drill.
loadSession().then((saved) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App saved={saved} />
    </StrictMode>,
  )
})
