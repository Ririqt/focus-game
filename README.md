# Bait Block

A Chrome extension for staying with one thing. It has a short focus drill, where baits try to get you to click, and a work lock that keeps distracting sites away while you work.

It is practice and friction, not treatment. "Bait Block" is a working name.

## The drill

- Drag to pick 5 to 15 minutes, or type a longer time, up to 180. After a 5 second warm-up the countdown starts.
- The plant grows under its dome while night turns to sunrise outside the glasshouse.
- Leave the baits alone. Clicking one dims the plant until you relight it.
- Tap the dewdrops: they water the plant. Each one you miss dries it out a step, from thirsty to wilting to dead, and each catch brings it back a step. A dead plant stays dead and stops growing. It also needs 60% of the dewdrops to bloom.
- Each dewdrop scores a point for every second you waited for it, twice that if you tap it within 2 seconds, and up to 25 more for catches in a row. The best score of each drill length is kept.
- Leaving for more than 5 seconds costs resilience, and after 60 seconds the drill is abandoned.
- A reload keeps a running drill.
- A chime marks the end. Background noise, off by default, plays a low rumble during the drill. Mute is in the top corner.
- Eye check, off by default, runs your camera during a drill. Looking away for more than 5 seconds costs the same as leaving, and a dot in the corner fills as those seconds run out. If the camera stops, the drill goes on without it.
- A finished drill shows a round summary, asks for your next real action and counts towards a daily streak.

## The work lock

- Type your task and pick 25, 50 or 90 minutes.
- YouTube, Reddit, Facebook, Instagram, TikTok and X are blocked. You can change the list between work locks.
- Tabs already on a blocked site go to a reminder page when you start, and can be opened again from there at the end.
- The first two visits to a blocked site show your task, with "Back to work" or "Allow 2 minutes". From the third on, blocked sites stay blocked until the end.
- A learning pass opens one YouTube video, if a judge finds it related to your task. You get 3 per work lock, and can overrule the judge once. When the video ends, the tab closes after a 60 second warning.
- The judge is Chrome's built-in AI if you download it from the work lock page. Otherwise it matches words.
- "Still on it?" arrives every 3 to 8 minutes, unless you turn it off.
- The same plant grows with your work lock, and a blocked page shows how far it has come.
- A finished work lock counts for the streak, like a drill.

History keeps your slips for 30 days: the site's name, the time and what you chose. For learning passes it also keeps the video's title and your reason. You can clear it.

It cannot see your phone, other apps or other browsers. The designs are in [docs/superpowers/specs](docs/superpowers/specs).

## Use it in Chrome

```sh
npm install
npm run build
```

1. Open `chrome://extensions` and turn on Developer mode.
2. Press "Load unpacked" and pick the `dist` folder.
3. Click the Bait Block icon to open it. If you do not see the icon, look in the puzzle-piece menu and pin it.

After a new build, press the reload arrow on the extension's card. This closes its open pages.

It keeps your streak and settings on this computer. Chrome ties them to the folder's location, so moving the folder starts them over.

Everything stays on this computer. The only address the extension talks to is youtube.com, to read a video's title before it plays.

| Permission | Why |
|---|---|
| Read your browsing history | See which site a tab is on during a work lock. Nothing is read or kept outside one |
| Read and change data on youtube.com | Read a video's details, and notice when it ends |
| Notifications | "Still on it?" and "Time is up" |

## Work on it

```sh
npm run dev
```

This runs the drill as an ordinary page, with its own separate streak and settings. The work lock counts down there but blocks nothing.

## Check it

```sh
npm test
npm run lint
npm run build
```

Built with React, TypeScript, Vite, Tailwind CSS and Vitest.

Eye check runs [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) in the page. The video is never saved or sent. The model, `public/face_landmarker.task`, is Google's. The library also tries to send usage metrics to Google, and the page policy in `index.html` blocks that.
