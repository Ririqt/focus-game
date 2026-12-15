// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { schedule, type Cue } from './schedule'
import {
  ABANDONED_SESSION,
  activeDewdrop,
  formatClock,
  IDLE_SESSION,
  missedBloom,
  pendingBait,
  plantStage,
  remainingMs,
  sessionReducer,
  warmupRemainingMs,
  type SessionAction,
} from './session'

const start: SessionAction = { type: 'start', now: 1000, durationMs: 300_000, id: 'a', seed: 7 }
const warming = sessionReducer(IDLE_SESSION, start)
// As if the page had been watched until now, so a jump in time is not an absence.
const tick = (now: number, from = warming) =>
  sessionReducer({ ...from, lastSeenAt: now }, { type: 'tick', now })
// One tick after being away since the last one.
const back = (from: typeof warming, now: number) => sessionReducer(from, { type: 'tick', now })

describe('sessionReducer', () => {
  it('starts warming with stored timestamps', () => {
    expect(warming).toMatchObject({ phase: 'warming', startedAt: 1000, endsAt: 306_000 })
    expect(warming).toMatchObject({ id: 'a', seed: 7, resilience: 100, growth: 0 })
  })

  it('is focused from the 5 second mark', () => {
    expect(tick(5999).phase).toBe('warming')
    expect(tick(6000).phase).toBe('focused')
  })

  it('completes at endsAt', () => {
    const focused = tick(6000)
    expect(tick(305_999, focused).phase).toBe('focused')
    expect(tick(306_000, focused).phase).toBe('completed')
  })

  it('completes on a tick far past the end', () => {
    expect(tick(999_999).phase).toBe('completed')
  })

  it('quits to idle from any running or finished phase', () => {
    for (const session of [warming, tick(6000), tick(306_000)]) {
      expect(sessionReducer(session, { type: 'quit' })).toBe(IDLE_SESSION)
    }
  })

  it('ignores a second start, and ticks while idle', () => {
    expect(sessionReducer(warming, { ...start, id: 'b' })).toBe(warming)
    expect(back(IDLE_SESSION, 6000)).toBe(IDLE_SESSION)
  })

  it('never shows more than the chosen length if the clock moves back', () => {
    expect(remainingMs(tick(0))).toBe(300_000)
    expect(warmupRemainingMs(tick(0))).toBe(5000)
  })
})

describe('growth', () => {
  it('follows the focused time, not the warm-up', () => {
    expect(tick(5999).growth).toBe(0)
    expect(tick(156_000).growth).toBe(0.5)
  })

  it('is full after one late tick', () => {
    expect(tick(999_999).growth).toBe(1)
  })

  it('reads the time left, so a pushed-back end does not count as growth', () => {
    const resumed = { ...tick(6000), endsAt: 366_000 }
    expect(tick(216_000, resumed).growth).toBe(0.5)
  })

  it('never goes down if the clock moves back', () => {
    expect(tick(6000, tick(156_000)).growth).toBe(0.5)
  })

  it('names five stages, with bloom only when full', () => {
    const at = [0, 0.099, 0.1, 0.349, 0.35, 0.649, 0.65, 0.85, 0.999, 1]
    expect(at.map(plantStage)).toEqual(
      'seed seed sprout sprout sapling sapling bud bud bud bloom'.split(' '),
    )
  })
})

const cues = schedule(7, 300_000)
const cue = (kind: Cue['kind']) => cues.find((c) => c.kind === kind)!
const on = (kind: Cue['kind'], offset = 0) => 6000 + cue(kind).at + offset
const drops = cues.filter((c) => c.kind === 'dewdrop').map((c) => c.at)
const act = (from: typeof warming, type: 'bait' | 'catch', now: number) =>
  sessionReducer(from, { type, now })
const recover = (from: typeof warming, now = on('stalledTimer', 2000)) =>
  sessionReducer(from, { type: 'recover', now })

