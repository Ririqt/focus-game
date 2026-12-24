# Day 19: The Remaining Baits Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The spec's three stretch baits join the drill: the vanishing seed, the half sentence and the tiny typo. Two of them also change the tab's title and icon.

**Architecture:** `schedule()` draws each bait's kind from its own random numbers, so no time in a seeded drill moves. `DrillScreen` has one text per kind. `src/useTabBait.ts` changes the title and icon while a bait shows and puts them back after.

**Spec:** `docs/superpowers/specs/2026-12-12-bait-block-design.md`, section 3.

## Global Constraints

- Every drill keeps at least one stalled timer and exactly one early harvest.
- Every bait click costs the same 20 and dims the plant. The title and icon cost nothing.
- Quit never moves when a bait appears.
- No bait imitates the system or a real brand.

### Task 1

**Files:** Create `src/useTabBait.ts`, `src/components/DrillScreen.test.tsx`, `public/favicon-dot.svg`. Modify `src/schedule.ts`, `src/schedule.test.ts`, `src/components/DrillScreen.tsx`.

- [x] **Step 1: Write the failing tests:** all kinds turn up over many seeds, with the times as before; what each bait shows; the seed's countdown keeps one button; the title and icon change and come back, also after quitting.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then the whole suite, lint and build pass.
- [x] **Step 4:** Look at each bait at 375 px.
- [x] **Step 5:** Commit `feat: add the vanishing seed, half sentence and typo baits`.
