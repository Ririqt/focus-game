export type SlipChoice = 'none' | 'back' | 'allowed' | 'blocked' | 'pass'

// A visit to a blocked site: when, which site and what was chosen. Never the full address.
export interface Slip {
  id: string
  at: number
  site: string
  choice: SlipChoice
}

export interface History {
  slips: Slip[]
}

const KEEP_MS = 30 * 86_400_000

export const recent = ({ slips }: History, now: number): History => ({
  slips: slips.filter((slip) => slip.at > now - KEEP_MS),
})
