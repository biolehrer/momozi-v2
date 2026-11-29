// Ein gesprochenes Wort prüfen (ein oder zwei Silben): Ton jeder Silbe, grober Laut (Einsilber), Behauchung am
// Wortanfang und – nur als Hinweis – die Länge einer neutralen zweiten Silbe. Ohne KI, ohne Netz, reine
// Rechenlogik: gedacht für den Versuch „Sprechen“ und für Sprechübungen in den Lektionen.
//
// Grundsatz: lieber durchlassen als frustrieren. Jede Prüfung urteilt nur, wo sie an echten Aufnahmen kaum richtige
// Aussprache ablehnt (Messungen: scripts/speech/eval-tones.ts, eval-sounds.ts).
import { checkAspiration } from './onset.ts'
import { trackPitch, type PitchTrack } from './pitch.ts'
import { checkSound, type Features, type SoundCheck, type Template } from './sound.ts'
import {
  acceptTone,
  checkSyllable,
  checkTwoSyllables,
  clearTone,
  movement,
  spokenTones,
  type Movement,
  type Tone,
  type WordCheck as TwoSyllableCheck,
} from './tone-check.ts'

export interface SyllableVerdict {
  /** Zielton (5 = neutral, wird nicht bewertet) */
  target: Tone | 5
  /** gemessen am ehesten */
  heard?: Tone
  /** `heard` ist eindeutig (nur dann nennt die App den Ton) */
  clear?: boolean
  /** was die Stimme gemacht hat */
  movement?: Movement
  /** Ton passt (undefined: nicht bewertet) */
  ok?: boolean
  /** wie gut der Zielton passt (0–1, undefined: nicht bewertet) */
  fit?: number
  /** Messpunkte der Silbe */
  region: [number, number]
  /** Kurve in Halbtönen (Einsilber: relativ zur Silbe, Zweisilber: relativ zum Wort) */
  contour: number[]
}

export interface WordCheck {
  /** 'ok' | 'silent' (keine Stimme) | 'short' (zu kurz für den Ton) | 'unsupported' (mehr als zwei Silben) */
  status: 'ok' | 'silent' | 'short' | 'unsupported'
  /** je Silbe */
  syllables: SyllableVerdict[]
  /** grober Lautvergleich (nur Einsilber und nur mit Vorlagen) */
  sound?: SoundCheck
  /** Behauchung am Wortanfang (nur bei p, t, k, q, c, ch) */
  aspiration?: 'ok' | 'weak'
  /** neutrale zweite Silbe deutlich länger als die erste – nur ein Hinweis, kein Fehler */
  neutralTooLong?: boolean
  /** Gesamturteil: Ton jeder bewerteten Silbe passt, der Laut ist nicht grob falsch, der Hauch nicht zu schwach */
  ok: boolean
}

/**
 * Ab diesem Verhältnis (zweite zu erster Silbe) gilt eine neutrale zweite Silbe als zu lang. In echten Aufnahmen ist
 * sie im Mittel knapp halb so lang wie die erste; länger als das 1,2-Fache sind 4 % der neutralen Silben, aber 27 %
 * der Silben mit vollem Ton. Deshalb nur ein Hinweis.
 */
export const NEUTRAL_MAX_RATIO = 1.2

/**
 * Weitere Silbengrenzen (Anteil am Wort), wenn die gefundene Grenze die Zieltöne nicht annimmt. Geht ein Nasal oder l
 * in die nächste Silbe über (中文, 东南), fehlt die Lücke zwischen den Silben, und die leiseste Stelle liegt oft schon im
 * tiefen Anfang der zweiten Silbe: Dann fällt die erste scheinbar ab und klingt wie ein 4. Ton. Gemessen an 3.277
 * echten Zweisilbern (scripts/speech/eval-tones.ts --syllables 2): Die erste Silbe wird dadurch nur noch in 2 % statt
 * 7 % der Fälle zu Unrecht abgelehnt, ein falscher Ton auf der ersten Silbe fällt weiter in 92 % statt 96 % auf.
 */
export const ALT_SPLITS: readonly number[] = [0.45, 0.55]

/**
 * Zweisilber messen und dabei die Silbengrenze wählen, die die Zieltöne am besten annimmt (die erste Silbe zählt mehr,
 * darauf beruht das Urteil in den Lektionen). Ohne passende Ausweichgrenze bleibt die gefundene.
 */
export function measureTwoSyllables(track: PitchTrack, tones: readonly (Tone | 5)[]): TwoSyllableCheck {
  const fit = (w: TwoSyllableCheck) =>
    w.status !== 'ok' ? -1 : w.syllables!.reduce((n, s, i) => n + (tones[i] === 5 || acceptTone(s.scores, tones[i] as Tone) ? (i === 0 ? 2 : 1) : 0), 0)
  let best = checkTwoSyllables(track)
  if (best.status !== 'ok') return best
  let score = fit(best)
  for (const at of ALT_SPLITS) {
    if (score === 3) break
    const alt = checkTwoSyllables(track, at)
    const f = fit(alt)
    if (f > score) [best, score] = [alt, f]
  }
  return best
}

/** gesprochene Töne eines Wortschlüssels ("好|hao3", "你好|ni3 hao3"; 你好 → 2, 3) */
export function tonesOfKey(key: string): (Tone | 5)[] {
  return spokenTones(key.split('|')[1] ?? '')
}

