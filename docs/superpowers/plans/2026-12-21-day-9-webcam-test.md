# Day 9: Webcam Test Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a page that shows whether face and gaze detection works well enough to build look-away on. It is a test to be thrown away and is not part of the game.

**Architecture:** One dev-only page, `spike/webcam/index.html` and `main.ts`. Vite serves it at `/spike/webcam/`, and `vite build` bundles only the root `index.html`, so none of it ships. MediaPipe Face Landmarker runs in the page and gives a head-pose matrix and eye blendshapes for each frame. A pure module, `gaze.ts`, turns them into looking, away or no face, and counts a tally. The camera code is left untested on purpose.

**Tech Stack:** TypeScript, Vitest, `@mediapipe/tasks-vision` 1.5.0 (a pinned dev dependency). The wasm is served from `node_modules`, and the model (`face_landmarker.task`, float16) is fetched at runtime from Google's model storage. It is not committed.

Planned for Dec 20 and run on Dec 21. The schedule is still one day behind.

## Global Constraints

- Frames never leave the page and nothing is saved. Stop and `pagehide` end every camera track.
- A denied camera or a missing camera shows a plain message.
- The 5 s look-away rule and every threshold can be changed on the page, because the owner has not confirmed them.
- No code in `src` changes, so the 250-line budget is not used. The page is kept small anyway.
- Eye tracking for the game needs its own design doc approved first. This page is not that design.

## Tasks

- [x] **1. Pure logic with tests first** (`spike/webcam/gaze.ts`, `gaze.test.ts`)
  - `headPose(matrix)` returns yaw and pitch in degrees from MediaPipe's 4x4 column-major matrix.
  - `eyeGaze(blendshapes)` returns how far the eyes look to the side and down (0-1) from `eyeLookIn*`, `eyeLookOut*` and `eyeLookDown*`.
  - `classify(reading, thresholds)` returns `looking`, `away` or `no-face`. Head pose and eyes are each checked, and either one can make it `away`.
  - `track(tally, verdict, now)` counts frames, looking frames and the number of times it went away. It also keeps when the current away began, and `overRule(tally, now, ruleMs)` says whether that stretch has passed the rule.
- [x] **2. The page** (`spike/webcam/index.html`, `main.ts`)
  - It has Start and Stop, the mirrored camera image, the live state, and an away timer against the rule.
  - It shows head yaw and pitch and eye side and down next to each other, so eyes-only glances can be seen.
  - Inputs set the thresholds and the rule, and Reset clears the tally.
  - The tally shows % looking, the away count and fps.
- [x] **3. The owner runs the checklist** (about 30 s each, press Reset between, and write down % looking and the away count)

**Result (2026-12-21):** the owner ran the page in Chrome and judged detection good enough with the default thresholds (yaw 25°, pitch 20°, eyes aside 0.5, eyes down 0.55). No numbers were recorded for each scenario, so the table below is still blank. The camera failed at first in the app's browser pane, which blocks cameras, and while Windows did not see the webcam.

| Scenario | Should read | % looking | Aways | Notes |
|---|---|---|---|---|
| Looking straight at the screen | looking | | | |
| Reading near a screen edge or corner | looking | | | |
| Phone in the lap, head barely tilted | away | | | |
| Second monitor, eyes only | away | | | |
| Head turned about 45° | away | | | |
| Leaning back in the chair | looking | | | |
| Wearing glasses | looking | | | |
| Dim light | looking | | | |
| Leaving the seat | no face | | | |

## What decides "good enough"

- Straight at the screen and reading the edges read looking at least about 95% of the time. Short flickers are fine, because the rule ignores anything shorter than 5 s.
- The phone in the lap and the second monitor go away within a second or two. If only head pose catches them, eyes-only glances cannot count.
- The fps stays steady and the PC does not slow down while it runs.

## Verified here, and not

- Checked: the logic tests, and that the page loads and the model loads in the app's browser pane without errors.
- Checked by the owner in Chrome with a real face: judged good enough. There are no recorded numbers for each scenario, so the "good enough" bar above was not measured.
