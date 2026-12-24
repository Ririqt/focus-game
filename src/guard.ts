import { addSlip, changeWork, loadSites } from './storage'
import { blockedSite, isWorking, MAX_STRIKES, passFor, type WorkSession } from './work'

type Tab = chrome.tabs.Tab

// Where a tab is going, or where it is.
const addressOf = (tab: Tab) => tab.pendingUrl || tab.url || ''

async function showReminder(tab: Tab, site: string, slip = '') {
  const page = new URLSearchParams({ slip, site, from: addressOf(tab) })
  const url = chrome.runtime.getURL(`block.html?${page}`)
  // A tab that has just been closed needs no reminder.
  await chrome.tabs.update(tab.id!, { url }).catch(() => {})
}

// Tabs that were on a blocked site before the work lock began. Nobody visited them during it,
// so they cost no strike and leave no slip.
async function sweep(work: WorkSession, now: number) {
  const sites = await loadSites()
  for (const tab of await chrome.tabs.query({})) {
    const site = blockedSite(work, sites, addressOf(tab), now)
    if (site) await showReminder(tab, site)
  }
  return { ...work, swept: true }
}

export const clearOpenTabs = (now: number) =>
  changeWork(async (work) => (isWorking(work, now) && !work.swept ? sweep(work, now) : work))

// One reminder is one strike, however many tabs it takes over.
async function remind(work: WorkSession, site: string, tabs: Tab[], now: number) {
  const id = crypto.randomUUID()
  const strikes = work.strikes + 1
  await addSlip({ id, at: now, site, choice: strikes >= MAX_STRIKES ? 'blocked' : 'none' })
  for (const tab of tabs) await showReminder(tab, site, id)
  return { ...work, strikes }
}

// Chrome reports one visit several times. Each report waits its turn and looks at the tab
// again, so only the first one finds it still on the site.
export const checkTab = (tabId: number) =>
  changeWork(async (work) => {
    const now = Date.now()
    if (!isWorking(work, now)) return work
    if (!work.swept) return sweep(work, now)
    const tab = await chrome.tabs.get(tabId).catch(() => undefined)
    const site = tab && blockedSite(work, await loadSites(), addressOf(tab), now)
    return site ? remind(work, site, [tab], now) : work
  })

// Once the 2 minutes are over, every tab still on that site goes back to the reminder.
export const endAllowance = (now: number) =>
  changeWork(async (work) => {
    if (!isWorking(work, now) || !work.allowed || now < work.allowed.until) return work
    const { site } = work.allowed
    const ended = { ...work, allowed: null }
    const all = await chrome.tabs.query({})
    // A video with a pass stays.
    const tabs = all.filter((tab) => blockedSite(ended, [site], addressOf(tab), now))
    return tabs.length ? remind(ended, site, tabs, now) : ended
  })

const CLOSING_MS = 60_000

// The tab leaves YouTube at once, so the next video cannot start by itself.
export const endVideo = (tabId: number, seconds: number) =>
  changeWork(async (work) => {
    const now = Date.now()
    if (!isWorking(work, now)) return work
    const tab = await chrome.tabs.get(tabId).catch(() => undefined)
    const pass = tab && passFor(work, addressOf(tab))
    if (!pass || seconds < pass.seconds - 5) return work
    const url = chrome.runtime.getURL(`block.html?closes=${now + CLOSING_MS}`)
    await chrome.tabs.update(tabId, { url }).catch(() => {})
    return work
  })
