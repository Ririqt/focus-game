import { siteOf } from './sites'
import { videoIdOf } from './video'

// The work lock. See docs/superpowers/specs/2026-12-24-work-lock-design.md.
export interface WorkSession {
  schemaVersion: 1
  id: string
  task: string
  startedAt: number
  endsAt: number
  counted: boolean // added to the streak
  swept: boolean // tabs that were already open have been dealt with
  strikes: number // visits to blocked sites, all sites together
  allowed: { site: string; until: number } | null
  checkIns: boolean
  nextCheckAt: number | null // null when no more are coming
  told: boolean // that the time is up
  passes: Pass[]
  overrideUsed: boolean
}

// One video, asked for. The seconds tell its end from the end of an ad.
export interface Pass {
  videoId: string
  seconds: number
  granted: boolean
}

export const MAX_STRIKES = 3
export const MAX_PASSES = 3
const ALLOW_MS = 120_000

interface WorkStart {
  task: string
  minutes: number
  now: number
  id: string
  checkIns: boolean
}

// 3 to 8 minutes from now, with nothing to count on.
export function nextCheck(now: number, endsAt: number, chance = Math.random()) {
  const at = now + Math.round((3 + chance * 5) * 60_000)
  return at < endsAt ? at : null
}

export const startWork = ({ task, minutes, now, id, checkIns }: WorkStart): WorkSession => ({
  schemaVersion: 1,
  id,
  task,
  startedAt: now,
  endsAt: now + minutes * 60_000,
  counted: false,
  swept: false,
  strikes: 0,
  allowed: null,
  checkIns,
  nextCheckAt: checkIns ? nextCheck(now, now + minutes * 60_000) : null,
  told: false,
  passes: [],
  overrideUsed: false,
})

export const isWorking = (work: WorkSession | null, now: number): work is WorkSession =>
  work !== null && now < work.endsAt

// How far along it is, for the plant: 1 when the time is up.
export const workGrowth = ({ startedAt, endsAt }: WorkSession, now: number) =>
  Math.min(1, Math.max(0, (now - startedAt) / (endsAt - startedAt)))

export function blockedSite(work: WorkSession, sites: string[], url: string, now: number) {
  const site = siteOf(url, sites)
  const { allowed } = work
  if (passFor(work, url)) return undefined
  return allowed && allowed.site === site && now < allowed.until ? undefined : site
}

// Unchanged when there is nothing left to allow, whatever a page still offers.
export const allowSite = (work: WorkSession, site: string, now: number): WorkSession =>
  isWorking(work, now) && work.strikes < MAX_STRIKES
    ? { ...work, allowed: { site, until: now + ALLOW_MS } }
    : work

// The granted pass that covers an address, if any.
export function passFor({ passes }: WorkSession, url: string) {
  const id = videoIdOf(url)
  return passes.find((pass) => pass.granted && pass.videoId === id)
}

// Asking uses a pass up, whatever the answer.
export const takePass = (
  work: WorkSession,
  video: Omit<Pass, 'granted'>,
  granted: boolean,
  now: number,
): WorkSession =>
  isWorking(work, now) && work.passes.length < MAX_PASSES
    ? { ...work, passes: [...work.passes, { ...video, granted }] }
    : work

export function overridePass(work: WorkSession, videoId: string, now: number): WorkSession {
  const refused = work.passes.find((pass) => pass.videoId === videoId && !pass.granted)
  if (!refused || work.overrideUsed || !isWorking(work, now)) return work
  const passes = work.passes.map((pass) => (pass === refused ? { ...pass, granted: true } : pass))
  return { ...work, passes, overrideUsed: true }
}
