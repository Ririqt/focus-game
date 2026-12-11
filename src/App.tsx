import { useState } from 'react'
import { IdleScreen } from './components/IdleScreen'
import type { DrillMinutes } from './config'

function App() {
  const [started, setStarted] = useState<DrillMinutes | null>(null)

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-950 px-6 text-slate-100">
      {started === null ? (
        <IdleScreen onStart={setStarted} />
      ) : (
        <p role="status" className="text-center text-lg text-emerald-100">
          {started} minute drill ready. The timer arrives on day 2.
        </p>
      )}
    </main>
  )
}

export default App
