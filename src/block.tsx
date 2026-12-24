import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { BlockPage } from './components/BlockPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Replaced, so the back button does not lead to a used reminder. */}
    <BlockPage search={location.search} open={(url) => location.replace(url)} />
  </StrictMode>,
)
