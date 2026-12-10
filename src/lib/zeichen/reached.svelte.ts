// Bausteine bis zur erreichten Einheit (Seite „Bausteine“ unter „Zeichen üben“, Unterzeile der Kachel „Zeichen üben“ unter „Üben“,
// lib/zeichen/bausteine.ts). Klein und ohne den Zustand von „Zeichen üben“, damit die Seite „Üben“ es laden kann, ohne
// den ganzen Bereich mitzuladen.
import { course } from '../course.svelte'
import { doneLessons, progress } from '../progress.svelte'
import { app } from '../state.svelte'
import { reachedUnits, type BausteinCard } from './bausteine'

/** mit „Alles freischalten“ alle; leer, solange man HSK 2 nicht erreicht hat: Dann gibt es Reiter und Kachel nicht */
export function reachedBausteine(): BausteinCard[] {
  void progress.lessons
  const data = course.data
  if (!data) return []
  if (app.settings.unlockAll) return [...data.bausteinCards]
  const reached = reachedUnits(data.steps, doneLessons(), progress.jump)
  return data.bausteinCards.filter((c) => reached.has(c.unit))
}
