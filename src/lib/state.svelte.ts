import { getMeta, setMeta } from './db'
import { loadAudioIndex, setWordVoice } from './audio/audio.svelte'
import { wordVoiceOf, type WordVoice } from './audio/audio-voice'
import { loadCourse } from './course.svelte'
import { loadWordIndex } from './data'
import { loadMomo } from './momo/momo.svelte'
import { pinyinModeOf } from './pinyin/pinyin-mode'
import { loadProgress } from './progress.svelte'
import { refreshStreak, startStreakClock } from './streak.svelte'
import { DEFAULT_TEXT_SIZE, isLargeText, rootFontSize, textSizeOf } from './text-size'
import type { Settings, WordListInfo } from './types'
import { keyboardLayoutOf } from './lesson/ime'
import { podcastRateOf } from './audio/time-stretch'
import { SYNCED_SETTINGS } from './sync/lernstand'
import { changedKeys, SETTINGS_AT_META, stampChanges } from './sync/stamps'

const DEFAULT_SETTINGS: Settings = {
  theme: 'auto',
  autoplay: true,
  voice: 'f',
  toneColors: false,
  pinyin: 'automatisch',
  textSize: DEFAULT_TEXT_SIZE,
  haptics: true,
  cueSounds: true,
  strokeIntro: true,
  zeichenInPath: true,
  keyboard: 'qwertz',
  podcastRate: 1,
  unlockAll: false,
}

/** zuletzt gespeicherte Einstellungen: geänderte, die mit dem Lernstand wandern, bekommen einen Zeitstempel (sync/stamps.ts) */
let lastSaved: Settings | undefined

export const app = $state({
  ready: false,
  settings: { ...DEFAULT_SETTINGS } as Settings,
  /** HSK-Wortlisten (Übersicht) */
  wordLists: [] as WordListInfo[],
})

/** gespeicherte Einstellungen lesen (beim Start und nach einem Abgleich, lib/sync/auto.svelte.ts) */
async function readSettings() {
  // Früher hieß die Pinyin-Einstellung showPinyin (nur an/aus); sie wird zur Stufe (pinyinModeOf). Einen Schalter für
  // Sprechübungen (speak) und einen für Momo (momo) gab es kurz, „Momo jedes Mal zeigen“ (momoAlways) bis 6.12.2026; sie
  // entfallen, damit ein früher gespeichertes „aus“ oder „an“ nicht ohne Schalter hängen bleibt
  const saved = await getMeta<Partial<Settings> & { showPinyin?: boolean; speak?: boolean; momo?: boolean; momoAlways?: boolean }>('settings')
  const { showPinyin: _old, speak: _speak, momo: _momo, momoAlways: _always, ...rest } = saved ?? {}
  app.settings = {
    ...DEFAULT_SETTINGS,
    ...rest,
    pinyin: pinyinModeOf(saved),
    textSize: textSizeOf(rest.textSize),
    voice: wordVoiceOf(rest.voice),
    keyboard: keyboardLayoutOf(rest.keyboard),
    podcastRate: podcastRateOf(rest.podcastRate),
  }
  lastSaved = $state.snapshot(app.settings)
}

/** nach einem Abgleich: Einstellungen neu lesen, eine andere Stimme gleich laden */
export async function reloadSettings() {
  const voice = app.settings.voice
  await readSettings()
  if (app.settings.voice !== voice) await setWordVoice(app.settings.voice)
  applyTheme()
}

export async function initApp() {
  await readSettings()
  // Aussprache lädt im Hintergrund weiter: Ohne Netz soll die App nicht auf sie warten. Die Stimme steht vorher fest,
  // damit der Index der Männerstimme gleich mitkommt
  void setWordVoice(app.settings.voice)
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
  const next = $state.snapshot(app.settings) as Settings
  const changed = changedKeys(lastSaved, next, SYNCED_SETTINGS)
  lastSaved = next
  await setMeta('settings', next)
  await stampChanges(SETTINGS_AT_META, changed)
  applyTheme()
}

/**
 * Stimme der Aussprache wählen (Optionen → Aussprache, Zahnrad in Lektionen). Gilt sofort; das Versprechen endet,
 * wenn die Aufnahmen der Stimme bereitstehen (bei der Männerstimme nach dem Laden ihres Index).
 */
export async function setVoice(voice: WordVoice) {
  app.settings.voice = voice
  await Promise.all([saveSettings(), setWordVoice(voice)])
}

/**
 * Farbschema und Schriftgröße (lib/text-size.ts) am Wurzelelement setzen; data-large-text kennzeichnet Stufen über dem
 * Standard (etwa für Silbentrennung in engen Spalten)
 */
export function applyTheme() {
  const root = document.documentElement
  root.style.fontSize = rootFontSize(app.settings.textSize)
  root.toggleAttribute('data-large-text', isLargeText(app.settings.textSize))
  const t = app.settings.theme
  if (t === 'auto') delete root.dataset.theme
  else root.dataset.theme = t
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim()
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    m.dataset.orig ??= m.content
    m.content = t === 'auto' ? m.dataset.orig : bg
  })
}
