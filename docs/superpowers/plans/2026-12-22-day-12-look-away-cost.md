# Day 12: Looking Away Costs Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** With eye check on, looking away for more than 5 s costs the same as leaving the tab, and the dot fills as those 5 s run out.

**Architecture:** Each `tick` tells the session reducer when the current look-away began. The reducer charges it once and holds the drill's end back until the player looks again. `watchEyes` treats a frozen picture as a camera failure. The dot fills with a CSS animation.

**Tech Stack:** React, TypeScript, Vitest, Tailwind CSS.

**Spec:** `docs/superpowers/specs/2026-12-21-eye-check-design.md`. This is the last of its three days. Built on Dec 22, a day ahead of the schedule.

**Webcam check:** on 2026-12-22 the owner ran the Day 11 build in Chrome with the real webcam and said it worked.

## Global Constraints

- A camera or model that fails is never "looking away".
- Leaving the tab, reloading and sleeping keep their rules, and no stretch of time is charged twice.
- Nothing changes while eye check is off.
- About 250 added lines in `src`, tests included (`git diff --numstat 12e3608 -- src`).

## Rulings on what the spec left open

- **The tick carries `awaySince`.** The spec suggested holding `lastSeenAt` back, but the clock and the dewdrops are drawn from it, so every glance would freeze the screen and then make it jump.
- **Past 5 s the clock stands still** until the player looks back, even after Relight. A look-away is charged once however long it lasts.
- **The warm-up waits from the first moment of a look-away,** not after 5 s. If the camera cannot see a face, the drill does not begin, and after 60 s it is abandoned.
- **A look-away that began before the plant dimmed for another reason** costs nothing more.
- **A gap of more than 5 s between ticks** (a sleeping PC, a hidden tab) is charged as leaving only.
- **No new picture for half a second** counts as looking, and after 2 s as a stopped camera. It is counted in checks, so a slow or sleeping page cannot set it off.

## Review Focus

- One look-away, one charge: with Relight pressed while away, a bait showing, or the plant already dim.
- The last 5 s of a drill: it finishes, as it does for leaving.
- The clock carries on without a jump.

---

### Task 1: The rule in the session

**Files:** Modify `src/session.ts`, `src/session.test.ts`.

**Interfaces:** `{ type: 'tick'; now: number; awaySince?: number | null }`

- [x] **Step 1: Write the failing tests:** free up to 5 s; one charge past it, with the clock held; a second look-away charges again; Relight while away; already dim; 60 s abandons; the warm-up waits; a drill ending within the 5 s; a sleep charged once; a bait showing closes as resisted.
- [x] **Step 2:** `npx vitest run src/session.test.ts`. Expected: FAIL.
- [x] **Step 3:** Implement. Then the tests pass.

### Task 2: The app, the camera and the dot

**Files:** Modify `src/App.tsx`, `src/useEyeCheck.ts`, `src/watchEyes.ts`, `src/components/EyeDot.tsx`, `src/index.css`, `src/components/IdleScreen.tsx`, `src/useEyeCheck.test.tsx`, `README.md`.

- [x] **Step 1: Write the failing tests:** no face for over 5 s dims the plant and holds the clock until the player looks back; 60 s abandons and closes the camera; a frozen picture shows the note and charges nothing.
- [x] **Step 2:** `npx vitest run src/useEyeCheck.test.tsx`. Expected: FAIL.
- [x] **Step 3:** Implement. Then `npm test`, `npm run build` and `npm run lint` pass.
- [x] **Step 4:** In the browser, on the built version with a fake camera: the dim at 5 s, the held clock, Relight, the abandon at 60 s, and a frozen picture.
- [x] **Step 5:** Commit `feat: make looking away cost the same as leaving`.

## Left for the owner

- In Chrome with the real webcam: a 6 s look at a phone dims the plant once, the clock carries on after looking back, and a minute of normal reading never dims it.
- Known limit: a single misread "looking" starts the 5 s again. If the phone test does not dim the plant, start there.

## Verified here, and not

- Checked on the built version with a fake camera that shows no face: the dot fills over 5 s, the plant dims once at 5.0 s, the clock stands still, Relight while away costs nothing more, and at 60 s the drill is abandoned and the camera closes. A frozen picture shows the note and costs nothing.
- Found there: Chrome keeps a video's `currentTime` running when the picture freezes, so new pictures are told apart by `getVideoPlaybackQuality().totalVideoFrames`.
- Not checked: a real webcam with this build. The frame count is new since the owner's check of Day 11, and if a webcam reported it differently, every drill would say the camera stopped after about 2 s.
