let opening = false

// Two open drills would overwrite each other's save, so the icon goes back to the open one.
async function openDrill() {
  const [open] = await chrome.runtime.getContexts({ contextTypes: ['TAB'] })
  if (!open) return chrome.tabs.create({ url: 'index.html' })
  await chrome.tabs.update(open.tabId, { active: true })
  await chrome.windows.update(open.windowId, { focused: true })
}

chrome.action.onClicked.addListener(async () => {
  if (opening) return
  opening = true
  await openDrill().finally(() => (opening = false))
})
