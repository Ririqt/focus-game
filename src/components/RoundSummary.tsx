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
    <section className="w-full rounded-2xl border border-edge/60 bg-black/20 px-3 py-3 text-center sm:px-5">
      <h2 className="sr-only">Round summary</h2>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-paper max-sm:text-sm">
        <li>{`Baits clicked: ${clicked} of ${baits.length}`}</li>
        <li>{`Dewdrops caught: ${caught.length} of ${dewdropCount(session)}`}</li>
        <li>{`Resilience: ${resilience}`}</li>
        <li>{streakLine(streak)}</li>
      </ul>
      <p className="mt-3 text-lg text-leaf-bright">What's your next real action?</p>
    </section>
  )
}
