# Day 10: Eye Check Switch and Camera Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The start screen gets an "Eye check" switch that gets the camera and the face model ready, and remembers the choice. The camera stays closed during a drill until Day 11.

**Architecture:** `src/eyes.ts` wraps the browser: it opens and closes the camera, loads the face model once, and turns errors into plain reasons. `src/useEyeCheck.ts` is a hook that holds the setting, asks for the camera and gets the model ready. `App` passes it to the start screen.

**Tech Stack:** React, TypeScript, Vitest, `@mediapipe/tasks-vision` 1.5.0 (moves to `dependencies`, still pinned).

**Spec:** `docs/superpowers/specs/2026-12-21-eye-check-design.md`. This is day one of its three. Day 11 opens the camera during a drill and adds the looking-or-away check. Day 12 wires it into the drill and adds the dot.

## Global Constraints

- The video is never saved, sent or shown.
- The game makes no request to Google or a CDN.
- Nothing extra is downloaded while eye check is off.
- Turning the switch on opens the camera for a moment to ask permission, then closes it. It is not open at any other time yet.
- Under 250 added lines in `src`, tests included (`git diff --numstat f839e8c -- src`).

## Rulings on what the spec left open

- **The camera during a drill moves to Day 11.** Built here as well, the day came to 293 added lines, over the limit. Until something reads the camera, it would only turn its light on.
- **The library sends usage metrics to Google** (`odml.pa.googleapis.com`), says so in its README, and has no setting to stop it. The spec allows no such request, so `index.html` gets the page policy `connect-src 'self'`. The browser then blocks the request, and the library carries on. The Day 9 test page is a separate page and is not covered.
- **The wasm engine comes from the installed package** through Vite's `?url` imports, so it is not committed or copied by a script. The face model is not in the package, so it is committed as `public/face_landmarker.task` (3.76 MB, approved by the owner on 2026-12-22, md5 `b0e7274907a1644404fef66b28dd6d85`).
- **The camera is asked for before the model is loaded,** so a refusal downloads nothing.
- **If the camera is refused, the switch goes back to off** with the reason. If the model fails to load, the switch stays on with the reason, and switching it off and on tries again.
- **A remembered switch loads the model on page load** and does not touch the camera.

## Review Focus

- Switching off while it is getting ready must not switch it back on.
- The built version loads the model, not only the dev server.

---

### Task 1: The switch and the camera

**Files:** Create `src/eyes.ts`, `src/useEyeCheck.ts`, `src/eyes.test.ts`, `src/useEyeCheck.test.tsx`, `public/face_landmarker.task`. Modify `src/storage.ts`, `src/App.tsx`, `src/components/IdleScreen.tsx`, `src/main.tsx`, `index.html`, `package.json`, `README.md`.

**Interfaces:**
- `eyes.ts`: `openCamera(): Promise<MediaStream>`, `closeCamera(stream?)`, `loadModel(): Promise<FaceLandmarker>`, `problemWith(error): string`
- `useEyeCheck(saved: boolean)`: `{ on, toggle, text }`
- `storage.ts`: `saveEyeCheck(on)`, `loadEyeCheck()`

- [x] **Step 1: Write the failing tests:**
  - it starts off, and a drill then opens no camera and loads no model
  - turning it on closes the camera again, says ready and is remembered
  - a refused camera gives the reason, loads no model and leaves the switch off
  - switching off while it is getting ready stays off
  - a remembered switch loads the model without the camera
  - a model that does not load gives the reason
  - the GPU failing falls back to the CPU, and a failed load can be tried again
  - the page policy allows only the game's own address
- [x] **Step 2:** `npx vitest run src/useEyeCheck.test.tsx`. Expected: FAIL.
- [x] **Step 3:** Implement. Then `npm test`, `npm run build` and `npm run lint` pass.
- [x] **Step 4:** In the browser, on the built version: the model loads, no request reaches Google, and nothing extra loads with the switch off.
- [x] **Step 5:** Commit `feat: add the eye check switch and camera`.

## For Day 11

- The camera opens with the drill and closes on quit, completion and abandonment. A restored drill opens it too.
- A camera that opens after Quit, or on React StrictMode's second run, must be closed at once.
- A failed or stopped camera (the track's `ended` event) gives a note and the drill goes on. The next drill tries again.
- Show the note out of the flow, so nothing moves under a finger. Change the start screen's "Coming soon" line.

## Left for the owner

- A check in Chrome with the real webcam: turning the switch on asks for the camera, the light goes off again and it says ready. The app's browser pane blocks cameras.

## Verified here, and not

- Checked on the built version in the app's browser pane: nothing extra loads with the switch off. A refused camera gives its reason and downloads nothing. With a fake camera, the camera closes again and the model loads from the game. After a minute the library tried to reach `odml.pa.googleapis.com` and the browser blocked it. The dev server loads the model too.
- Not checked: a real webcam and its light, and the GPU failing for real.
