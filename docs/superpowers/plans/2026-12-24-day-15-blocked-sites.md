# Day 15: Blocked Sites and Three Strikes Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** During a work lock, a blocked site turns into a reminder page. The first two visits offer "Back to work" or "Allow 2 minutes". From the third on, only "Back to work".

**Architecture:** `src/work.ts` decides whether an address is blocked. `src/guard.ts`, in the worker, watches tabs and counts strikes inside the work lock's turn. `block.html` shows the reminder. Every visit is logged in the history.

**Spec:** `docs/superpowers/specs/2026-12-24-work-lock-design.md`.

## Global Constraints

- New permission: `tabs` only. No site access.
- Outside a work lock nothing is blocked or logged.
- History holds the site's name, never a full address.
- One visit is one strike, however often Chrome reports it.

### Task 1: The rules

**Files:** Modify `src/work.ts`, `src/work.test.ts`, `src/storage.ts`. Create `src/history.ts`.

- [x] **Step 1: Write the failing tests:** which addresses match, `x.com` against `netflix.com` included; cleaning up what is typed in the list; allowing works twice at most and never after the third strike; history forgets after 30 days.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then they pass.

### Task 2: The worker and the reminder page

**Files:** Create `src/guard.ts`, `block.html`, `src/block.tsx`, `src/components/BlockPage.tsx`, `src/components/BlockPage.test.tsx`, `src/components/SiteList.tsx`, `src/test/chrome.ts`. Modify `src/background.ts`, `src/extension.test.ts`, `src/components/WorkForm.tsx`, `vite.config.ts`, `public/manifest.json`.

- [x] **Step 1: Write the failing tests:** three reports of one visit are one strike; other sites and quiet times are left alone; the 2 minutes let one site through, then send all its tabs back as one strike; the reminder's two buttons; no "Allow" on the third; a reminder left open after the end says so.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then the whole suite, lint and build pass.
- [x] **Step 4:** In Chrome, with the worker stopped before each visit: strikes 1 to 3, and an allowance that runs out with two tabs open.
- [x] **Step 5:** Commit `feat: block distracting sites during a work lock`.
