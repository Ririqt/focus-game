import { siteOf } from './sites'

export interface Video {
  id: string
  title: string
  channel: string
  description: string
  seconds: number
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`

// The one video a link is for. Shorts, lists, search and the home page have none.
export function videoIdOf(link: string) {
  const text = link.trim()
  const address = text.includes('://') ? text : `https://${text}`
  const site = siteOf(address, ['youtube.com', 'youtu.be'])
  if (!site) return undefined
  const { pathname, searchParams } = new URL(address)
  const id = site === 'youtu.be' ? pathname.slice(1) : pathname === '/watch' && searchParams.get('v')
  return id && /^[\w-]{11}$/.test(id) ? id : undefined
}

// The page carries the details as JSON text, long before the video could play. Null if it
// has none for this video: private, removed, or YouTube changed its page.
function details(html: string, id: string): Video | null {
  const start = html.indexOf(`"videoDetails":{"videoId":"${id}"`)
  if (start < 0) return null
  const text = html.slice(start)
  const field = (name: string): string =>
    JSON.parse(text.match(new RegExp(`"${name}":("(?:[^"\\\\]|\\\\.)*")`))?.[1] ?? '""')
  const title = field('title')
  if (!title) return null
  const seconds = Number(field('lengthSeconds'))
  return { id, title, channel: field('author'), description: field('shortDescription'), seconds }
}

export async function readVideo(id: string) {
  try {
    const signal = AbortSignal.timeout(15_000)
    const page = await fetch(watchUrl(id), { credentials: 'omit', signal })
    return details(await page.text(), id)
  } catch {
    return null
  }
}
