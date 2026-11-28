// Antworten prüfen. Beim Satzbauen zählt der entstandene Satz, nicht die einzelnen Bausteine: Wer 你 + 好 statt
// 你好 legt, hat denselben Satz gebaut. Weitere richtige Wortstellungen stehen im Satz unter `alt`.
import type { Sentence } from '../content.ts'
import { plainHanzi } from '../sentence.ts'
import type { Word } from '../types.ts'

export function buildIsCorrect(s: Pick<Sentence, 'zh' | 'alt'>, chosen: readonly Pick<Word, 's'>[]): boolean {
  const answer = chosen.map((w) => w.s).join('')
  return [s.zh, ...(s.alt ?? [])].some((t) => plainHanzi(t) === answer)
}
