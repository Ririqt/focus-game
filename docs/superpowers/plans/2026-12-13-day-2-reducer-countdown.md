# Day 2: Session Reducer and Countdown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Start runs a 5 second warm-up and then a countdown that ends in "Drill complete", with a way to quit.

**Architecture:** A pure reducer (`src/session.ts`) holds a `GameSession` and receives `now` in every action. The screen derives all times from stored timestamps; a 250 ms interval only asks the reducer to look at the clock again.

**Tech Stack:** React 19, TypeScript, Tailwind v4, Vitest, Testing Library. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-bait-block-design.md` (sections 6 and 7)

## Global Constraints

- `Phase`, `BaitKind`, `PlantStage`, `BaitEvent` and `GameSession` are copied from spec section 6; no added fields.
- Day 2 transitions only: `idle -> warming (5 s) -> focused -> completed`, and quit back to `idle`.
- Time comes from `endsAt`, never from counting interval ticks.
- A new session has `resilience: 100`, `growth: 0`, `baits: []`, `schemaVersion: 1`.
- No storage (day 5). Under 250 handwritten lines.
- `APP_NAME` is imported, never written out in tests.

## Review Focus

- A tab that sleeps through warm-up and drill: one late tick must go straight to `completed`.
- Start pressed twice: the second press is ignored.
- A clock moved backwards: the countdown never shows more than the chosen length.
- Keyboard focus after Start and after Quit: never left on the page body.
- A screen reader: phase changes are announced, the ticking digits are not.

## Decision: where the warm-up lives

`GameSession` has no warm-up field, so `start` sets `startedAt = now` and `endsAt = now + WARMUP_MS + durationMs`. The phase is `warming` while `now < startedAt + WARMUP_MS`.

---

### Task 1: Session reducer

**Files:**
- Create: `src/session.ts`, `src/session.test.ts`
- Modify: `src/config.ts` (add `WARMUP_MS = 5000`)

**Interfaces:**
- Produces:
  - `type SessionAction = { type: 'start'; now: number; durationMs: number; id: string; seed: number } | { type: 'tick'; now: number } | { type: 'quit' }`
  - `IDLE_SESSION: GameSession`
  - `sessionReducer(session: GameSession, action: SessionAction): GameSession`
  - `remainingMs(session): number`, `warmupRemainingMs(session): number` (both read `lastSeenAt`)
  - `formatClock(ms): string` (`m:ss`, seconds rounded up)

- [ ] **Step 1: Write the failing tests** (`// @vitest-environment node`), with `start` at `now = 1000`, `durationMs = 300_000`:
  - start gives `warming`, `startedAt 1000`, `endsAt 306_000`, `resilience 100`
  - tick at 5999 stays `warming`; tick at 6000 gives `focused`
  - tick at 305_999 stays `focused`; tick at 306_000 gives `completed`
  - one tick at 999_999 from `warming` gives `completed`
  - `quit` from warming, focused and completed gives `IDLE_SESSION`
  - `start` while warming and `tick` while idle return the same object
  - a tick at `now = 0` leaves `remainingMs` at 300_000 and `warmupRemainingMs` at 5000
  - `formatClock(300_000) === '5:00'`, `formatClock(1) === '0:01'`, `formatClock(0) === '0:00'`, `formatClock(61_000) === '1:01'`
- [ ] **Step 2:** `npx vitest run src/session.test.ts`. Expected: FAIL, `./session` not found.
- [ ] **Step 3:** Implement `src/session.ts`.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add timestamp-based session reducer`.

### Task 2: Drill screen and countdown

**Files:**
- Create: `src/components/DrillScreen.tsx`
- Modify: `src/App.tsx`, `src/App.test.tsx`, `src/components/IdleScreen.tsx`

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces:
  - `DrillScreen({ session, onQuit }: { session: GameSession; onQuit: () => void })`
  - `IdleScreen({ onStart, focusStart }: { onStart: (minutes: DrillMinutes) => void; focusStart?: boolean })`

Behaviour:
- `role="timer"` shows the warm-up seconds (5..1) and then `formatClock(remainingMs)`. It gets focus on mount (`tabIndex={-1}`).
- `role="status"` says `Get ready. N minute drill.`, then `Stay with it.`, then `Drill complete.`
- The button says `Quit`, or `Back to start` once completed. Returning to idle focuses Start.
- The interval (250 ms) and a `visibilitychange` listener run only while `warming` or `focused`.
- Also from the Day 1 review: `relative` on the radio `<label>` so the `sr-only` input stays anchored to it.

- [ ] **Step 1: Write the failing tests** in `src/App.test.tsx`: change the three status assertions to `Get ready. N minute drill.`, use `APP_NAME` in the heading assertion, and add one fake-timer flow:
  - after Start: timer has focus and reads `5`
  - after 5 s: status `Stay with it.`, timer `5:00`; after 1 s more: `4:59`
  - after the rest: status `Drill complete.`
  - click `Back to start`: the Start button has focus
- [ ] **Step 2:** `npm test`. Expected: the new assertions FAIL.
- [ ] **Step 3:** Implement the two components and `App.tsx`.
- [ ] **Step 4:** `npm test && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit `feat: add warm-up and drill countdown`, check in the browser at 375 px, push.
