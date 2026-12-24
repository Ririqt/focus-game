import { checkTab, endAllowance } from './guard'
import { settleWork, WORK_KEY } from './storage'
import { isWorking } from './work'

let opening = false

// Two open drills would overwrite each other's save, so the icon goes back to the open one.
async function openDrill() {
  const tabs = await chrome.runtime.getContexts({ contextTypes: ['TAB'] })
  const home = chrome.runtime.getURL('index.html')
  const open = tabs.find((tab) => tab.documentUrl?.startsWith(home))
  if (!open) return chrome.tabs.create({ url: 'index.html' })
  await chrome.tabs.update(open.tabId, { active: true })
  await chrome.windows.update(open.windowId, { focused: true })
}

chrome.action.onClicked.addListener(async () => {
  if (opening) return
  opening = true
  await openDrill().finally(() => (opening = false))
})

// Chrome stops this worker whenever it likes, so all it knows is in storage. It does what is
// due, then sets one alarm for the next moment that matters.
async function wake() {
  const now = Date.now()
  await settleWork(now)
  const work = await endAllowance(now)
  if (isWorking(work, now)) {
    const when = Math.min(work.endsAt, work.allowed?.until ?? Infinity)
    await chrome.alarms.create('wake', { when })
  } else await chrome.alarms.clear('wake')
}

chrome.alarms.onAlarm.addListener(wake)
chrome.runtime.onStartup.addListener(wake)
chrome.runtime.onInstalled.addListener(wake)
chrome.storage.onChanged.addListener(async (changes) => {
  if (WORK_KEY in changes) await wake()
})

chrome.tabs.onUpdated.addListener(async (tabId, change) => {
  if (change.url || change.status === 'loading') await checkTab(tabId)
})
// A tab that was open before the work lock is caught when it comes to the front.
chrome.tabs.onActivated.addListener(({ tabId }) => checkTab(tabId))
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId < 0) return // Chrome itself lost the focus
  const [tab] = await chrome.tabs.query({ active: true, windowId })
  if (tab?.id) await checkTab(tab.id)
})
