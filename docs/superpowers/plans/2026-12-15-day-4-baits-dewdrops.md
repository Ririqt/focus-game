# Day 4: Baits and Dewdrops Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Baits and dewdrops appear during the drill. A bait click dims the plant, and looking away cannot win the bloom.

**Architecture:** `schedule(seed, durationMs)` is a pure timeline of cues in focused milliseconds. The reducer compares it with the stored timestamps on each tick, so nothing is counted and nothing random happens after `start`.

**Tech Stack:** React 19, TypeScript, Tailwind v4, Vitest, Testing Library. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-bait-block-design.md` (sections 3, 6, 7 and 9)

## Global Constraints

- Gaps between cues are random, 20-75 s. Each cue stays for 8 s.
- Early harvest appears once, at 83-87% of the drill. Stalled timer and dewdrops fill the other cues.
- A bait click costs 20 resilience, a recovery tap returns 5, resilience starts at 100.
- Clicks in the first 300 ms after a bait appears are ignored.
- Bloom needs growth 1, resilience above 0, no early harvest, and at least 60% of scheduled dewdrops.
- The stalled timer changes only what is drawn. `endsAt` is never touched.
- Under 250 handwritten lines in `src`.

## Rulings on gaps in the spec

- Work on `main`, as the owner approved for this repo.
- `GameSession` gets one new field, `caught: number[]`. Dewdrops are not baits.
- A dimmed plant is `phase === 'interrupted'`. No new bait appears until the recovery tap.
- Zero resilience is final: a recovery tap relights the plant but returns nothing.
- With no scheduled dewdrops the 60% rule passes (5 minutes or more always has some).

## Review Focus

- A tab that sleeps through cues: missed baits are not shown late, missed dewdrops still count.
- A bait that appears under a finger already tapping: ignored for 300 ms.
- A new bait must not take keyboard focus, or a held Enter would click it.
- 375 px wide: dewdrop, bait button and Quit fit, and Quit does not move when a bait appears.
- A drill that ends while a bait is showing or the plant is dim still completes.

---

### Task 1: Schedule

**Files:** Create `src/schedule.ts`, `src/schedule.test.ts`. Modify `src/components/Plant.tsx` (import `random` from the new file).

**Interfaces:** Produces `random(seed)`, `CUE_MS`, `interface Cue { at: number; kind: 'dewdrop' | 'earlyHarvest' | 'stalledTimer' }`, `schedule(seed: number, durationMs: number): Cue[]`.

- [ ] **Step 1: Write the failing tests:** over 200 seeds and 5, 7, 10 minutes: every gap (the first from 0) is 20-75 s, every cue ends before the drill does, there is one early harvest at 83-87%, and dewdrops are at least stalled timers minus 1. The same seed gives the same list.
- [ ] **Step 2:** `npx vitest run src/schedule.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Walk back from the harvest time, then forward from it.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: schedule baits and dewdrops`.

### Task 2: Reducer rules

**Files:** Modify `src/session.ts`, `src/session.test.ts`

**Interfaces:**
- Consumes: `schedule`, `CUE_MS`.
- Produces: actions `{ type: 'bait' | 'catch'; now }` and `{ type: 'recover' }`; `isRunning(phase)`, `pendingBait(session)`, `activeDewdrop(session, now?)`, `missedBloom(session): string | null`.

- [ ] **Step 1: Write the failing tests:** a bait shows on its cue and expires as resisted; a late tick shows nothing; a click under 300 ms is ignored; a click gives `interrupted`, resilience 80 and `reactionMs`; recover gives 85; zero stays zero; no bait while interrupted; a dewdrop is caught once; `missedBloom` for early harvest, zero resilience and under 60%; completion and quit from the new phases.
- [ ] **Step 2:** `npx vitest run src/session.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: dim the plant on a bait click`.

### Task 3: Screen

**Files:** Modify `src/components/DrillScreen.tsx`, `src/components/Plant.tsx`, `src/App.tsx`, `src/App.test.tsx`

**Interfaces:**
- Produces: `Plant({ growth, seed, dim, noBloom })`; `DrillScreen({ session, dispatch, onQuit })`.

- [ ] **Step 1: Write the failing tests:** an untouched drill ends as `Plant: bud` with the reason; a drill with every dewdrop caught blooms; the stalled timer freezes the clock, "Fix" dims the plant, "Relight the plant" restores it, and the clock shows the real time.
- [ ] **Step 2:** `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. The bait button sits in a fixed-height slot under the message.
- [ ] **Step 4:** `npm test && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit `feat: show baits and dewdrops in the drill`, check in the browser at 375 px, push.
