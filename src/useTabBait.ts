import { useEffect } from 'react'
import type { BaitKind } from './session'

const TITLES: Partial<Record<BaitKind, string>> = {
  vanishingSeed: '(1) Rare seed',
  halfSentence: '(1) About your focus',
}

// The tab itself takes part in some baits. It never costs anything: clicking the tab only
// leads back to the drill.
export function useTabBait(kind?: BaitKind) {
  useEffect(() => {
    const title = kind && TITLES[kind]
    if (!title) return
    const icon = document.querySelector('link[rel="icon"]')
    const before = { title: document.title, href: icon?.getAttribute('href') }
    document.title = title
    icon?.setAttribute('href', 'favicon-dot.svg')
    return () => {
      document.title = before.title
      if (before.href) icon?.setAttribute('href', before.href)
    }
  }, [kind])
}
