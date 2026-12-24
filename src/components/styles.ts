const RING = 'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-paper'
// Lit from above, like everything else in the room, and pressed in when pressed.
const RAISED =
  'shadow-[inset_0_1px_0_#fff8,inset_0_-3px_0_#0002,0_6px_14px_#0006] motion-safe:transition motion-safe:active:translate-y-px'

const SOLID = `rounded-full px-8 py-3 font-semibold text-bench ${RAISED} ${RING}`
export const PRIMARY = `${SOLID} bg-leaf hover:bg-leaf-bright`
export const BAIT = `${SOLID} bg-gold`
export const QUIET = `rounded-full border border-edge bg-white/4 px-8 py-3 text-paper transition-colors hover:border-muted hover:bg-white/8 ${RING}`
export const SMALL = `rounded-full border border-paper/25 bg-night/60 px-4 py-2 text-sm text-paper transition-colors hover:border-paper/60 ${RING} aria-pressed:border-paper aria-pressed:bg-paper aria-pressed:text-bench aria-checked:border-paper aria-checked:bg-paper aria-checked:text-bench`
export const FIELD = `w-full rounded-xl border border-edge bg-black/30 px-4 py-3 text-paper shadow-[inset_0_2px_6px_#0006] placeholder:text-muted/70 ${RING}`
export const TITLE = 'font-dial text-4xl font-light tracking-wide text-paper'
export const DIAL =
  'rounded-lg px-4 font-dial leading-none not-[.text-5xl]:text-7xl font-light tabular-nums text-paper outline-none focus-visible:underline focus-visible:decoration-edge focus-visible:decoration-2 focus-visible:underline-offset-8'
