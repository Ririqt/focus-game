# Work lock: design

Date: 2026-12-24. Covers Days 14 to 20: everything the main spec still has open.

The rules come from the main spec (`2026-12-12-bait-block-design.md`, sections 3 to 6 and 9). This page adds the shapes and the calls the spec left open. The owner asked on 2026-12-24 to build all of it in one go, so the calls below are Claude's, listed for the owner to check.

## Days

| Day | Milestone |
|---|---|
| 14 | Work lock: type a task, pick a length, countdown, "Done?" at the end, streak |
| 15 | Blocked list, reminder page, three strikes, "Allow 2 minutes" |
| 16 | History page, "Still on task?" notifications, icons |
| 17 | Learning pass, with the tab closing after the video |
| 18 | AI judge with keyword fallback |
| 19 | The rest of the baits: vanishing seed, half sentence, tiny typo, tab title and icon |
| 20 | Polish and an end-to-end check in Chrome |

## Where things run

- **Worker (`background.js`):** watches tabs, counts strikes, runs alarms and notifications. It can be stopped at any time, so it keeps nothing in memory that matters.
- **Drill page (`index.html`):** both modes, the blocked list and the history. Its own policy still blocks every outside address.
- **Reminder page (`block.html`):** the reminder, the block, the learning pass, the judge, and the 60 second warning. It may talk to youtube.com, to read a video's title before it plays.
- **Video watcher (`youtube.js`):** a content script on youtube.com that only reports that a video ended.
- **Storage is the meeting point.** Page and worker both change the work session, so every change is a read and a write inside one Web Lock. The worker sets its alarms from what is stored.

## Shapes

```ts
interface WorkSession {
  schemaVersion: 1
  id: string
  task: string
  startedAt: number
  endsAt: number
  counted: boolean // added to the streak
  checkIns: boolean
  nextCheckAt: number | null
  swept: boolean // tabs that were already open have been dealt with
  strikes: number
  allowed: { site: string; until: number } | null
  passes: { videoId: string; granted: boolean }[]
  overrideUsed: boolean
}

interface History {
  slips: { id: string; at: number; site: string; choice: 'none' | 'back' | 'allowed' | 'blocked' | 'pass' }[]
  passes: { id: string; at: number; title: string; reason: string; verdict: 'related' | 'unrelated' | 'overridden' }[]
}
```

## Permissions

| Permission | Why |
|---|---|
| `storage` | Already there |
| `tabs` | See which site a tab is on. Chrome words this as reading your browsing history |
| `alarms` | End the session and the 2 minutes while the worker sleeps |
| `notifications` | "Still on task?" and "Time's up" |
| `https://www.youtube.com/*` | Read a video's title, channel and description, and hear that it ended |

## Calls the spec left open

1. **Work lengths** are 25, 50 and 90 minutes.
2. **"End early"** is always there, and does not count for the streak.
3. **The list cannot be edited during a work lock.** The start screen is where it lives.
4. **Subdomains count.** `youtube.com` covers `m.youtube.com` and `music.youtube.com`.
5. **Strikes are counted over all sites together.**
6. **A blocked tab that is already open when the work lock starts** goes to the reminder at once, without a strike, a slip or the 2 minutes. It can be opened again from there at the end. (The owner chose this on 2026-12-24; at first it was caught on switching to it.)
7. **"Allow 2 minutes" is for that one site.** When it runs out, every tab on that site goes to the reminder, as one strike.
8. **"Back to work" closes the tab,** or opens a new tab page if it is the last one in the window.
9. **When a passed video ends, the tab goes straight to the 60 second warning.** Leaving it on YouTube would let the next video start by itself and cost a strike.
10. **A video that cannot be read** (no connection, private) does not use up a pass.
11. **The AI model is several gigabytes,** so it is only downloaded from a button the owner presses. Until then the judge matches words.
12. **The keyword judge** compares the task with the video, never the reason, because the reason is typed by the person asking.
13. **A finished work lock counts for the streak even if Chrome was closed when it ended.** It is settled the next time the extension runs.
14. **History shows the worst hour of the day,** such as "14:00 to 15:00".
15. **The tab title and icon** change along with some baits, for as long as the bait shows, and are never penalised.
16. **The judge says which one decided,** the AI or the word match.

## Traps to avoid

- A site matches its own name or a name ending in a dot and the site, so `x.com` never catches `netflix.com`.
- Chrome reports one visit several times. The tab is read again inside the lock before a strike is counted.
- "No more allowing after the third strike" is enforced from what is stored, not by hiding a button.
- Web Locks do not nest, so the streak has a lock of its own.
- YouTube plays ads in the same video element, so an ad's end is ignored, and the worker checks that the tab's video has a pass.
- The judge runs outside the lock, and the passes left are checked again inside it.
- New baits are drawn from their own random numbers, so the times of a seeded drill do not move.

## Known limits

- Switching the extension off, or a browser without it, gets past the lock.
- A video opened with a pass can be watched again during the same session.
- The video details come from YouTube's page, whose layout can change. If it does, passes say the video could not be read.
