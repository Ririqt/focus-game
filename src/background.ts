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
  const work = await settleWork(now)
  if (isWorking(work, now)) await chrome.alarms.create('wake', { when: work.endsAt })
  else await chrome.alarms.clear('wake')
}

chrome.alarms.onAlarm.addListener(wake)
chrome.runtime.onStartup.addListener(wake)
chrome.runtime.onInstalled.addListener(wake)
chrome.storage.onChanged.addListener(async (changes) => {
  if (WORK_KEY in changes) await wake()
})
