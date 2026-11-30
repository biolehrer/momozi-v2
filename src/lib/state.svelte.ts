import { getMeta, setMeta } from './db'
import { loadAudioIndex } from './audio.svelte'
import { loadCourse } from './course.svelte'
import { loadWordIndex } from './data'
import { loadMomo } from './momo/momo.svelte'
import { pinyinModeOf } from './pinyin-mode'
import { loadProgress } from './progress.svelte'
import { refreshStreak, startStreakClock } from './streak.svelte'
import type { Settings, WordListInfo } from './types'

const DEFAULT_SETTINGS: Settings = {
  theme: 'auto',
  autoplay: true,
  toneColors: false,
  pinyin: 'automatisch',
  unlockAll: false,
  momoAlways: false,
}

export const app = $state({
  ready: false,
  settings: { ...DEFAULT_SETTINGS } as Settings,
  /** HSK-Wortlisten (Übersicht) */
  wordLists: [] as WordListInfo[],
})

export async function initApp() {
  // Früher hieß die Pinyin-Einstellung showPinyin (nur an/aus); sie wird zur Stufe (pinyinModeOf). Einen Schalter für
  // Sprechübungen (speak) und einen für Momo (momo) gab es kurz; sie entfallen, damit ein früher gespeichertes „aus“
  // nicht ohne Schalter hängen bleibt
  const saved = await getMeta<Partial<Settings> & { showPinyin?: boolean; speak?: boolean; momo?: boolean }>('settings')
  const { showPinyin: _old, speak: _speak, momo: _momo, ...rest } = saved ?? {}
  app.settings = { ...DEFAULT_SETTINGS, ...rest, pinyin: pinyinModeOf(saved) }
  // Aussprache lädt im Hintergrund weiter: Ohne Netz soll die App nicht auf sie warten
  void loadAudioIndex()
  ;[app.wordLists] = await Promise.all([loadWordIndex(), refreshStreak(), loadProgress(), loadMomo()])
  await loadCourse(app.wordLists)
  startStreakClock()
  applyTheme()
  app.ready = true
  // Browser bitten, die Daten nicht automatisch zu löschen
  navigator.storage?.persist?.().catch(() => {})
}

export async function saveSettings() {
  await setMeta('settings', $state.snapshot(app.settings))
  applyTheme()
}

export function applyTheme() {
  const root = document.documentElement
  const t = app.settings.theme
  if (t === 'auto') delete root.dataset.theme
  else root.dataset.theme = t
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim()
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    m.dataset.orig ??= m.content
    m.content = t === 'auto' ? m.dataset.orig : bg
  })
}
