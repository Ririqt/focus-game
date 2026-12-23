# Day 11: Eye Check Watching Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** With eye check on, the camera runs for as long as the drill does, and a dot shows whether the player is looking or away. Looking away costs nothing yet.

**Architecture:** `src/gaze.ts` turns one face reading into looking or not. `src/watchEyes.ts` opens the camera, checks about 10 times a second, and closes everything when stopped. `useEyeCheck` runs it during a drill and keeps the moment the player looked away. `EyeDot` draws the dot and any problem.

**Tech Stack:** React, TypeScript, Vitest, `@mediapipe/tasks-vision` 1.5.0.

**Spec:** `docs/superpowers/specs/2026-12-21-eye-check-design.md`. This is day two of its three. Built on Dec 22, the same day as Day 10, so the schedule is caught up.

## Global Constraints

- The video is never saved, sent or shown.
- The camera is open only during a drill, and for a moment when the switch is turned on.
- A camera or model that fails is never "looking away". The drill goes on with a note.
- The session reducer is not touched. Day 12 does that.
- About 250 added lines in `src`, tests included (`git diff --numstat 8352ad0 -- src`). It ended at 272: the review added two fixes and their tests to a day already at 249.

## Rulings on what the spec left open

- **A plain dot comes today,** an outline while looking and filled while away. The owner could not see a camera light on Day 10, so this is what shows that the camera is on. Day 12 makes it fill as a look-away nears 5 s.
- **A hidden tab clears the look-away** and starts fresh on return, as the spec says.
- **A camera that stops, or a check that throws,** closes the camera and shows a note. The setting stays on and the next drill tries again.
- **A face model that throws is thrown away,** and the next drill loads a new one. A model that failed on page load is tried again at Start and after the drill.
- **Checks are timed by the page's own clock,** because the model is kept between drills and refuses a time that goes backwards.
- **The Day 9 test page is left as it is,** with its own copy of the logic.

## Review Focus

- Quitting at any moment while the camera is opening must leave it closed.
- A second drill in the same page must still be read.
- No existing screen or test may change while eye check is off.

---

### Task 1: Looking or away

**Files:** Create `src/gaze.ts`, `src/gaze.test.ts`. Modify `src/config.ts`.

**Interfaces:** Produces `isLooking(result): boolean`, taking the `facialTransformationMatrixes` and `faceBlendshapes` of a `FaceLandmarkerResult`, and `AWAY` in `config.ts`.

- [x] **Step 1: Write the failing tests:** a straight face looks; a head turned or tilted either way, eyes aside or down, and no face do not; each threshold itself still counts as looking.
- [x] **Step 2:** `npx vitest run src/gaze.test.ts`. Expected: FAIL.
- [x] **Step 3:** Implement. Then the tests pass.

### Task 2: The camera during a drill

**Files:** Create `src/watchEyes.ts`, `src/components/EyeDot.tsx`. Modify `src/useEyeCheck.ts`, `src/useEyeCheck.test.tsx`, `src/eyes.ts`, `src/App.tsx`, `src/components/IdleScreen.tsx`, `README.md`.

**Interfaces:**
- `watchEyes(onLook: (looking: boolean) => void, onFail: (error: unknown) => void): () => void`
- `useEyeCheck(saved, running)`: `{ on, toggle, text, problem, awaySince }`. `awaySince` is `undefined` while nothing is watching, `null` while looking, and otherwise when the look-away began (`Date.now()`). Day 12 uses it.

- [x] **Step 1: Write the failing tests:**
  - a drill opens one camera, and closes it on Quit and at the end
  - a restored drill opens it too
  - the dot shows looking and away, and a hidden tab clears an away
  - quitting while the camera or the video is still starting closes it
  - a stopped camera or a failing check gives a note, closes the camera, and the drill goes on; the next drill tries again
- [x] **Step 2:** `npx vitest run src/useEyeCheck.test.tsx`. Expected: FAIL.
- [x] **Step 3:** Implement. Then `npm test`, `npm run build` and `npm run lint` pass.
- [x] **Step 4:** In the browser, on the built version with a fake camera: two drills in a row are read, and the camera closes after each.
- [x] **Step 5:** Commit `feat: watch for looking away during a drill`.

## For Day 12

- Looking away for more than 5 s counts like leaving, once for each look-away. Its 60 s timer keeps running.
- A camera that freezes without stopping sends no new frames, and `awaySince` then keeps its last value. That must count as a camera failure, not as looking away.
- The dot fills as a look-away nears 5 s, in steps when reduced motion is on.
- Looking away in the warm-up is free and the warm-up waits.

## Left for the owner

- In Chrome with the real webcam: during a drill the dot is an outline while looking at the screen, and fills on a head turn, a look at a phone and leaving the seat. Chrome's own camera sign on the tab goes away after Quit.
- The app's own browser pane blocks cameras, so the check only works in Chrome.

## Verified here, and not

- Checked on the built version with a fake camera that shows no face: two drills in a row read "looking away", the camera closes after each, and a stopped camera shows the note while the drill goes on. The layout fits at 375 x 667.
- Not checked: a real face, so "looking" has only been read in the tests, and a real webcam.
