# Day 3: Plant in the Dome Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A plant under a glass dome grows during the drill and blooms when the drill completes.

**Architecture:** The reducer sets `growth` on every tick from stored timestamps. `plantStage(growth)` names the stage, and `Plant.tsx` draws an SVG from `growth` and `seed`.

**Tech Stack:** React 19, TypeScript, Tailwind v4, inline SVG, Vitest, Testing Library. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-bait-block-design.md` (sections 3, 6 and 7)

## Global Constraints

- `PlantStage` is copied from spec section 6; `GameSession` gets no new fields.
- `growth` is 0..1, comes from `endsAt` (never from counting ticks) and never goes down.
- Stages: seed below 0.1, sprout below 0.35, sapling below 0.65, bud below 1, bloom at 1. Bud covers the 85% mark, where the day 4 "early harvest" bait appears.
- Today every completed drill blooms. Resilience and the 60% dewdrop rule gate the bloom from day 4 on.
- Animation is `motion-safe` only.
- Under 250 handwritten lines.

## Review Focus

- A tab that sleeps through the drill: one late tick must give `growth: 1`.
- A clock moved backwards: the plant does not shrink.
- A screen reader: stage changes are not announced on their own; the drawing has a label.
- 375 px wide: dome, timer and button fit with no sideways scroll.

---

### Task 1: Growth and stages

**Files:** Modify `src/session.ts`, `src/session.test.ts`

**Interfaces:** Produces `type PlantStage` and `plantStage(growth: number): PlantStage`.

- [ ] **Step 1: Write the failing tests** (start at `now = 1000`, `durationMs = 300_000`, so focus begins at 6000):
  - tick at 5999 has `growth 0`; tick at 156_000 has `growth 0.5`
  - one tick at 999_999 has `growth 1`
  - a tick at 156_000 then one at 6000 keeps `growth 0.5`
  - `plantStage` at 0, 0.099, 0.1, 0.349, 0.35, 0.649, 0.65, 0.85, 0.999, 1
- [ ] **Step 2:** `npx vitest run src/session.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: grow the plant from drill time`.

### Task 2: Draw the plant

**Files:** Create `src/components/Plant.tsx`, `src/components/Plant.test.tsx`. Modify `src/components/DrillScreen.tsx`, `src/App.test.tsx`.

**Interfaces:**
- Consumes: `plantStage`.
- Produces: `Plant({ growth, seed }: { growth: number; seed: number })`, an `svg` with `role="img"` and `aria-label="Plant: <stage>"`.

- [ ] **Step 1: Write the failing tests:**
  - the same seed and growth give the same markup; another seed gives different markup
  - in the App flow the plant reads `seed` after the warm-up, `sapling` halfway and `bloom` on completion
- [ ] **Step 2:** `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `Plant.tsx` and show it above the countdown.
- [ ] **Step 4:** `npm test && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit `feat: draw the plant under a glass dome`, check in the browser at 375 px, push.
