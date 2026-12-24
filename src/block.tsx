import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { BlockPage } from './components/BlockPage'
import { ClosingPage } from './components/ClosingPage'

const closes = Number(new URLSearchParams(location.search).get('closes'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {closes ? (
      <ClosingPage closes={closes} />
    ) : (
      // Replaced, so the back button does not lead to a used reminder.
      <BlockPage search={location.search} open={(url) => location.replace(url)} />
    )}
  </StrictMode>,
)
