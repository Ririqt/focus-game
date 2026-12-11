# Day 1: Scaffold and Idle Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A running React app that shows the idle screen: pick a drill length and press Start.

**Architecture:** A plain Vite page for now; it becomes an extension page on day 8. `App` holds which length was started, `IdleScreen` only collects the choice, and lengths and the working name live in one config file.

**Tech Stack:** Vite 8, React 19, TypeScript (version pinned by the template), Tailwind CSS 4.3, Vitest 5, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-12-bait-block-design.md`

Time: about 20 minutes. Commands are for Git Bash, run from the project root.

## Global Constraints

- Under 250 handwritten lines; scaffold output and lockfile are excluded.
- Drill length is 5-10 minutes.
- No state, animation or audio libraries.
- "Bait Block" is a working name. Write it in `src/config.ts` and `index.html` only.
- No claim that the app treats ADHD, in copy or comments.
- No network requests at runtime.

## Review Focus

- Keyboard only: arrow keys change the length and Enter starts (tested in Task 2).
- Start pressed with nothing touched: starts the default 5 minutes (tested in Task 2).
- A 375 px wide window: no horizontal scrolling (manual check in Task 2).
- Reduced-motion setting: nothing on this screen animates, so no handling yet.
- Reload after Start: returns to the idle screen. Expected until day 5 adds saving.

---

### Task 1: Scaffold, Tailwind and test tooling

**Files:**
- Create: the Vite `react-ts` template files, `src/test/setup.ts`
- Modify: `vite.config.ts`, `src/index.css`, `package.json`

**Interfaces:**
- Produces: `npm run dev`, `npm run build`, `npm test`

- [ ] **Step 1: Start git and commit the documents**

```bash
git init -b main
git add docs
git commit -m "docs: add design spec and day 1 plan"
```

- [ ] **Step 2: Scaffold into a temporary folder**

Never scaffold into `.`: the folder is not empty, and the tool's overwrite option deletes `docs/`.

```bash
npm create vite@9.4.0 scaffold-tmp -- --template react-ts --no-interactive
cp -r scaffold-tmp/. . && rm -rf scaffold-tmp
```

Then set `"name": "focus-game"` in `package.json`.

- [ ] **Step 3: Install**

```bash
npm install
npm install -D tailwindcss@4.3.5 @tailwindcss/vite@4.3.5 vitest@5.1.2 jsdom@31.2.0 @testing-library/react@16.3.3 @testing-library/dom@10.4.2 @testing-library/user-event@14.6.15
```

Expected: no `ERESOLVE` error. If one appears, stop and report it; do not use `--force`.

- [ ] **Step 4: Configure**

`vite.config.ts`: import `defineConfig` from `vitest/config`, use the plugins `react()` and `tailwindcss()`, and set `test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' }`.

`src/index.css`: replace the whole file with `@import "tailwindcss";`.

`src/test/setup.ts`: call Testing Library's `cleanup` in Vitest's `afterEach`.

`package.json` scripts: add `"test": "vitest run --passWithNoTests"`.

- [ ] **Step 5: Remove the demo**

Delete `src/App.css` and `src/assets/` if present. Reduce `src/App.tsx` to a default-exported `App` returning an empty `<main />`, and remove imports of deleted files.

- [ ] **Step 6: Verify**

Run: `npm run build && npm test`
Expected: the build succeeds and Vitest exits 0.

- [ ] **Step 7: Commit**

```bash
git add -A
git status
git commit -m "chore: scaffold Vite React TS app with Tailwind and Vitest"
```

`git status` must not list `node_modules/` or `dist/`.

---

### Task 2: Idle screen

**Files:**
- Create: `src/config.ts`, `src/components/IdleScreen.tsx`, `src/App.test.tsx`
- Modify: `src/App.tsx`, `index.html` (title: `Bait Block`)

**Interfaces:**
- Produces, in `src/config.ts`:
  - `APP_NAME = 'Bait Block'`
  - `DRILL_MINUTES = [5, 7, 10] as const`
  - `type DrillMinutes = (typeof DRILL_MINUTES)[number]`
  - `DEFAULT_MINUTES: DrillMinutes = 5`
- Produces: `IdleScreen({ onStart }: { onStart: (minutes: DrillMinutes) => void })`
- Day 2 replaces the "ready" message with the countdown, using the started `DrillMinutes`.

- [ ] **Step 1: Write the failing tests**

```tsx
// src/App.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name });
const start = () => screen.getByRole('button', { name: 'Start' });

describe('idle screen', () => {
  it('shows the name and three lengths with 5 minutes chosen', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Bait Block' })).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(radio('5 min').checked).toBe(true);
  });

  it('starts the default length when nothing is touched', async () => {
    render(<App />);
    await userEvent.click(start());
    expect(screen.getByRole('status').textContent).toContain('5 minute drill');
  });

  it('starts the chosen length', async () => {
    render(<App />);
    await userEvent.click(radio('10 min'));
    await userEvent.click(start());
    expect(screen.getByRole('status').textContent).toContain('10 minute drill');
  });

  it('works with the keyboard only', async () => {
    render(<App />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(screen.getByRole('status').textContent).toContain('7 minute drill');
  });
});
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm test`
Expected: 4 tests fail, for example `Unable to find role="heading"`.

- [ ] **Step 3: Implement `src/config.ts` and `IdleScreen`**

`IdleScreen` is a `<form>` so Enter submits. It holds the selected length in `useState`, shows an `h1` with `APP_NAME`, one `fieldset` with legend `Drill length` and native radios labelled `5 min`, `7 min`, `10 min`, and a submit button `Start`. Keep a visible focus ring. Calm dark background, centred column.

- [ ] **Step 4: Implement `App`**

State `started: DrillMinutes | null`. While `null`, render `IdleScreen`. Afterwards render `<p role="status">{started} minute drill ready. The timer arrives on day 2.</p>`.

- [ ] **Step 5: Verify**

Run: `npm test && npm run build`
Expected: 4 passed, build succeeds.

Then run `npm run dev`, open the printed address, and check: the screen is styled, Start shows the message, a 375 px wide window does not scroll sideways, and the console has no errors.

- [ ] **Step 6: Count and commit**

```bash
git add -A
git diff --cached --stat
git commit -m "feat: add idle screen with duration picker"
```

Handwritten additions across today's two code commits stay under 250 lines.

---

## After Day 1: GitHub (owner decides first)

Contribution squares appear only after the commits are pushed to a GitHub repository's default branch. Creating the repository publishes the project, so ask the owner before running this, and whether it is private or public:

```bash
gh repo create focus-game --private --source=. --push
```

A private repository shows on the profile only if "Private contributions" is turned on there. The spec mentions the owner's PC hardware and distraction habits; read it before choosing public.
