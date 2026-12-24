// The work lock. See docs/superpowers/specs/2026-12-24-work-lock-design.md.
export interface WorkSession {
  schemaVersion: 1
  id: string
  task: string
  startedAt: number
  endsAt: number
  counted: boolean // added to the streak
  strikes: number // visits to blocked sites, all sites together
  allowed: { site: string; until: number } | null
  checkIns: boolean
  nextCheckAt: number | null // null when no more are coming
  told: boolean // that the time is up
}

export const MAX_STRIKES = 3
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
  strikes: 0,
  allowed: null,
  checkIns,
  nextCheckAt: checkIns ? nextCheck(now, now + minutes * 60_000) : null,
  told: false,
})

export const isWorking = (work: WorkSession | null, now: number): work is WorkSession =>
  work !== null && now < work.endsAt

// Which of the sites an address belongs to, if any: the site itself or one of its subdomains.
export function siteOf(url: string, sites: string[]) {
  if (!URL.canParse(url)) return undefined
  const { protocol, hostname } = new URL(url)
  if (!['http:', 'https:'].includes(protocol)) return undefined
  const host = hostname.replace(/\.$/, '')
  return sites.find((site) => host === site || host.endsWith(`.${site}`))
}

export function blockedSite(work: WorkSession, sites: string[], url: string, now: number) {
  const site = siteOf(url, sites)
  const { allowed } = work
  return allowed && allowed.site === site && now < allowed.until ? undefined : site
}

// Unchanged when there is nothing left to allow, whatever a page still offers.
export const allowSite = (work: WorkSession, site: string, now: number): WorkSession =>
  isWorking(work, now) && work.strikes < MAX_STRIKES
    ? { ...work, allowed: { site, until: now + ALLOW_MS } }
    : work

// "https://www.Example.com/page" and "example.com" are the same site.
export function cleanSite(typed: string) {
  const text = typed.trim()
  const url = text.includes('://') ? text : `https://${text}`
  if (!URL.canParse(url)) return undefined
  const host = new URL(url).hostname.replace(/^www\./, '')
  return host.includes('.') ? host : undefined
}
