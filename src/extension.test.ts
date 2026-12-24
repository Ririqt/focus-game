import { beforeEach, expect, it, vi } from 'vitest'
import manifest from '../public/manifest.json'
import { APP_NAME } from './config'
import { startWork } from './work'

let click: () => Promise<void>
let alarm: () => Promise<void>
let changed: (changes: object) => Promise<void>
let open: { tabId: number; windowId: number; documentUrl: string }[]
const HOME = 'chrome-extension://id/index.html'
const create = vi.fn(async () => void open.push({ tabId: 4, windowId: 2, documentUrl: HOME }))
const setAlarm = vi.fn(async () => {})
const clearAlarm = vi.fn(async () => {})
const showTab = vi.fn(async () => {})
const showWindow = vi.fn(async () => {})

beforeEach(async () => {
  open = []
  vi.clearAllMocks()
  vi.stubGlobal('chrome', {
    action: { onClicked: { addListener: (listener: typeof click) => (click = listener) } },
    runtime: {
      getContexts: async () => [...open],
      getURL: (path: string) => `chrome-extension://id/${path}`,
      onStartup: { addListener: () => {} },
      onInstalled: { addListener: () => {} },
    },
    alarms: {
      create: setAlarm,
      clear: clearAlarm,
      onAlarm: { addListener: (listener: typeof alarm) => (alarm = listener) },
    },
    storage: { onChanged: { addListener: (listener: typeof changed) => (changed = listener) } },
    tabs: { create, update: showTab },
    windows: { update: showWindow },
  })
  vi.resetModules()
  await import('./background')
})

it('asks for little, and lets the page run WebAssembly but not eval', () => {
  expect(manifest).toMatchObject({ manifest_version: 3, name: APP_NAME, permissions: ['storage', 'alarms'] })
  expect(manifest).not.toHaveProperty('host_permissions')
  const policy = manifest.content_security_policy.extension_pages
  expect(policy).toContain("script-src 'self' 'wasm-unsafe-eval';")
  expect(policy).toContain("connect-src 'self'")
})

it('opens the drill from the toolbar icon', async () => {
  await click()
  expect(create).toHaveBeenCalledExactlyOnceWith({ url: 'index.html' })
})

it('goes back to a drill that is already open', async () => {
  open = [{ tabId: 5, windowId: 1, documentUrl: 'chrome-extension://id/block.html' }]
  open.push({ tabId: 7, windowId: 3, documentUrl: HOME })
  await click()
  expect(create).not.toHaveBeenCalled()
  expect(showTab).toHaveBeenCalledWith(7, { active: true })
  expect(showWindow).toHaveBeenCalledWith(3, { focused: true })
})

it('opens one drill on a double click', async () => {
  await Promise.all([click(), click()])
  expect(create).toHaveBeenCalledOnce()
})

it('wakes when the work lock ends, and counts it', async () => {
  const work = startWork({ task: 'Read', minutes: 25, now: Date.now(), id: 'w' })
  const store = (saved: object) => localStorage.setItem('bait-block:work', JSON.stringify(saved))
  store(work)
  await changed({ 'bait-block:work': {} })
  expect(setAlarm).toHaveBeenLastCalledWith('wake', { when: work.endsAt })
  store({ ...work, endsAt: Date.now() })
  await alarm()
  expect(clearAlarm).toHaveBeenLastCalledWith('wake')
  expect(localStorage.getItem('bait-block:streak')).toContain('"totalSessions":1')
})
