# Bait Block: design spec

Date: 2026-12-12

## 1. Purpose

A Chrome extension that helps one easily distracted person stay on screen and finish the task in front of them. YouTube and Reddit are the usual distractions.

It has two modes:

- **Drill:** a 5-10 minute game where you watch the screen and resist baits.
- **Work lock:** a companion that watches which sites you open while you work.

It is practice and friction, not treatment. The spec makes no claim that it helps ADHD.

The build is also a daily project: 15-20 minute sessions with atomic commits.

## 2. Scope

In v1:

- Desktop Google Chrome only.
- One user (plus anyone reading the GitHub repo). No onboarding, accounts, analytics or difficulty settings.
- Data stays on the computer.
- A visible mute button and a reduced-motion mode.

Not in v1: mobile, other browsers, detecting other apps or a phone.

## 3. Drill

- Length: 5-15 minutes on a slider, or typed, up to 180 (owner, 2026-12-29; the 180 is Claude's).
- A procedural SVG plant grows under a glass dome through five stages: seed, sprout, sapling, bud, bloom.
- Baits and dewdrops appear at random 20-75 second gaps, with no rhythm to count.
- Dewdrops are good targets: tap them. This stops "look away" from being a winning strategy.
- A bait click dims the plant and costs resilience. Growth is kept. A recovery tap relights the plant.
- At zero resilience the round still finishes, but the plant does not bloom.
- Clicks in the first 300 ms after a bait appears are ignored.
- Baits stay inside the page, plus tab title and favicon changes. No real browser notifications from the drill, and no imitation of OS dialogs or real brands.
- Title and favicon baits are never penalised, because clicking the tab only returns you to the game.

### Look

The owner asked for a new look on 2026-12-24, because the first one was flat.

- One glasshouse for every screen: a window, a bench, and the plant under its dome. Controls sit on the front of the bench, which stays dark, so text is readable in any light.
- The light follows the rules: night turns to sunrise with growth, and the room goes dark while the plant is dimmed. A work lock grows its own plant.
- Each colour has one job: green for actions, gold for baits and warnings, blue for dewdrops. Nothing else near the dome is small, round and bright.
- During a drill only a slow sway, growth and light move, and dewdrops swell. With reduced motion none of it is animated.
- SVG and CSS only: no canvas, image files, web fonts or libraries.

### Plant health

The owner asked on 2026-12-29 for missed dewdrops to hurt the plant; the steps are Claude's.

- Four steps: healthy, thirsty, wilting, dead. A missed dewdrop goes one step down, a catch one step back up.
- Dead is final. The plant stops growing and cannot bloom, but the drill, its score and the streak go on.
- It shows in the plant's colour and posture and in the status line. Baits and resilience do not change it.

### Dewdrop score

The owner asked for a score on 2026-12-24; the rules are Claude's.

- A dewdrop is worth the seconds waited for it. The waits grow with every catch, so a flat price would pay for missing some on purpose: in 200 simulated drills or more, catching them all has to win on average, and a test checks that.
- Tapped within 2 seconds: twice the points. Each catch in a row adds 5 more, up to 25. A miss ends the row and costs no points.
- Baits do not change the score. They already cost resilience and the bloom.
- The best score is kept per drill length, and only finished drills count.

### Baits

| Kind | Hook |
|---|---|
| Early harvest | "Collect bloom" appears at about 85%; clicking forfeits the final bloom |
| Stalled timer | The countdown looks frozen and offers "Fix"; the real clock keeps running |
| Vanishing seed | "Rare seed, gone in 3... 2..." |
| Half sentence | "Your focus score is unusual because..." with "Read more" |
| Tiny typo | A misspelled label that invites a fix |

Early harvest and stalled timer are built first. The other three are stretch goals.

### Sound

- Background noise is off by default, with a switch on the start screen (owner, 2026-12-24). The chime always plays unless muted.
- v1 has brown noise only; pink noise is left out.
- Brown noise generated with Web Audio: `last = (last + 0.02 * white) / 1.02; out = last * 3.5`, in a crossfaded 10 s loop. It plays through a 400 Hz low-pass at half level and fades in over 2 s, because at full strength it was heard as static (owner, 2026-12-24).
- Completion chime: sine partials at 523.25, 783.99 and 1046.5 Hz, 120 ms apart, exponential decay over 2.5 s.
- The `AudioContext` is created or resumed inside the Start click.

## 4. Work lock

- You type your task and choose a length.
- "Still on *task*?" notifications arrive at random 3-8 minute gaps. They can be turned off.
- Default blocked sites: YouTube, Reddit, Facebook, Instagram, TikTok, X. The list is editable.
- Outside work lock, nothing is blocked or logged.

### Three strikes

| Visit to a blocked site | Result |
|---|---|
| 1st and 2nd | Full-page reminder with your task: "Back to work" or "Allow 2 minutes" |
| 3rd and later | Blocked until the session ends |

Both choices are logged. The tab is not closed without warning.

### Learning pass

1. Choose a video and give a one-line reason.
2. The judge compares the video's title, channel and description with the subject, before it plays.
3. Related: the video plays. When it ends, a 60 second warning appears, then that tab closes.
4. Unrelated: it is blocked and the pass is used up.

Rules:

- At most 3 passes per session.
- A pass covers one video ID. Shorts, the home page, search and the next autoplay are not covered.
- One "the judge is wrong" override per session, and it is logged.

**Judge:** Chrome's built-in AI (Prompt API, Gemini Nano). Keyword matching is the fallback when the model is unavailable. No cloud API.

## 5. Ending, streak and history

- When a work lock ends it asks "Done?". "Not yet" offers another round.
- When a drill ends it shows the round summary and asks "What's your next real action?"
- Any completed round, drill or work lock, counts for the day's streak, finished task or not.
- Days are local calendar days.
- The in-app streak is separate from the GitHub commit streak.
- History keeps each slip's time, site and choice for 30 days, shows the worst site and worst time of day, and has a clear button.
- Sites are stored as a domain name, never as a full URL.

## 6. Architecture

- Vite, React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Vitest. No state, animation or audio libraries.
- Manifest V3 extension. The drill is a page inside it, so both modes share one history and one streak.
- All storage goes through one async adapter: `localStorage` during days 1-7, `chrome.storage.local` from day 8. A service worker cannot read `localStorage`.
- Session logic is a pure reducer that receives `now` in each action.
- Time comes from stored timestamps (`endsAt`), never from counting ticks.
- The service worker can be stopped at any time, so session state lives in storage and timers use `chrome.alarms`.
- YouTube changes pages without reloading, so navigation is watched through `chrome.tabs.onUpdated`, and a content script watches the video element for the end.

### Drill states

```
idle -> warming (5 s) -> focused <-> baiting
focused | baiting -> interrupted -> focused
focused -> completed -> idle
warming | focused | interrupted -> idle (quit)
```

### Leaving, reload and lock

- Switching away during a drill has a 5 second grace period, then pauses the round.
- State is saved on every change and every 5 seconds, with `lastSeenAt` and a schema version.
- A short gap resumes the round. A long gap marks it abandoned, even if `endsAt` has passed.

### Core types

```ts
type Phase = 'idle' | 'warming' | 'focused' | 'baiting' | 'interrupted' | 'completed';
type BaitKind = 'earlyHarvest' | 'stalledTimer' | 'vanishingSeed' | 'halfSentence' | 'typo';
type PlantStage = 'seed' | 'sprout' | 'sapling' | 'bud' | 'bloom';

interface BaitEvent {
  id: string;
  kind: BaitKind;
  shownAt: number;
  expiresAt: number;
  outcome: 'pending' | 'resisted' | 'clicked';
  reactionMs?: number;
}

interface GameSession {
  schemaVersion: 1;
  id: string;
  phase: Phase;
  durationMs: number;
  startedAt: number | null;
  endsAt: number | null;
  pausedRemainingMs: number | null;
  lastSeenAt: number;
  resilience: number;
  growth: number; // 0..1, PlantStage is derived from it
  baits: BaitEvent[];
  seed: number;
}

interface DailyStreak {
  current: number;
  best: number;
  lastCompletedDay: string | null; // local YYYY-MM-DD
  totalSessions: number;
}
```

Work lock types (session, slip event, learning pass) are defined when day 8 is planned.

## 7. Build order

Each day is under 250 lines of handwritten diff (scaffold output and lockfile excluded) and ends with something testable.

| Day | Milestone |
|---|---|
| 1 | Scaffold, Tailwind, idle screen with duration picker and Start |
| 2 | Timestamp-based reducer with tests and countdown |
| 3 | SVG plant in the dome |
| 4 | Bait scheduler, dewdrops, first two baits |
| 5 | Leaving, recovery and reload |
| 6 | Brown noise, chime, mute |
| 7 | Streak and round summary |
| 8 | Extension manifest, drill running as an extension page, storage adapter |
| 9 | Work lock session and task entry |
| 10 | Blocked list and three-strike reminder page |
| 11 | History page and reminders |
| 12 | Learning pass with video-end tab closing |
| 13 | AI judge with keyword fallback |
| 14 | Polish, reduced motion, end-to-end check |

## 8. Known limits

- It cannot see a phone, other apps, or a browser without the extension.
- It cannot know whether a task was finished.
- It can be switched off, and it needs "Allow in Incognito" to watch incognito tabs.
- A misleading video title can fool the judge, and the judge can be wrong.

## 9. Gap decisions

Proposed to fill gaps in the discussion, and confirmed by the owner on 2026-12-12.

1. Resilience starts at 100. A bait click or leaving a drill costs 20, and a recovery tap returns 5.
2. A missed dewdrop costs no resilience, but it dries the plant out (section 3, "Plant health"), and the plant blooms only if it is alive and at least 60% of dewdrops were caught, so looking away cannot win.
3. Each time the reminder page appears counts as one strike, including after "Allow 2 minutes" runs out. Asking for a learning pass does not count.
4. A learning pass can be requested even after the third strike. You paste the video link on the reminder page.
5. For passes and overrides only, history also keeps the video title and your reason, so you can review them. This stores more than the "site name and time" agreed earlier.

## 10. To verify during the build

- The built-in AI runs on this PC. Checked on 2026-12-12: RTX 4060 8 GB, 16 GB RAM, 52 GB free on C:, Chrome 159. The model itself has not been run.
- Whether the Prompt API can be called from the extension service worker or needs an extension page.
