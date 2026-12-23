// Out of the flow, so nothing moves under a finger when either one appears.
export function EyeDot({ awaySince, problem }: { awaySince?: number | null; problem: string }) {
  return (
    <>
      {awaySince !== undefined && (
        <span
          role="img"
          aria-label={awaySince ? 'Eye check: looking away' : 'Eye check: looking'}
          className={`fixed left-6 top-7 size-4 rounded-full border-2 border-amber-200 ${awaySince ? 'bg-amber-200' : ''}`}
        />
      )}
      <p aria-live="polite" className="fixed inset-x-6 bottom-4 text-center text-sm text-amber-200">
        {problem}
      </p>
    </>
  )
}
