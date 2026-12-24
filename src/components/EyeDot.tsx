import { GRACE_MS } from '../config'

// Out of the flow, so nothing moves under a finger when either one appears.
export function EyeDot({ awaySince, problem }: { awaySince?: number | null; problem: string }) {
  return (
    <>
      {awaySince !== undefined && (
        <span
          role="img"
          aria-label={awaySince ? 'Eye check: looking away' : 'Eye check: looking'}
          className="fixed left-6 top-18 size-5 rounded-full border-2 border-paper bg-night p-0.5 ring-4 ring-night/60"
        >
          {awaySince && (
            // Full when looking away starts to cost. Keyed, so each look-away starts empty.
            <span
              key={awaySince}
              style={{ animationDuration: `${GRACE_MS}ms` }}
              className="block size-full rounded-full bg-gold animate-[fill_linear_both] motion-reduce:[animation-timing-function:steps(5)]"
            />
          )}
        </span>
      )}
      <p aria-live="polite" className="fixed inset-x-6 bottom-4 text-center text-sm text-gold">
        {problem}
      </p>
    </>
  )
}
