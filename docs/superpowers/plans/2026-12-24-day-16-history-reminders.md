# Day 16: History and Reminders Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A history page shows each slip, the worst site and the worst time of day, and can be cleared. During a work lock, "Still on *task*?" arrives at random 3 to 8 minute gaps, and "Time is up" at the end.

**Architecture:** `src/history.ts` works out the worst site and hour. The worker's `wake` also sends notifications: `src/notices.ts` decides which one is due and when the next is.

**Spec:** `docs/superpowers/specs/2026-12-24-work-lock-design.md`.

## Global Constraints

- New permission: `notifications` only.
- After a sleep there is one notification, not a pile of them.
- "Still on task?" can be turned off, and the choice is remembered.
- The icons are placeholders until the owner picks the final name.

### Task 1: Notifications

**Files:** Create `src/notices.ts`, `public/icon-16.png`, `public/icon-32.png`, `public/icon-48.png`, `public/icon-128.png`. Modify `public/favicon.svg`, `src/work.ts`, `src/background.ts`, `src/storage.ts`, `src/components/WorkForm.tsx`, `public/manifest.json`, tests.

- [x] **Step 1: Write the failing tests:** gaps stay within 3 to 8 minutes and end with the work lock; a due check-in shows once and plans the next; none when turned off; the end is told once; clicking one opens the drill page.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then they pass.

### Task 2: The history page

**Files:** Create `src/components/HistoryScreen.tsx`, `src/components/HistoryScreen.test.tsx`, `src/history.test.ts`. Modify `src/history.ts`, `src/App.tsx`.

- [x] **Step 1: Write the failing tests:** the worst site and hour; the list with time, site and choice, newest first; clearing asks once more; an empty history says so.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then the whole suite, lint and build pass.
- [x] **Step 4:** In Chrome: a notification is really created by a stopped worker, with its icon.
- [x] **Step 5:** Commit `feat: add the slip history and work lock reminders`.
