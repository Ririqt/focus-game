import { dewdropCount, type GameSession } from '../session'
import { streakLine, type DailyStreak } from '../streak'

interface RoundSummaryProps {
  session: GameSession
  streak: DailyStreak
}

export function RoundSummary({ session, streak }: RoundSummaryProps) {
  const { baits, caught, resilience } = session
  // Only clicks are named: a bait closed by leaving is stored as resisted, so no claim is made.
  const clicked = baits.filter((bait) => bait.outcome === 'clicked').length

  return (
    <section className="w-full rounded-2xl border border-slate-800 p-5 text-center">
      <h2 className="text-sm text-slate-400">Round summary</h2>
      <ul className="mt-3 space-y-1 text-slate-200">
        <li>{`Baits clicked: ${clicked} of ${baits.length}`}</li>
        <li>{`Dewdrops caught: ${caught.length} of ${dewdropCount(session)}`}</li>
        <li>{`Resilience: ${resilience}`}</li>
        <li>{streakLine(streak)}</li>
      </ul>
      <p className="mt-4 text-lg text-emerald-200">What's your next real action?</p>
    </section>
  )
}
