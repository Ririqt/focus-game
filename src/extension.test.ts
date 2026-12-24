import { beforeEach, expect, it, vi } from 'vitest'
import manifest from '../public/manifest.json'
import { APP_NAME } from './config'

let click: () => Promise<void>
let open: { tabId: number; windowId: number }[]
const create = vi.fn(async () => void open.push({ tabId: 4, windowId: 2 }))
const showTab = vi.fn(async () => {})
const showWindow = vi.fn(async () => {})

beforeEach(async () => {
  open = []
  vi.clearAllMocks()
  vi.stubGlobal('chrome', {
    action: { onClicked: { addListener: (listener: typeof click) => (click = listener) } },
    runtime: { getContexts: async () => [...open] },
    tabs: { create, update: showTab },
    windows: { update: showWindow },
  })
  vi.resetModules()
  await import('./background')
})

it('asks for nothing but storage, and lets the page run WebAssembly but not eval', () => {
  expect(manifest).toMatchObject({ manifest_version: 3, name: APP_NAME, permissions: ['storage'] })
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
  open = [{ tabId: 7, windowId: 3 }]
  await click()
  expect(create).not.toHaveBeenCalled()
  expect(showTab).toHaveBeenCalledWith(7, { active: true })
  expect(showWindow).toHaveBeenCalledWith(3, { focused: true })
})

it('opens one drill on a double click', async () => {
  await Promise.all([click(), click()])
  expect(create).toHaveBeenCalledOnce()
})
