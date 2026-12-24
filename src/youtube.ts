// Runs inside youtube.com and only says that a video ended. Nothing may be imported here:
// Chrome loads this file as a plain script.
document.addEventListener(
  'ended',
  ({ target }) => {
    const player = document.querySelector('#movie_player')
    if (!(target instanceof HTMLVideoElement) || !player?.contains(target)) return
    // Ads play in the same place.
    if (player.classList.contains('ad-showing')) return
    // No id once the extension was reloaded: this copy is then cut off from it.
    if (chrome.runtime?.id)
      void chrome.runtime.sendMessage({ type: 'videoEnded', seconds: target.currentTime })
  },
  true,
)
