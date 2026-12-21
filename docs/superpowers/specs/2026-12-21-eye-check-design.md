# Eye check: design

Date: 2026-12-21. Adds to "Leaving, reload and lock" in `2026-12-12-bait-block-design.md`. Approved by the owner on 2026-12-21.

## Why

The game catches a player who switches tabs, but not one who stays on the tab and looks at their phone. The owner wants looking away to cost the same as leaving. The Day 9 webcam test (`spike/webcam/`, plan `docs/superpowers/plans/2026-12-21-day-9-webcam-test.md`) showed in-browser face tracking is good enough. The owner tried it in Chrome and judged it fine with the default thresholds.

## The rule

- Looking away from the screen for more than 5 s counts like leaving the tab (owner's ruling, 2026-12-21).
- Past 5 s the plant dims right away and shows the same "Your plant dimmed." as leaving. It costs the same 20 resilience, and a bait showing at the time closes as resisted. Time away beyond the first 5 s does not count toward the drill. The player looks back and taps Relight.
- 60 s of looking away in a row abandons the drill, like a 60 s absence (`LONG_GAP_MS`).
- "Away" means any of: head turned more than 25° (yaw), head tilted more than 20° (pitch), eyes glancing aside (score above 0.5), eyes glancing down (score above 0.55), or no face in view. These are the Day 9 defaults that the owner approved.

## What the player sees

- **Start screen:** an "Eye check" switch, off by default. Turning it on asks for the camera permission once and loads the face model, then shows "Eye check ready" or a plain reason it failed. The setting is remembered, like mute.
- **During a drill:** a small dot shows the camera is watching. It stays still while the player is looking and fills as a look-away nears 5 s. No video is shown.
- **The camera light** is on only from Start until the drill ends, quits or is abandoned.

## Approaches

| Approach | Trade-off | Outcome |
|---|---|---|
| MediaPipe Face Landmarker in the page, as in the Day 9 test | Proven on the owner's camera; gives head pose and eye direction; a large download (about 14 MB engine and 4 MB model) | **Picked** |
| The browser's built-in FaceDetector | No download, but it is behind a flag in Chrome and gives no head pose or eye direction | Dropped |
| Run tracking in the Chrome extension | The extension is not built yet, and the drill page is where the camera prompt belongs | Dropped |

## Constraints

- The video is analysed in the page and never saved, sent or shown.
- The face model and its wasm engine are served by the game itself, so a drill makes no request to Google or a CDN. The Day 9 test page may keep fetching from Google.
- They load only when eye check is on. A player who never turns it on downloads nothing extra.
- No new runtime dependency besides `@mediapipe/tasks-vision` (moves from a dev dependency to a dependency).
- About 250 added lines in `src` per build day, tests included. The work is three build days: the switch and the camera; the looking-or-away check; wiring it into the drill.

## Calls made by Claude (the owner can change them)

- **The camera failing is not looking away.** If the camera stops (unplugged, or another app takes it), eye check turns off for that drill with a note, and nothing is charged. No face while the camera works does count as away.
- **No double charge.** While the tab is hidden, only the existing leaving rule applies. The look-away timer resets when the tab is hidden and starts fresh on return.
- **Warm-up:** looking away during the 5 s warm-up is free and the warm-up waits, the same as leaving.
- **While dimmed:** looking away costs nothing more. Its timer still runs, so 60 s away in a row abandons the drill. Relight works whether or not the player is looking.
- **Not ready yet:** if the model is still loading when a drill starts, the drill runs and looking away is not counted until it is ready.
- **After a reload,** a restored drill restarts the camera on its own if eye check is on. If that fails, the drill goes on without it and shows the note.
- **Thresholds are constants in `src/config.ts`,** not settings on screen.
- **The round summary is unchanged.** Look-aways are not listed separately.
- **Detection runs at about 10 checks a second** to spare the CPU, with GPU first and a CPU fallback.
- **The dot respects reduced motion:** it changes in steps instead of filling smoothly.

## Left to the builder

- How the look-away feeds the session reducer. A sensible fit is for looking away to hold back `lastSeenAt` the way a hidden tab does, so `afterAbsence` charges it. Check that the dim lands at the 5 s mark while the page is still visible.
- How the wasm and model reach `public/`: committed, or copied at install or build time. Never fetched from a CDN at play time.
- Moving the pure logic from `spike/webcam/gaze.ts` into `src` with its tests. The spike itself stays throwaway.
- The dot's look and the switch's wording, in the game's existing style.

## Not in scope

- Counting look-aways in the summary or history.
- A calibration step or on-screen threshold settings.
- Phones. The game is checked at 375 px, but eye check is tested only on a desktop webcam.
