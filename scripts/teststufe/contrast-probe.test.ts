// Die Gegenüberstellung „把 oder 被?“ der Probe-Einheit HSK 3 (scripts/teststufe/hsk3/) durch die echte Rundenplanung:
// Lektion, Training, Test der Einheit, Meisterprüfung und Üben → Grammatik bringen ihre Übungen.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildPath, type GrammarFile, type LessonFile, type SentenceFile } from '../../src/lib/content.ts'
import { learnedContent } from '../../src/lib/grammar.ts'
import { itemsOf, type Exercise } from '../../src/lib/lesson/exercises.ts'
import { planForGrammar, planForLesson, planForMastery, planForTraining, type CourseIndex } from '../../src/lib/lesson/setup.ts'
import type { Word, WordList } from '../../src/lib/types.ts'
import { wordKey } from '../../src/lib/types.ts'

const ROOT = path.resolve(import.meta.dirname, '../..')
const read = <T>(file: string): T => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')) as T
const DIR = 'scripts/teststufe/hsk3'

const words = new Map<string, Word>()
for (const level of [1, 2, 3]) for (const w of read<WordList>(`public/data/words/hsk${level}.json`).words) words.set(wordKey(w), w)
const lessons = read<LessonFile>(`${DIR}/lessons.json`)
const course: CourseIndex = {
  path: buildPath([lessons]),
  words,
  sentences: new Map(read<SentenceFile>(`${DIR}/sentences.json`).sentences.map((s) => [s.id, s])),
  grammar: new Map(read<GrammarFile>(`${DIR}/grammar.json`).grammar.map((g) => [g.id, g])),
  levelWords: new Map([[3, [...words.keys()]]]),
}
const audio = { word: () => true, sentence: () => true }
const at = (id: string) => course.path.findIndex((l) => l.id === id)
const contrasts = (plan: Exercise[]) => plan.filter((e) => e.kind === 'fits' || e.kind === 'reshape')
const NOW = new Date('2026-12-12T10:00:00').getTime()

describe('Gegenüberstellung in der Probe HSK 3', () => {
  it('in der Lektion: Karte, danach alle ihre Übungen', () => {
    for (const seed of [1, 2, 3]) {
      const plan = planForLesson(course, at('p3-l05'), [], NOW, audio, seed)
      const card = plan.findIndex((e) => e.kind === 'grammar' && e.id === 'p3-g03')
      expect(card).toBeGreaterThanOrEqual(0)
      const own = contrasts(plan)
      expect(own.map((e) => e.kind)).toEqual(['fits', 'fits', 'reshape', 'reshape'])
      expect(plan.indexOf(own[0])).toBeGreaterThan(card)
      // Umformen 把 → 被: 把 liegt als Falle bei den Bausteinen
      for (const e of own) if (e.kind === 'reshape') expect(e.tiles).toContain('把|ba3')
    }
  })

  it('kommt wieder im Training, im Test der Einheit und in der Meisterprüfung', () => {
    for (const seed of [1, 2, 3]) {
      expect(contrasts(planForTraining(course, course.path.slice(at('p3-l04'), at('p3-tr02')), audio, seed)).length).toBeGreaterThan(0)
      expect(contrasts(planForLesson(course, at('p3-l06'), [], NOW, audio, seed)).length).toBeGreaterThan(0)
      expect(contrasts(planForMastery(course, 'p3-u02', [], audio, seed)).length).toBeGreaterThan(0)
    }
  })

  it('vor ihrer Lektion nicht im Training', () => {
    expect(contrasts(planForTraining(course, course.path.slice(at('p3-tr01') + 1, at('p3-l05')), audio, 1))).toEqual([])
  })

  it('unter Üben → Grammatik: alle Übungen, erst „Welcher Satz passt?“, dann „Umformen“; sie zählen für die Sätze', () => {
    const learned = learnedContent(course.path, () => 9)
    const plan = planForGrammar(course, 'p3-g03', learned, audio, 4)
    expect(plan.map((e) => e.kind)).toEqual(['fits', 'fits', 'reshape', 'reshape'])
    expect(new Set(plan.flatMap(itemsOf))).toEqual(new Set(['s:p3-l05-s02', 's:p3-l05-s03', 's:p3-l04-s02']))
  })
})
