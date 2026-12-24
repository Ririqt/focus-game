import { checkTab, clearOpenTabs, endAllowance, endVideo } from './guard'
import { sendNotices } from './notices'
import { settleWork, WORK_KEY } from './storage'
import { isWorking } from './work'

let opening = false

// Two open drills would overwrite each other's save, so the icon goes back to the open one.
async function openDrill() {
  const tabs = await chrome.runtime.getContexts({ contextTypes: ['TAB'] })
  const home = chrome.runtime.getURL('index.html')
  const open = tabs.find((tab) => tab.documentUrl?.startsWith(home))
  try {
    if (!open) throw new Error('Not open')
    await chrome.tabs.update(open.tabId, { active: true })
    await chrome.windows.update(open.windowId, { focused: true })
  } catch {
    // Not open, or listed a moment longer than it was.
    await chrome.tabs.create({ url: 'index.html' })
  }
}

async function showHome() {
  if (opening) return
  opening = true
  await openDrill().finally(() => (opening = false))
}

chrome.action.onClicked.addListener(showHome)
chrome.notifications.onClicked.addListener(async (id) => {
  await Promise.all([chrome.notifications.clear(id), showHome()])
})

// Chrome stops this worker whenever it likes, so all it knows is in storage. It does what is
// due, then sets one alarm for the next moment that matters.
async function wake() {
  const now = Date.now()
  await settleWork(now)
  await clearOpenTabs(now)
  await endAllowance(now)
  const work = await sendNotices(now)
  if (isWorking(work, now)) {
    const { endsAt, allowed, nextCheckAt } = work
    const when = Math.min(endsAt, allowed?.until ?? endsAt, nextCheckAt ?? endsAt)
    await chrome.alarms.create('wake', { when })
  } else await chrome.alarms.clear('wake')
}

// Also on every start: an alarm is lost if this was stopped just before setting it.
void wake()
chrome.alarms.onAlarm.addListener(wake)
chrome.runtime.onStartup.addListener(wake)
chrome.runtime.onInstalled.addListener(wake)
chrome.storage.onChanged.addListener(async (changes) => {
  if (WORK_KEY in changes) await wake()
})

chrome.tabs.onUpdated.addListener(async (tabId, change) => {
  if (change.url || change.status === 'loading') await checkTab(tabId)
})
// Also when a tab comes to the front, in case a visit was missed.
chrome.tabs.onActivated.addListener(({ tabId }) => checkTab(tabId))
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId < 0) return // Chrome itself lost the focus
  const [tab] = await chrome.tabs.query({ active: true, windowId })
  if (tab?.id) await checkTab(tab.id)
})
chrome.runtime.onMessage.addListener(async (message, { tab }) => {
  if (message?.type === 'videoEnded' && tab?.id) await endVideo(tab.id, message.seconds)
})
