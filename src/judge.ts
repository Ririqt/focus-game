import { askAi } from './ai'
import type { Video } from './video'

export interface Verdict {
  related: boolean
  by: 'ai' | 'words'
}

// Words that say nothing about a subject, the verbs of studying included.
const EMPTY = new Set(
  `a about all an and are as at be by can do finish for from get go how i in into is it learn make
  me more my new no notes of on or our out read review so some study task that the then this to up
  use video watch we what when why with work write you your`.split(/\s+/),
)

// "Volcanoes" and "volcano" come out the same. Rough, but so is this whole match.
function subjects(text: string) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const telling = words.filter((word) => word.length > 1 && !EMPTY.has(word))
  return new Set(telling.map((word) => word.replace(/e?s$/, '').slice(0, 6)))
}

// The reason is left out: whoever asks also writes it.
function matchWords(task: string, { title, channel, description }: Video) {
  const wanted = [...subjects(task)]
  const inName = subjects(`${title} ${channel}`)
  const inText = subjects(description)
  return (
    wanted.some((word) => inName.has(word)) || wanted.filter((word) => inText.has(word)).length > 1
  )
}

export async function judge(task: string, reason: string, video: Video): Promise<Verdict> {
  const related = await askAi(task, reason, video)
  if (related !== undefined) return { related, by: 'ai' }
  return { related: matchWords(task, video), by: 'words' }
}