/** Silben eines Wortschlüssels ohne Ton ("你好|ni3 hao3" → ni, hao) */
export const syllablesOfKey = (key: string): string[] =>
  (key.split('|')[1] ?? '')
    .trim()
    .split(/\s+/)
    .map((s) => s.replace(/[0-5]$/, ''))

export interface WordCheckOptions {
  /** schon gemessene Tonhöhe der Aufnahme */
  track?: PitchTrack
  /** Vorlagen für den Lautvergleich (public/data/speech/silben.json); ohne sie wird der Laut nicht geprüft */
  templates?: readonly Template[]
  /** Klangbild der Vorlage dieses Worts (zählt beim Lautvergleich wie eine weitere Vorlage) */
  reference?: Features | null
}

/** Aufnahme eines Worts prüfen. `key`: Wortschlüssel mit Pinyin in Zahlenschreibweise, z. B. "好|hao3" */
export function checkWord(samples: Float32Array, sampleRate: number, key: string, options: WordCheckOptions = {}): WordCheck {
  const tones = tonesOfKey(key)
  const sylls = syllablesOfKey(key)
  if (tones.length < 1 || tones.length > 2) return { status: 'unsupported', syllables: [], ok: false }
  const track = options.track ?? trackPitch(samples, sampleRate)
  let syllables: SyllableVerdict[]
  if (tones.length === 1) {
    const r = checkSyllable(track)
    if (r.status !== 'ok') return { status: r.status, syllables: [], ok: false }
    const target = tones[0]
    syllables = [
      {
        target,
        heard: r.best,
        clear: clearTone(r.scores!),
        movement: movement(r.contour!),
        ok: target === 5 ? undefined : acceptTone(r.scores!, target),
        fit: target === 5 ? undefined : r.scores![target],
        region: r.region!,
        contour: r.contour!,
      },
    ]
  } else {
    const r = measureTwoSyllables(track, tones)
    if (r.status !== 'ok') return { status: r.status, syllables: [], ok: false }
    syllables = r.syllables!.map((s, i) => {
      const target = tones[i] ?? 5
      return {
        target,
        heard: target === 5 ? undefined : s.best,
        clear: target === 5 ? undefined : clearTone(s.scores),
        movement: movement(s.contour),
        ok: target === 5 ? undefined : acceptTone(s.scores, target),
        fit: target === 5 ? undefined : s.scores[target],
        region: s.region,
        contour: s.contour,
      }
    })
  }
  const sound = tones.length === 1 && options.templates?.length ? checkSound(samples, sampleRate, sylls[0], options.templates, options.reference) : undefined
  const aspiration = checkAspiration(track, syllables[0].region[0], sylls[0])
  let neutralTooLong: boolean | undefined
  if (tones.length === 2 && tones[1] === 5) {
    const [[a1, b1], [a2, b2]] = syllables.map((s) => s.region)
    neutralTooLong = (b2 - a2) / Math.max(1, b1 - a1) > NEUTRAL_MAX_RATIO
  }
  const ok = syllables.every((s) => s.ok !== false) && sound?.verdict !== 'wrong' && aspiration !== 'weak'
  return { status: 'ok', syllables, sound, aspiration, neutralTooLong, ok }
}

/**
 * Grenzfall bei Einsilbern: Ton und Laut sind beide nur knapp angenommen. Jede Prüfung allein lässt Grenzfälle durch
 * (lieber durchlassen als frustrieren), zusammen sprechen sie aber gegen das Wort: Ein ganz anderes Wort im falschen
 * Ton („ban“ im 1. Ton statt wǒ) lag bei tiefen Stimmen oft bei beiden knapp unter der Grenze. Ton knapp: Der Zielton
 * passt schlechter als `TONE_SURE` (richtig gesprochen meist über 0,8). Laut knapp: Eine grob andere Silbe liegt um
 * mehr als `SOUND_SURE` näher. Gemessen an 512 Einsilbern einer echten Sprecherin, auch tiefer gestellt und mit
 * Handy-Klang (scripts/speech/eval-lesson.ts): Ein ganz anderes Wort im falschen Ton besteht statt in 0,4–1,0 % nur
 * noch in 0,3–0,6 % der Fälle; richtige Aussprache fällt dafür um 0,4–0,8 Prozentpunkte öfter durch.
 */
export const TONE_SURE = 0.5
export const SOUND_SURE = 3

export function borderline(c: WordCheck): boolean {
  const s = c.syllables[0]
  if (c.status !== 'ok' || c.syllables.length !== 1 || s?.ok !== true || s.fit === undefined) return false
  return c.sound?.verdict === 'ok' && s.fit < TONE_SURE && c.sound.margin > SOUND_SURE
}

/**
 * Urteil für Sprechübungen in Lektionen. Bei Zweisilbern nachsichtiger als `ok`: Es zählt nur die erste Silbe, weil die
 * Messung die zweite an echten Aufnahmen zu oft verkennt (3. und 2. Ton am Wortende). Laut und Hauch zählen wie bei
 * `ok`. Bei Einsilbern fällt zusätzlich der Grenzfall durch (`borderline`).
 */
export function lessonOk(c: WordCheck): boolean {
  if (c.status !== 'ok') return false
  return c.syllables[0]?.ok !== false && c.sound?.verdict !== 'wrong' && c.aspiration !== 'weak' && !borderline(c)
}
