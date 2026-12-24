const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300'

export const PRIMARY = `rounded-full bg-emerald-400 px-8 py-3 font-medium text-slate-950 transition-colors hover:bg-emerald-300 ${RING} focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950`
export const QUIET = `rounded-full border border-slate-700 px-8 py-3 text-slate-300 transition-colors hover:border-slate-500 ${RING}`
export const SMALL = `rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500 ${RING} aria-pressed:border-slate-300 aria-pressed:bg-slate-300 aria-pressed:text-slate-950`
export const FIELD = `w-full rounded-xl border border-slate-700 bg-transparent px-4 py-3 text-slate-100 placeholder:text-slate-500 ${RING}`
