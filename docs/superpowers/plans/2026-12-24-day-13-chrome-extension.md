# Day 13: Chrome Extension Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `npm run build` makes a folder that Chrome loads as an extension. The toolbar icon opens the drill, and the drill saves in `chrome.storage.local`.

**Architecture:** Vite copies `public/manifest.json` next to the built page and builds `src/background.ts` into `background.js`. `src/storage.ts` picks its store on every call: `chrome.storage.local` inside the extension, `localStorage` in the dev server and in tests.

**Tech Stack:** Manifest V3, React, TypeScript, Vitest. New dev dependency: `@types/chrome` (types only).

**Spec:** `docs/superpowers/specs/2026-12-12-bait-block-design.md`, section 6 and the row "8" of section 7. The owner's order of 2026-12-18 makes it Day 13.

## Global Constraints

- The only permission is `storage`. The work lock will ask for more when it needs it.
- The drill page still talks only to itself, so the face library cannot report to Google.
- The dev server keeps working as before.
- About 250 added lines in `src` (`git diff --numstat c894448 -- src`).

## Rulings on what the spec left open

- **The icon opens a tab, not a popup.** A popup closes as soon as it loses focus, which would end a drill.
- **A second click on the icon goes to the open drill** instead of opening another. Two tabs overwrite each other's saved drill.
- **The page policy adds `'wasm-unsafe-eval'`.** Eye check runs WebAssembly, which extension pages block by default. Ordinary `eval` stays blocked.
- **The worker is built from `src/background.ts`,** so it is typed and tested like the rest and can share `src/storage.ts` later.
- **Values stay JSON text,** so both stores hold the same thing and the checks on loading do not change.
- **No icon image yet.** Chrome shows a letter. The name and the picture wait for the owner's final name.

## Review Focus

- Order: Chrome's store is truly asynchronous, so a late save must not bring back a drill the player quit.
- A store that refuses (full, or the extension was reloaded) never stops the drill.

---

### Task 1: The storage adapter

**Files:** Modify `src/storage.ts`, `src/storage.test.ts`, `tsconfig.app.json`, `package.json`.

- [x] **Step 1: Write the failing tests,** with a fake `chrome.storage.local` that answers late: the drill, streak, level and settings come back from it and `localStorage` stays empty; a save followed at once by quitting leaves no drill; a store that refuses gives the defaults and never throws.
- [x] **Step 2:** `npx vitest run src/storage.test.ts`. Expected: FAIL.
- [x] **Step 3:** Implement. Then the tests pass, the old ones included.

### Task 2: The manifest and the worker

**Files:** Create `public/manifest.json`, `src/background.ts`, `src/extension.test.ts`. Modify `vite.config.ts`, `README.md`.

- [x] **Step 1: Write the failing tests:** the manifest asks for `storage` only and allows WebAssembly but not `eval`; a click opens the drill; a click with the drill open goes to its tab and window; a double click opens one tab.
- [x] **Step 2:** `npx vitest run src/extension.test.ts`. Expected: FAIL.
- [x] **Step 3:** Implement. Then `npm test`, `npm run build` and `npm run lint` pass.
- [x] **Step 4:** Load `dist` in the installed Chrome with a throwaway profile and a fake camera: the icon opens the page once, a drill survives a reload from `chrome.storage.local`, a finished drill counts for the streak, eye check loads and runs, and nothing leaves the extension.
- [x] **Step 5:** Commit `feat: run the drill as a Chrome extension`.

## Left for the owner

- Load `dist` in Chrome (steps in the README) and allow the camera once more: the extension is a new place to Chrome, so the streak, dewdrop level and settings from the dev server do not carry over.
- The webcam check still owed from Day 12, now in the extension: a minute of normal reading never dims the plant or says the camera stopped; a 6 s look at a phone dims it once; after looking back and Relight the clock carries on without a jump.

## Verified here, and not

- Checked in Chrome 159, headless, with `dist` loaded in a throwaway profile: the icon opens one tab, also on a double click with 0, 20, 80 or 200 ms between the clicks; a running drill survives a reload from `chrome.storage.local`, with `localStorage` empty; a finished drill counts for the streak; a request to an outside address is blocked.
- Eye check there, with a fake camera that shows no face: the model loads in under a second, the dot reports looking away, and the warm-up waits.
- The finished drill was a saved one aged to its last seconds, not 5 minutes in real time.
- Not checked: a real webcam, a visible Chrome window, the camera prompt, and a drill left open while the extension is reloaded.
