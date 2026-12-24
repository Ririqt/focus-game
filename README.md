# Bait Block

A short focus drill. A plant grows under a glass dome while you keep your eyes on it, and baits try to get you to click. It runs as a Chrome extension. A work lock for distracting sites is planned.

It is practice and friction, not treatment. "Bait Block" is a working name.

## The drill so far

- Pick 5, 7 or 10 minutes. After a 5 second warm-up the countdown starts.
- Leave the baits alone. Clicking one dims the plant until you relight it.
- Tap the dewdrops. Missing too many means no bloom.
- Leaving for more than 5 seconds costs resilience, and after 60 seconds the drill is abandoned.
- A reload keeps a running drill.
- Brown noise plays during the drill and a chime marks the end. Mute is in the top corner.
- Eye check, off by default, runs your camera during a drill. Looking away for more than 5 seconds costs the same as leaving, and a dot in the corner fills as those seconds run out. If the camera stops, the drill goes on without it.
- A finished drill shows a round summary, asks for your next real action and counts towards a daily streak.

The work lock is not built yet. The [design spec](docs/superpowers/specs/2026-12-12-bait-block-design.md) has the day-by-day order.

## Use it in Chrome

```sh
npm install
npm run build
```

1. Open `chrome://extensions` and turn on Developer mode.
2. Press "Load unpacked" and pick the `dist` folder.
3. Click the Bait Block icon to open the drill. Clicking it again goes back to the open drill.

After a new build, press the reload arrow on the extension's card. The extension only asks for storage, and it keeps your streak and settings on this computer. Chrome ties them to the folder's location, so moving the folder starts them over.

## Work on it

```sh
npm run dev
```

This runs the drill as an ordinary page, with its own separate streak and settings.

## Check it

```sh
npm test
npm run lint
npm run build
```

Built with React, TypeScript, Vite, Tailwind CSS and Vitest.

Eye check runs [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) in the page. The video is never saved or sent. The model, `public/face_landmarker.task`, is Google's. The library also tries to send usage metrics to Google, and the page policy in `index.html` blocks that.
