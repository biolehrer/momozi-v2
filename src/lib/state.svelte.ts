import { getMeta, setMeta } from './db'
import { loadAudioIndex } from './audio.svelte'
import { loadWordIndex } from './data'
import { refreshStreak, startStreakClock } from './streak.svelte'
import type { Settings, WordListInfo } from './types'

const DEFAULT_SETTINGS: Settings = { theme: 'auto', autoplay: true, toneColors: false }

export const app = $state({
  ready: false,
  settings: { ...DEFAULT_SETTINGS } as Settings,
  /** HSK-Wortlisten (Übersicht) */
  wordLists: [] as WordListInfo[],
})

export async function initApp() {
  const saved = await getMeta<Partial<Settings>>('settings')
  app.settings = { ...DEFAULT_SETTINGS, ...saved }
  ;[app.wordLists] = await Promise.all([loadWordIndex(), refreshStreak(), loadAudioIndex()])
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
