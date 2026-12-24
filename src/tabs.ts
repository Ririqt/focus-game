// Closing the last tab would close the window, so that one gets a new tab page instead.
export async function closeTab() {
  const tab = await chrome.tabs.getCurrent()
  if (!tab?.id) return
  const { length } = await chrome.tabs.query({ windowId: tab.windowId })
  if (length > 1) await chrome.tabs.remove(tab.id)
  else await chrome.tabs.update(tab.id, { url: 'chrome://newtab/' })
}
