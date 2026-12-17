# Dewdrop climb: design

Date: 2026-12-18. Changes the "20-75 second gaps" in section 3 of `2026-12-12-bait-block-design.md`, for dewdrops only.

## Why

In QA the owner found the dewdrops too slow. Measured over 2000 drills, the first one arrives a median of 75 s after the warm-up, and the longest wait in a 5-minute drill is a median of 114 s. The owner wants short waits at first that climb as attention gets stronger: training attention up instead of testing it at one fixed level.

## The rule

- The first range is 1-20 s.
- Each next range starts at the last wait and is 10 s wider than the range before: 20, 30, 40 and so on. The new wait has to be longer than the top of the previous range.
  Example: 16 in 1-20, then a range of 16-46 where only 21-46 can come up, say 30, then 30-70 where only 47-70 can come up.
- A wait counts from when the previous dewdrop leaves the screen (each stays 8 s).
- Catching a dewdrop moves the next one a step up. Missing one moves it a step back. Step 1 (1-20 s) is the floor.
- The level carries over: the next drill starts at the step where the last one ended.

## Approaches

| Approach | Trade-off | Outcome |
|---|---|---|
| Climb within a drill, restart every drill | Simple, but never gets past the first few steps | Owner rejected |
| Climb within a drill, no step back | By the 4th dewdrop the waits are over a minute again, and a miss leaves a long empty stretch | Dropped |
| Climb on catches, step back on misses, carry the level over | Keeps the player at the edge of what they can manage; needs the level stored | **Picked by the owner** |

## Constraints

- Baits keep their 20-75 s gaps. The early harvest stays at 83-87%.
- One cue at a time: a dewdrop that would land on a showing bait waits until the bait is gone.
- The timeline comes from the seed plus the dewdrops caught, so a reload restores the same drill.
- The level goes through the storage adapter in `src/storage.ts`, like the streak. No new dependencies.

## Calls made by Claude (the owner can change them)

- Only a completed drill saves the level, the same as the streak. A quit or abandoned drill leaves it where it was.
- The bloom needs 60% of the dewdrops that were shown. The number of dewdrops now depends on catches, so it can no longer be fixed in advance.
- No top limit for now. Revisit after a week of play, because a high level in a 5-minute drill could mean only two or three dewdrops.
- A step back uses the range of the step below. That range is never longer than the one just missed, and never starts below 1 s.

## Not in scope

- Changing the baits.
- A settings screen for difficulty.
