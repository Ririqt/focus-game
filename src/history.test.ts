// @vitest-environment node
import { expect, it } from 'vitest'
import { worstHour, worstSite, type Slip } from './history'

const slip = (site: string, hour: number, day = 24): Slip => ({
  id: `${site}${day}${hour}`,
  at: new Date(2026, 11, day, hour, 30).getTime(),
  site,
  choice: 'none',
})

it('finds the site and the hour with the most slips, over all days', () => {
  const slips = [slip('x.com', 9), slip('reddit.com', 23), slip('x.com', 23, 23), slip('x.com', 10)]
  expect(worstSite(slips)).toBe('x.com')
  expect(worstHour(slips)).toBe('23:00 to 0:00')
})

it('has no worst of nothing', () => {
  expect([worstSite([]), worstHour([])]).toEqual([undefined, undefined])
})
