# Day 7: Streak and Round Summary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A finished drill shows a round summary, asks for the next real action and counts towards a daily streak.

**Architecture:** `src/streak.ts` holds the streak rules as pure functions of a timestamp. `storage.ts` reads, updates and writes the stored streak behind the async adapter. `App` counts a drill when it completes, and a `RoundSummary` component draws the result.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-bait-block-design.md` (sections 5, 6 "Core types" and 7)

## Global Constraints

- "When a drill ends it shows the round summary and asks "What's your next real action?""
- "Any completed round ... counts for the day's streak, finished task or not."
- "Days are local calendar days."
- `DailyStreak { current; best; lastCompletedDay: string | null /* local YYYY-MM-DD */; totalSessions }`
- All storage goes through the async adapter in `src/storage.ts`.
- Under 250 added lines in `src`, tests included (`git diff --numstat 0f62908 -- src`).

## Rulings on gaps in the spec

- Commits go to `main`, as on Days 1 to 6; the owner approved pushes there.
- A drill counts when its phase becomes `completed`, bloom or not. Quit and abandoned drills do not.
- It counts for the day the drill ended (`endsAt`), even if the page is looked at later.
- The next-action question is only asked. There is no text box and nothing is stored; task entry arrives with the work lock on Day 9.
- The summary says how many baits were clicked out of those shown. It does not say "resisted", because a bait closed by leaving is stored that way.
- The summary is not restored after a reload: only running drills are saved.
- The start screen shows the streak once one drill has been finished. A lapsed streak shows 0.
- A last drill dated after today (clock moved back, travel west) keeps the streak as it is.

## Review Focus

- A stored streak that has lapsed must not be shown as still running.
- Days are local: 23:59 and 00:01 are two days, whatever UTC says.
- Unusable or blocked storage: an empty streak, and the drill still finishes.
- A second open tab must build on the stored count, not overwrite it with an old one.
- StrictMode: one drill counts once.

---

### Task 1: Streak rules and storage

**Files:** Create `src/streak.ts`, `src/streak.test.ts`. Modify `src/storage.ts`, `src/storage.test.ts`

**Interfaces:** Produces `DailyStreak`, `NO_STREAK`, `recordDrill(streak, at: number): DailyStreak`, `shownStreak(streak, now: number): number`, `loadStreak(): Promise<DailyStreak>`, `countDrill(at: number): Promise<DailyStreak>`.

- [ ] **Step 1: Write the failing tests:** first drill; second on the same day; 23:59 then 00:01; a skipped day keeps `best`; a new year; a last day after today; a lapsed streak shows 0; `countDrill` builds on what is stored; unusable text loads as `NO_STREAK`.
- [ ] **Step 2:** `npx vitest run src/streak.test.ts src/storage.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: count a daily streak`.

### Task 2: Round summary and streak on screen

**Files:** Create `src/components/RoundSummary.tsx`, `src/components/RoundSummary.test.tsx`. Modify `src/session.ts`, `src/components/DrillScreen.tsx`, `src/components/IdleScreen.tsx`, `src/App.tsx`, `src/main.tsx`, `src/App.test.tsx`, `README.md`

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces: `dewdropCount(session): number`, `RoundSummary({ session, streak })`, `App({ saved, muted, streak })`.

- [ ] **Step 1: Write the failing tests:** the summary lists baits clicked of shown, dewdrops caught of scheduled, resilience and streak, and asks the question; a completed drill is counted once under StrictMode; quit and abandoned drills are not counted; the start screen shows a saved streak, and 0 for a lapsed one.
- [ ] **Step 2:** `npx vitest run src/App.test.tsx src/components/RoundSummary.test.tsx`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. The summary has a heading, not a second `role="status"`.
- [ ] **Step 4:** `npm test && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 5:** Update the README, commit `feat: show a round summary and the streak`, check in the browser, push.
