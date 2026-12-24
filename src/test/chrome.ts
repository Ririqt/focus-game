import { vi } from 'vitest'

export interface FakeTab {
  id: number
  windowId: number
  url: string
}
type Listener = (...args: never[]) => unknown

// The parts of Chrome the extension uses, with real tabs to look at. Storage is left out, so
// everything lands in localStorage.
export function fakeChrome() {
  const tabs: FakeTab[] = []
  const listeners: Record<string, Listener> = {}
  const event = (name: string) => ({ addListener: (listener: Listener) => (listeners[name] = listener) })
  const contexts: object[] = []
  const chrome = {
    action: { onClicked: event('click') },
    runtime: {
      getContexts: async () => [...contexts],
      getURL: (path: string) => `chrome-extension://id/${path}`,
      onMessage: event('message'),
      onStartup: event('startup'),
      onInstalled: event('installed'),
    },
    alarms: {
      create: vi.fn(async () => {}),
      clear: vi.fn(async () => {}),
      onAlarm: event('alarm'),
    },
    storage: { onChanged: event('changed') },
    notifications: {
      create: vi.fn(async () => {}),
      clear: vi.fn(async () => {}),
      onClicked: event('notified'),
    },
    tabs: {
      create: vi.fn(async () => void contexts.push({ documentUrl: 'chrome-extension://id/index.html' })),
      get: async (id: number) => {
        const tab = tabs.find((tab) => tab.id === id)
        if (!tab) throw new Error('No tab')
        return { ...tab }
      },
      getCurrent: async () => tabs[0],
      query: async ({ windowId }: { windowId?: number }) =>
        tabs.filter((tab) => !windowId || tab.windowId === windowId),
      update: vi.fn(async (id: number, change: object) => {
        const tab = tabs.find((tab) => tab.id === id)
        if (tab) Object.assign(tab, change)
      }),
      remove: vi.fn(async () => {}),
      onUpdated: event('updated'),
      onActivated: event('activated'),
    },
    windows: { update: vi.fn(async () => {}), onFocusChanged: event('focused') },
  }
  vi.stubGlobal('chrome', chrome)
  const fire = (name: string, ...args: unknown[]) => listeners[name](...(args as never[]))
  return { chrome, tabs, contexts, fire }
}

// Web Locks as the browser has them: one holder at a time for each name.
export function fakeLocks() {
  const last = new Map<string, Promise<unknown>>()
  const request = (name: string, job: () => Promise<unknown>) => {
    const turn = (last.get(name) ?? Promise.resolve()).then(job)
    last.set(name, turn.catch(() => {}))
    return turn
  }
  Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true })
}
