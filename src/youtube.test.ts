import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const send = vi.fn(async () => {})
beforeEach(async () => {
  vi.stubGlobal('chrome', { runtime: { id: 'x', sendMessage: send } })
  document.body.innerHTML = '<div id="movie_player"><video></video></div><video id="preview"></video>'
  vi.resetModules()
  await import('./youtube')
})
afterEach(() => vi.unstubAllGlobals())

it('reports the end of the video, not of an ad or a preview', () => {
  const player = document.querySelector('#movie_player')!
  const end = (video: Element) => video.dispatchEvent(new Event('ended'))
  end(document.querySelector('#preview')!)
  player.classList.add('ad-showing')
  end(player.firstElementChild!)
  expect(send).not.toHaveBeenCalled()
  player.classList.remove('ad-showing')
  end(player.firstElementChild!)
  expect(send).toHaveBeenCalledExactlyOnceWith({ type: 'videoEnded', seconds: 0 })
})