describe('baits', () => {
  const baiting = tick(on('stalledTimer'))
  const dimmed = act(baiting, 'bait', on('stalledTimer', 900))

  it('shows on its cue and counts as resisted when it runs out', () => {
    expect(baiting.phase).toBe('baiting')
    expect(pendingBait(baiting)).toMatchObject({ kind: 'stalledTimer' })
    const after = tick(on('stalledTimer', 8000), baiting)
    expect(after.phase).toBe('focused')
    expect(after.baits.map((b) => b.outcome)).toEqual(['resisted'])
  })

  it('is not shown late after a sleeping tab', () => {
    expect(tick(on('stalledTimer', 8000)).baits).toEqual([])
  })

  it('ignores a click in the first 300 ms', () => {
    expect(act(baiting, 'bait', on('stalledTimer', 299))).toBe(baiting)
    expect(act(baiting, 'bait', on('stalledTimer', 300)).phase).toBe('interrupted')
  })

  it('dims the plant and costs resilience, and a recovery tap returns some', () => {
    expect(dimmed).toMatchObject({ phase: 'interrupted', resilience: 80, growth: baiting.growth })
    expect(dimmed.baits[0]).toMatchObject({ outcome: 'clicked', reactionMs: 900 })
    expect(recover(dimmed)).toMatchObject({ phase: 'focused', resilience: 85 })
    expect(recover(baiting)).toBe(baiting)
  })

  it('ignores the second half of a double tap, so the dim is seen', () => {
    expect(recover(dimmed, on('stalledTimer', 1199))).toBe(dimmed)
    expect(recover(dimmed, on('stalledTimer', 1200)).phase).toBe('focused')
  })

  it('keeps zero resilience at zero', () => {
    const last = act({ ...baiting, resilience: 20 }, 'bait', on('stalledTimer', 900))
    expect(recover(last)).toMatchObject({ phase: 'focused', resilience: 0 })
  })

  it('adds no bait while the plant is dim, and can still finish or quit', () => {
    const later = tick(on('earlyHarvest'), dimmed)
    expect([later.phase, later.baits.length]).toEqual(['interrupted', 1])
    expect(tick(999_999, dimmed).phase).toBe('completed')
    expect(tick(999_999, baiting)).toMatchObject({ phase: 'completed' })
    expect(sessionReducer(dimmed, { type: 'quit' })).toBe(IDLE_SESSION)
  })
})

describe('bloom', () => {
  it('counts a tapped dewdrop once, and only while it shows', () => {
    const shown = tick(on('dewdrop'))
    expect(activeDewdrop(shown)?.at).toBe(cue('dewdrop').at)
    const caught = act(shown, 'catch', on('dewdrop', 100))
    expect(caught.caught).toEqual([cue('dewdrop').at])
    expect(activeDewdrop(caught)).toBeUndefined()
    expect(act(caught, 'catch', on('dewdrop', 200))).toBe(caught)
    expect(act(shown, 'catch', on('dewdrop', 8000))).toBe(shown)
  })

  it('needs 60% of the dewdrops, missed ones included', () => {
    const done = tick(999_999)
    const needed = Math.ceil((drops.length * 3) / 5)
    expect(missedBloom({ ...done, caught: drops.slice(0, needed) })).toBeNull()
    expect(missedBloom({ ...done, caught: drops.slice(0, needed - 1) })).toContain('dewdrops')
  })

  it('is lost to the early harvest or to zero resilience', () => {
    const full = { ...tick(on('earlyHarvest')), caught: drops }
    expect(missedBloom(full)).toBeNull()
    expect(missedBloom(act(full, 'bait', on('earlyHarvest', 500)))).toContain('early')
    expect(missedBloom({ ...full, resilience: 0 })).toContain('resilience')
  })
})

describe('leaving', () => {
  const focused = tick(100_000) // 3:26 left of 5:00

  it('costs nothing within 5 seconds', () => {
    expect(back(focused, 105_000)).toMatchObject({ phase: 'focused', resilience: 100 })
    expect(back(focused, 105_000).endsAt).toBe(306_000)
  })

  it('ignores a clock moved backwards', () => {
    expect(back(focused, 0)).toMatchObject({ resilience: 100, endsAt: 306_000 })
  })

  it('pauses past the grace and dims the plant, once', () => {
    const away = back(focused, 130_000)
    expect(away).toMatchObject({ phase: 'interrupted', resilience: 80, endsAt: 331_000 })
    expect(remainingMs(away)).toBe(201_000)
    expect(back(away, 130_000)).toEqual(away)
    expect(recover(away, 131_000)).toMatchObject({ phase: 'focused', resilience: 85 })
  })

  it('lets the warm-up wait, at no cost', () => {
    const away = back(tick(3000), 33_000)
    expect(away).toMatchObject({ phase: 'warming', resilience: 100 })
    expect(warmupRemainingMs(away)).toBe(3000)
    expect(away.endsAt).toBe(336_000)
  })

  it('finishes a drill that ran out within the grace', () => {
    const done = back(tick(302_000), 340_000)
    expect(done).toMatchObject({ phase: 'completed', resilience: 100 })
  })

  it('abandons after 60 seconds, even past the end', () => {
    expect(back(focused, 159_999).phase).toBe('interrupted')
    expect(back(focused, 160_000)).toBe(ABANDONED_SESSION)
    expect(back(tick(302_000), 999_999)).toBe(ABANDONED_SESSION)
    expect(ABANDONED_SESSION.phase).toBe('idle')
  })

  it('closes a bait that was showing, as resisted', () => {
    const away = back(tick(on('stalledTimer')), on('stalledTimer', 30_000))
    expect(away.baits.map((b) => b.outcome)).toEqual(['resisted'])
    expect(pendingBait(away)).toBeUndefined()
  })
})

describe('formatClock', () => {
  it('rounds seconds up so a running drill never reads 0:00', () => {
    expect([300_000, 61_000, 1, 0].map(formatClock)).toEqual(['5:00', '1:01', '0:01', '0:00'])
  })
})
