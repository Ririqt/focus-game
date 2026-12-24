import { changeWork } from './storage'
import { nextCheck } from './work'

// The icon and the replaced id are what Chrome needs; only the two texts matter.
// A notification that fails must not stop the work lock.
const notify = (title: string, message: string) =>
  chrome.notifications
    .create('work', { type: 'basic', iconUrl: 'icon-128.png', title, message })
    .catch(() => {})

// What is due now, at most one thing. After a long sleep that is one question, not a pile.
export const sendNotices = (now: number) =>
  changeWork(async (work) => {
    if (!work) return work
    if (now >= work.endsAt) {
      if (work.told) return work
      await notify('Time is up', `Done with "${work.task}"?`)
      return { ...work, told: true }
    }
    if (work.nextCheckAt === null || now < work.nextCheckAt) return work
    await notify(`Still on "${work.task}"?`, 'If not, this is a good moment to go back.')
    return { ...work, nextCheckAt: nextCheck(now, work.endsAt) }
  })
