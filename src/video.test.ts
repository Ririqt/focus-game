import { afterEach, expect, it, vi } from 'vitest'
import { readVideo, videoIdOf } from './video'

const ID = 'dQw4w9WgXcQ'
afterEach(() => vi.unstubAllGlobals())

it('takes the link of one video, and nothing else on YouTube', () => {
  const good = [`https://www.youtube.com/watch?v=${ID}`, `https://m.youtube.com/watch?list=PL1&v=${ID}&t=9s`]
  for (const link of [...good, `https://youtu.be/${ID}?si=x`, ` youtube.com/watch?v=${ID} `])
    expect(videoIdOf(link)).toBe(ID)
  const bad = ['', 'cats', 'https://www.youtube.com/', `https://www.youtube.com/shorts/${ID}`]
  bad.push('https://www.youtube.com/results?search_query=cats', 'https://www.youtube.com/watch?v=short')
  bad.push(`https://example.com/watch?v=${ID}`, `https://notyoutube.com/watch?v=${ID}`)
  for (const link of bad) expect(videoIdOf(link)).toBeUndefined()
})

// The page holds more than one "videoDetails", in the order YouTube sends them.
const page = (id: string) =>
  `<script>var a = {"videoDetails":{"videoId":"other-video","title":"Wrong","author":"No"}};
  var b = {"videoDetails":{"videoId":"${id}","title":"Cells \\"101\\" \\u0026 more","lengthSeconds":"213",
  "keywords":["a"],"shortDescription":"Line 1\\nsays \\"author\\":\\"x\\"","author":"Bio Lab"}};</script>`

it('reads the details out of the page, without your cookies', async () => {
  const fetch = vi.fn(async () => new Response(page(ID)))
  vi.stubGlobal('fetch', fetch)
  expect(await readVideo(ID)).toEqual({
    id: ID,
    title: 'Cells "101" & more',
    channel: 'Bio Lab',
    description: 'Line 1\nsays "author":"x"',
    seconds: 213,
  })
  expect(fetch).toHaveBeenCalledWith(
    `https://www.youtube.com/watch?v=${ID}`,
    expect.objectContaining({ credentials: 'omit' }),
  )
})

it('gives nothing when the video cannot be read', async () => {
  vi.stubGlobal('fetch', async () => new Response(page('AAAAAAAAAAA')))
  expect(await readVideo(ID)).toBeNull()
  vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('offline')))
  expect(await readVideo(ID)).toBeNull()
})
