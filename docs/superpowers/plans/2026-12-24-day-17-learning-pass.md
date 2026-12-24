# Day 17: Learning Pass Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a YouTube reminder, paste one video's link and a one-line reason. A related video plays, and when it ends a 60 second warning closes the tab. An unrelated one is refused, with one "the judge is wrong" per work lock.

**Architecture:** `src/video.ts` reads a video's details from its page. `src/judge.ts` compares them with the task, by words today and with Chrome's AI on Day 18. `src/youtube.ts` is a content script that reports the end. The worker checks that report and shows the warning.

**Spec:** `docs/superpowers/specs/2026-12-24-work-lock-design.md`.

## Global Constraints

- At most 3 passes in a work lock, asked for or not granted. One pass is one video.
- Shorts, the home page, search and the next video are not covered.
- A video that cannot be read uses no pass.
- An ad that ends is not the video ending.
- Only youtube.com is added: the site access, and what the reminder page may connect to. The drill page still connects to nothing.

### Task 1: The rules, the video and the judge

**Files:** Create `src/video.ts`, `src/video.test.ts`, `src/judge.ts`, `src/judge.test.ts`. Modify `src/work.ts`, `src/history.ts`, `src/storage.ts`, tests.

- [x] **Step 1: Write the failing tests:** which links are one video; reading title, channel, description and length from a page; 3 passes and 1 override; a pass opens its video and nothing else; the word match.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then they pass.

### Task 2: The form, the watcher and the warning

**Files:** Create `src/components/PassForm.tsx`, `src/components/ClosingPage.tsx`, `src/youtube.ts`, `src/youtube.test.ts`. Modify `src/components/BlockPage.tsx`, `src/components/HistoryScreen.tsx`, `src/guard.ts`, `src/background.ts`, `src/block.tsx`, `vite.config.ts`, `public/manifest.json`, tests.

- [x] **Step 1: Write the failing tests:** granted, refused, overridden and unreadable; an ad's end and another video's end are ignored; the warning closes the tab after 60 s.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** Implement. Then the whole suite, lint and build pass.
- [x] **Step 4:** In Chrome, on the real youtube.com: a pass opens the video, moving on to another video inside YouTube brings the reminder back, and the video's end brings the warning.
- [x] **Step 5:** Commit `feat: add learning passes for one video at a time`.
