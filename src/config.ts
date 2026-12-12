// Working name: the owner will rename the game later.
export const APP_NAME = 'Bait Block'

export const DRILL_MINUTES = [5, 7, 10] as const
export type DrillMinutes = (typeof DRILL_MINUTES)[number]
export const DEFAULT_MINUTES: DrillMinutes = 5
export const WARMUP_MS = 5000
