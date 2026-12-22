# Day 10: Eye Check Switch and Camera Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The start screen gets an "Eye check" switch that gets the camera and the face model ready, and the camera runs during a drill. Nothing is judged yet.

**Architecture:** `src/eyes.ts` wraps the browser: it opens and closes the camera, loads the face model once, and turns errors into plain reasons. `src/useEyeCheck.ts` is a hook that holds the setting and decides when the camera is open. `App` passes it to the start screen and shows a problem during a drill.

**Tech Stack:** React, TypeScript, Vitest, `@mediapipe/tasks-vision` 1.5.0 (moves to `dependencies`, still pinned).

**Spec:** `docs/superpowers/specs/2026-12-21-eye-check-design.md`. This is day one of its three. Day 11 is the looking-or-away check, and Day 12 wires it into the drill and adds the dot.

## Global Constraints

- The video is never saved, sent or shown.
- The game makes no request to Google or a CDN.
- Nothing extra is downloaded while eye check is off.
- The camera is open only while a drill runs. Turning the switch on opens it for a moment to ask permission, then closes it.
- Under 250 added lines in `src`, tests included (`git diff --numstat f839e8c -- src`).

## Rulings on what the spec left open

- **The library sends usage metrics to Google** (`odml.pa.googleapis.com`), says so in its README, and has no setting to stop it. The spec allows no such request, so `index.html` gets the page policy `connect-src 'self'`. The browser then blocks the request, and the library carries on. The Day 9 test page is a separate page and is not covered.
- **The wasm engine comes from the installed package** through Vite's `?url` imports, so it is not committed or copied by a script. The face model is not in the package, so it is committed as `public/face_landmarker.task` (3.76 MB, approved by the owner on 2026-12-22, md5 `b0e7274907a1644404fef66b28dd6d85`).
- **The camera is asked for before the model is loaded,** so a refusal downloads nothing.
- **If turning it on fails, the switch goes back to off** with the reason. If a drill's camera fails, the setting stays on and the next drill tries again.
- **A remembered switch loads the model on page load** and does not touch the camera.

## Review Focus

- Quitting while the camera is still opening must not leave the camera on.
- Switching off while it is getting ready must not switch it back on.
- React's StrictMode runs effects twice, which must not leave a second camera open.
- The built version loads the model, not only the dev server.

---

### Task 1: The switch and the camera

**Files:** Create `src/eyes.ts`, `src/useEyeCheck.ts`, `src/useEyeCheck.test.tsx`, `public/face_landmarker.task`. Modify `src/storage.ts`, `src/App.tsx`, `src/components/IdleScreen.tsx`, `src/main.tsx`, `index.html`, `package.json`, `README.md`.

**Interfaces:**
- `eyes.ts`: `openCamera(): Promise<MediaStream>`, `closeCamera(stream?)`, `loadModel(): Promise<FaceLandmarker>`, `problemWith(error): string`
- `useEyeCheck(saved: boolean, running: boolean)`: `{ on, toggle, problem, text }`
- `storage.ts`: `saveEyeCheck(on)`, `loadEyeCheck()`

- [ ] **Step 1: Write the failing tests:**
  - it starts off, and a drill then opens no camera and loads no model
  - turning it on closes the camera again, says ready and is remembered
  - a refused camera gives the reason, loads no model and leaves the switch off
  - switching off while it is getting ready stays off
  - a remembered switch loads the model without the camera
  - the camera opens for a drill, and closes on quit and on completion
  - a camera that opens after Quit is closed
  - a camera that stops mid-drill gives a note and the drill goes on
  - the GPU failing falls back to the CPU, and a failed load can be tried again
  - the page policy allows only the game's own address
- [ ] **Step 2:** `npx vitest run src/useEyeCheck.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement. Then `npm test`, `npm run build` and `npm run lint` pass.
- [ ] **Step 4:** In the browser, on the built version: the model loads, no request reaches Google, and nothing extra loads with the switch off.
- [ ] **Step 5:** Commit `feat: add the eye check switch and camera`.

## Left for the owner

- A check in Chrome with the real webcam: the light comes on at Start and goes off at Quit. The app's browser pane blocks cameras.
