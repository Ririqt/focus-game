# Day 5: Leaving, Recovery and Reload Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A drill survives a reload, leaving it for more than 5 seconds costs resilience, and staying away too long abandons it.

**Architecture:** The reducer reads the gap since `lastSeenAt` on each `tick`, so a hidden tab, a reload and a sleeping laptop are one case. The app stops ticking while the page is hidden. A small async adapter saves the running drill on every change, and `main.tsx` loads it before the first render.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-bait-block-design.md` (sections 3, 6, 7 and 9)

## Global Constraints

- Grace period: 5 s. Leaving a drill costs 20 resilience. The recovery tap returns 5.
- State is saved on every change, with `lastSeenAt` and `schemaVersion: 1`.
- A short gap resumes the round. A long gap marks it abandoned, even if `endsAt` has passed.
- Storage goes through one async adapter over `localStorage`.
- Time comes from stored timestamps.
- Under 250 handwritten lines in `src`.

## Rulings on gaps in the spec

- A long gap is 60 s or more (`LONG_GAP_MS`, the owner's to change).
- "Pauses the round": on return, `startedAt` and `endsAt` move forward by the time away beyond the grace. `pausedRemainingMs` stays unused.
- Leaving during the warm-up costs nothing; the warm-up waits.
- A drill that ran out within the grace completes at no cost.
- A bait still pending when a leave is counted closes as resisted, so nothing has to be moved.
- Abandoned means the idle screen with a note. `ABANDONED_SESSION` is an idle session, so `Phase` does not change.
- Only running drills are stored. A finished or quit drill is removed.
- Saving on every change covers the spec's "every 5 seconds".

## Review Focus

- A laptop that sleeps with the page still visible: the gap is judged the same way.
- Corrupt, old or blocked storage: the app opens on the idle screen.
- One absence seen by two ticks (StrictMode, interval plus `visibilitychange`): charged once.
- A clock moved backwards: no charge, no abandon.
- A page restored while still hidden: not ticked until it is shown.

---

### Task 1: Absence rules

**Files:** Modify `src/session.ts`, `src/config.ts`, `src/session.test.ts`

**Interfaces:** Produces `GRACE_MS`, `LONG_GAP_MS`, `ABANDONED_SESSION: GameSession`. `tick` now applies the absence rules.

- [ ] **Step 1: Write the failing tests:** a 5 s gap costs nothing; a 30 s gap dims, costs 20 and moves `endsAt` by 25 s; a second tick charges nothing more; a warm-up absence moves the start at no cost; a drill that ran out within the grace completes; 60 s gives `ABANDONED_SESSION` even past `endsAt`; a pending bait closes as resisted. The `tick` helper sets `lastSeenAt: now` so older tests keep their meaning.
- [ ] **Step 2:** `npx vitest run src/session.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: charge for leaving a drill`.

### Task 2: Save, restore and the hidden page

**Files:** Create `src/storage.ts`, `src/storage.test.ts`. Modify `src/App.tsx`, `src/main.tsx`, `src/components/IdleScreen.tsx`, `src/App.test.tsx`, `src/test/setup.ts`

**Interfaces:**
- Produces: `loadSession(): Promise<GameSession | null>`, `saveSession(session): Promise<void>`, `App({ saved })`, `IdleScreen({ onStart, focusStart, note })`.

- [ ] **Step 1: Write the failing tests:** a round trip keeps `caught`; bad JSON, another schema version and a finished drill load as `null`; a hidden page is charged on return; a restored drill carries on; an old one shows the abandoned note.
- [ ] **Step 2:** `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit `feat: save the drill and restore it after a reload`, check reload and leaving in the browser, push.
