// Working name: the owner will rename the game later.
export const APP_NAME = 'Bait Block'

export const DRILL_MINUTES = [5, 7, 10] as const
export type DrillMinutes = (typeof DRILL_MINUTES)[number]
export const DEFAULT_MINUTES: DrillMinutes = 5
export const WORK_MINUTES = [25, 50, 90] as const
export type WorkMinutes = (typeof WORK_MINUTES)[number]
export const DEFAULT_WORK_MINUTES: WorkMinutes = 25
export const DEFAULT_SITES = [
  'youtube.com',
  'reddit.com',
  'facebook.com',
  'instagram.com',
  'tiktok.com',
  'x.com',
]
export const WARMUP_MS = 5000
// Leaving a drill is free for this long, then the round pauses and resilience drops.
export const GRACE_MS = 5000
// Away this long and the drill is abandoned. The spec gives no number; change it freely.
export const LONG_GAP_MS = 60_000
// Past any of these is looking away: head angles in degrees, eye scores from 0 to 1.
export const AWAY = { yaw: 25, pitch: 20, aside: 0.5, down: 0.55 }
