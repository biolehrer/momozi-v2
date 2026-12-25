// Beispielsätze zu einem Wort mit dem Kurs und dem Lernstand dieses Geräts (Logik: lib/word-examples.ts)
import { course } from './course.svelte'
import { partsDoneOf } from './progress.svelte'
import { app } from './state.svelte'
import { exampleSource, type ExampleSource } from './word-examples'

/** Die Quelle für wordExamples mit dem aktuellen Lernstand; im Testmodus „Alle Lektionen freischalten“ gilt alles als gelernt */
export function courseExamples(): ExampleSource | undefined {
  const data = course.data
  if (!data) return undefined
  return exampleSource(
    {
      path: data.path,
      sentences: data.sentences,
      grammar: data.grammar,
      practice: data.practice,
      senses: data.usage.senses,
      sentenceOrder: data.sentenceOrder,
      names: data.names,
    },
    partsDoneOf,
    !!app.settings.unlockAll,
  )
}
