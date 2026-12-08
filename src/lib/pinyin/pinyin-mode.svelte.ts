// Pinyin-Stufe anwenden: Einstellung, geschaffte Lektionen und Lernkartei zusammenführen (Rechenlogik in
// pinyin-mode.ts). Aufrufe in $derived oder im Markup verfolgen alle drei, sodass ein Wechsel der Stufe sofort wirkt.
import { course } from '../course.svelte'
import { AUTO_AFTER_LESSONS, autoStatus, autoStatusShort, pinyinShow, secureWordCount, type PinyinMode, type PinyinShow } from './pinyin-mode'
import { doneLessons, progress } from '../progress.svelte'
import { app, saveSettings } from '../state.svelte'

/** geschaffte neue Lektionen im Pfad (alle Teile) */
export function newLessonsDone(): number {
  const path = course.data?.path ?? []
  const done = doneLessons()
  let n = 0
  for (const l of path) if (l.kind === 'neu' && done.has(l.id)) n++
  return n
}

/** Pinyin über den Wörtern in Übungen und Texten; `missed`: Wörter mit Fehler in der laufenden Runde */
export function currentPinyin(missed?: ReadonlySet<string>): PinyinShow {
  return pinyinShow({ mode: app.settings.pinyin, lessonsDone: newLessonsDone(), item: (id) => progress.items.get(id), missed })
}

/** Stand von „Automatisch“ als kurzer Satz (Optionen) */
export function currentAutoStatus(): string {
  const done = newLessonsDone()
  return autoStatus(done, done < AUTO_AFTER_LESSONS ? 0 : secureWordCount(progress.items.values()))
}

/** Stand von „Automatisch“ in wenigen Worten (Zahnrad-Fenster) */
export function currentAutoStatusShort(): string {
  const done = newLessonsDone()
  return autoStatusShort(done, done < AUTO_AFTER_LESSONS ? 0 : secureWordCount(progress.items.values()))
}

export async function setPinyinMode(mode: PinyinMode) {
  if (app.settings.pinyin === mode) return
  app.settings.pinyin = mode
  await saveSettings()
}
