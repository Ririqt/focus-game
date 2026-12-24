# Day 14: Work Lock Task Entry Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Type a task, pick 25, 50 or 90 minutes, and see it count down. At the end it asks "Done?", and it counts for the streak.

**Architecture:** `src/work.ts` holds the session's rules as pure functions. `src/storage.ts` changes it inside a Web Lock. The page reads it every second, and the worker wakes on one alarm at the next moment that matters.

**Spec:** `docs/superpowers/specs/2026-12-24-work-lock-design.md`.

## Global Constraints

- New permission: `alarms` only.
- A work lock counts once, whether the page or the worker sees it end first.
- The toolbar icon goes to the drill page, not to another page of the extension.
- About 250 added lines in `src`.

### Task 1: The session and its storage

**Files:** Create `src/work.ts`, `src/work.test.ts`. Modify `src/storage.ts`, `src/background.ts`, `src/extension.test.ts`, `public/manifest.json`.

- [x] **Step 1: Write the failing tests:** a started session has its end; unusable saved sessions are ignored; a finished one counts for the streak once when settled twice at the same time; the worker sets its alarm for the end and settles when it fires.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then they pass.

### Task 2: The screens

**Files:** Create `src/useWork.ts`, `src/components/WorkForm.tsx`, `src/components/WorkScreen.tsx`, `src/components/LengthPicker.tsx`, `src/WorkLock.test.tsx`. Modify `src/App.tsx`, `src/main.tsx`, `src/components/IdleScreen.tsx`, `src/config.ts`.

- [x] **Step 1: Write the failing tests:** start, count down, "Done?", and the streak; "Not yet" offers the same task again; "End early" counts nothing; an empty task does not start; a saved session is on screen after a reload.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then the whole suite, lint and build pass.
- [x] **Step 4:** Commit `feat: add the work lock with a task and a countdown`.
