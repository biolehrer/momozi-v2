// Bereich für echtes Material unter „Üben“: kurze Clips (etwa 20–60 Sekunden) mit echten Sprechern, kein KI-Material.
// Stand: Gerüst ohne Inhalte, der Bereich ruht. Unter „Üben“ steht vorerst keine Kachel; erreichbar sind die Übersicht
// (views/clips/ClipsHome.svelte, #/clips) und ein Beispiel-Ablauf mit Platzhaltern (views/clips/ClipExample.svelte,
// #/clips/beispiel) nur über ihre Adresse. Zum Wiederaufnehmen die Kachel in views/PracticeHub.svelte ergänzen.
//
// Der Name ist ein Vorschlag und steht nur hier, damit eine Umbenennung eine Zeile bleibt (die Adressen heißen
// neutral #/clips).
//
// Material: Frei nutzbares natürliches Material gibt es kaum unterhalb von HSK 5. Vorgesehen ist darum, Videos der
// Kanäle zu verlinken statt einzubetten: Die App öffnet das Video bei der Plattform, lädt selbst nichts von dort und
// kopiert nichts. Nie Kopien geschützter Videos. Datenmodell und Inhaltsprüfung (scripts/check-content.ts) kommen mit
// dem ersten Clip.

export const CLIPS_NAME = 'O-Ton'
export const CLIPS_TAGLINE = 'Echte Sprecher in kurzen Clips'

export type ClipStepId = 'start' | 'watch' | 'listen' | 'read' | 'done'

export interface ClipStep {
  id: ClipStepId
  /** Überschrift der Seite */
  title: string
  /** was auf dieser Seite passiert (im Beispiel-Ablauf statt des Inhalts) */
  text: string
}

/**
 * Ablauf eines Clips, zusammen etwa 5–7 Minuten. Jeder Schritt ist eine Seite mit einer Hauptaktion: erst grob
 * verstehen, dann in kurzen Abschnitten genau hinhören, erst danach mit Text. So bleibt das Hören vorn, wie bei den
 * Geschichten, wo die ganze Übersetzung auch erst nach den Fragen kommt.
 */
export const CLIP_STEPS: readonly ClipStep[] = [
  {
    id: 'start',
    title: 'Worum es geht',
    text: 'Ein Satz zur Szene, dazu zwei oder drei Wörter, die man vorher braucht. Quelle und Lizenz stehen dabei.',
  },
  {
    id: 'watch',
    title: 'Ansehen',
    text: 'Den ganzen Clip einmal ohne Text ansehen, dann eine Frage zum Groben.',
  },
  {
    id: 'listen',
    title: 'Genau hinhören',
    text: 'Der Clip in zwei bis vier kurzen Abschnitten, je Abschnitt eine Aufgabe. Wiederholen und langsamer abspielen geht jederzeit.',
  },
  {
    id: 'read',
    title: 'Mitlesen',
    text: 'Noch einmal ansehen, jetzt mit Zeichen und Pinyin. Einzelne Wörter lassen sich antippen, die ganze Übersetzung kommt am Ende.',
  },
  {
    id: 'done',
    title: 'Geschafft',
    text: 'XP wie für ein Training. Die Wörter aus dem Clip kommen in die Wiederholung.',
  },
]
