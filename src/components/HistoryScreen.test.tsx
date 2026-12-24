import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { SlipChoice } from '../history'
import { addSlip, loadHistory } from '../storage'
import { HistoryScreen } from './HistoryScreen'

const slip = (id: string, site: string, choice: SlipChoice, minutesAgo: number) =>
  addSlip({ id, at: Date.now() - minutesAgo * 60_000, site, choice })

it('lists the slips, newest first, with the worst site and hour', async () => {
  await slip('1', 'x.com', 'allowed', 3)
  await slip('2', 'reddit.com', 'back', 2)
  await slip('3', 'x.com', 'blocked', 1)
  render(<HistoryScreen />)
  const rows = await screen.findAllByRole('listitem')
  expect(rows.map((row) => row.textContent)).toEqual([
    expect.stringMatching(/x\.com.*Blocked/),
    expect.stringMatching(/reddit\.com.*Back to work/),
    expect.stringMatching(/x\.com.*Allowed 2 minutes/),
  ])
  expect(screen.getByText('Worst site').nextSibling!.textContent).toBe('x.com')
  expect(screen.getByText('Worst time').nextSibling!.textContent).toMatch(/^\d+:00 to \d+:00$/)
})

it('clears everything, after asking once more', async () => {
  await slip('1', 'x.com', 'none', 1)
  render(<HistoryScreen />)
  fireEvent.click(await screen.findByRole('button', { name: 'Clear history' }))
  expect((await loadHistory()).slips).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: 'Clear it for good' }))
  expect(await screen.findByText(/No slips/)).toBeTruthy()
  expect((await loadHistory()).slips).toEqual([])
})
