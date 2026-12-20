# Day 8: Climbing Dewdrop Waits Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dewdrops come quickly at first and wait longer as the player keeps catching them. A miss steps the wait back, and the level carries over to the next drill.

**Architecture:** `src/schedule.ts` gives the baits on their own, and a pure walk, `dewdrops(seed, durationMs, climb, caught)`, places each dewdrop after the last one leaves. A `Climb` is a stack of wait ranges. The session keeps the climb it started with, so a reload replays the same drill. `storage.ts` keeps the level between drills, and `App` saves it when a drill completes.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-18-dewdrop-climb-design.md`, which changes section 3 of `2026-12-12-bait-block-design.md` for dewdrops only.

Planned for Dec 19 and built on Dec 20. The webcam test planned for Dec 20 has not started.

## Global Constraints

- The first range is 1-20 s. Each next range starts at the last wait and is 10 s wider than the one before. Only waits above the previous range's top can come up.
- A wait counts from when the previous dewdrop leaves the screen (8 s).
- A catch moves the next dewdrop a step up and a miss a step back. Step 1 is the floor.
- The level carries over and is saved only by a completed drill.
- Baits are unchanged. A dewdrop never shares the screen with a bait.
- The seed plus the caught dewdrops replay the drill after a reload.
- Under 250 added lines in `src`, tests included (`git diff --numstat 9cfd6a0 -- src`).

## Rulings on gaps in the spec

- **Baits stay where they were.** `schedule()` draws its random numbers exactly as before, then drops the slots that used to hold dewdrops. The same seed gives the same bait times. Placing baits 20-75 s from each other instead would roughly double them.
- **The level is a stack of ranges, `[low, high]` in whole seconds**, starting at `[[1, 20]]`. A catch at wait `w` on step `k` pushes `[high + 1, w + 10k + 20]`, and a miss pops. The ranges depend on earlier random waits, so a step number alone could not rebuild the step below.
- **Overlap goes both ways.** A dewdrop that would show within 8 s of a bait, before or after it, moves to the moment that bait leaves. Baits are at least 20 s apart, so one move is always enough. The early harvest counts as a bait here.
- **No dewdrop runs past the end of the drill.** One that would still show at the end is not placed, so every placed dewdrop counts as shown at completion.
- **A drill with no dewdrops at all can still bloom.** With no top level, a high climb can leave none in a 5-minute drill, and there is nothing to miss.
- A drill saved before today has no climb, so it is not restored after a reload.
- The dewdrops use their own random stream, so placing them never moves a bait.

## Review Focus

- A reload mid-drill must show the same dewdrops at the same times.
- The design's example: 16 in 1-20, then only 21-46, then only 47-70.
- No dewdrop overlaps a bait, and none ends after the drill.
- A quit or abandoned drill leaves the saved level alone.
- Bad stored levels fall back to step 1.

---

### Task 1: The climb and the dewdrop walk

**Files:** Modify `src/schedule.ts`, `src/schedule.test.ts`

**Interfaces:** Produces `Climb`, `FIRST_CLIMB`, `climbStep(climb, wait, caught): Climb`, and `dewdrops(seed, durationMs, climb, caught): { ats: number[]; climb: Climb }`. `schedule()` returns baits only.

- [ ] **Step 1: Write the failing tests:**
  - the design's example through `climbStep`
  - a miss on step 1 stays on step 1
  - for 200 seeds and each length, with all dewdrops caught and with none caught:
    - every dewdrop fits in the drill
    - none is within 8 s of a bait
    - each comes at least 1 s after the last one leaves
  - all missed: every wait is in 1-20 s unless a bait moved it
  - all caught: each wait is longer than the last
  - the same inputs give the same drill
  - a higher starting climb gives a later first dewdrop
- [ ] **Step 2:** `npx vitest run src/schedule.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Then the tests pass.
- [ ] **Step 4:** Commit `feat: climb the dewdrop waits`.

### Task 2: The session, storage and screen

**Files:** Modify `src/session.ts`, `src/session.test.ts`, `src/storage.ts`, `src/storage.test.ts`, `src/App.tsx`, `src/App.test.tsx`, `src/main.tsx`

**Interfaces:** `GameSession.climb`, `start` takes `climb`, `climbAfter(session): Climb`, `loadClimb(): Promise<Climb>`, `saveClimb(climb)`.

- [ ] **Step 1: Write the failing tests:**
  - a dewdrop is caught once and only while it shows
  - the bloom needs 60% of the dewdrops shown
  - the climb after a drill follows the catches
  - a stored climb comes back, and bad ones load as `FIRST_CLIMB`
  - an old saved drill without a climb is not restored
  - the app saves the level when a drill completes, and not when it is quit
- [ ] **Step 2:** `npx vitest run`. Expected: FAIL.
- [ ] **Step 3:** Implement. Then `npm test`, `npm run build` and `npm run lint` pass.
- [ ] **Step 4:** In the browser, the first dewdrop appears 1-20 s after the warm-up.
- [ ] **Step 5:** Commit `feat: carry the dewdrop level between drills`.
