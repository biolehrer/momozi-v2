// Die vier festen Figuren (docs/figuren-und-szenen.md) als kleine Köpfe im Aufkleber-Stil von Momo (lib/momo/figure.ts):
// heller Rand (nur im dunklen Schema zu sehen), kräftiger Umriss, Flächen mit feiner Kontur, große Augen mit zwei
// Glanzpunkten, Wangenröte. Lena nach dem Entwurf, den der Nutzer am 1.12.2026 gut fand; die anderen drei im selben
// Stil. Sie erscheinen nur zurückhaltend, in den Gesprächen klein neben dem Namen (views/Story.svelte).
// Brustbild in viewBox 120 × 120, von vorn, ruhige Miene. Farben je Figur in PALETTE, als CSS-Variablen gesetzt
// (components/momo/Person.svelte). Reine Rechenlogik ohne DOM.
import { ell } from './figure'

export type PersonId = 'lena' | 'xinyi' | 'haoran' | 'paul'

export const PERSON_IDS: readonly PersonId[] = ['lena', 'xinyi', 'haoran', 'paul']

/** Schlüssel eines Sprechers in den Texten (`speakers`) ist eine der festen Figuren */
export function isPerson(key: string | undefined): key is PersonId {
  return !!key && (PERSON_IDS as readonly string[]).includes(key)
}

/** Farben je Figur, gleich in beiden Farbschemata wie bei Momo */
export interface Palette {
  skin: string
  hair: string
  /** Glanzsträhnen im Haar */
  hairHi: string
  brow: string
  /** Oberteil */
  top: string
  /** zweite Farbe am Oberteil: Streifen, Kragen */
  top2: string
  /** Spange, Haargummi */
  acc: string
}

export const PALETTE: Record<PersonId, Palette> = {
  // Hamburg: halblanges Haar mit Pony und gelber Spange, Ringelshirt
  lena: { skin: '#f7d6bd', hair: '#b77b45', hairHi: '#d49a5f', brow: '#6b4326', top: '#fff8ee', top2: '#34507a', acc: '#f0b93e' },
  // Peking, singt gern: langes schwarzes Haar zum Pferdeschwanz, gerader Pony, roter Haargummi, Pulli in Flieder
  xinyi: { skin: '#f6d5b8', hair: '#2e2523', hairHi: '#5a4842', brow: '#2e2523', top: '#a990c8', top2: '#8a70ad', acc: '#d2463c' },
  // arbeitet in einer Firma: schwarzes Haar mit Mittelscheitel und Vorhang-Pony, hellblaues Hemd mit Kragen
  haoran: { skin: '#f0caa6', hair: '#262020', hairHi: '#4e4240', brow: '#262020', top: '#a9c9e9', top2: '#eef5fc', acc: '#a9c9e9' },
  // Arzt aus München, 35: kurzes dunkelbraunes Haar mit Tolle (deutlich dunkler als Lenas, damit er nicht wie ihr Bruder
  // aussieht), kurzer Bart, grüner Pullover über weißem Kragen
  paul: { skin: '#f5d0b3', hair: '#5e3c25', hairHi: '#7f573a', brow: '#4a2e1c', top: '#4f7d5e', top2: '#fbf7f0', acc: '#4f7d5e' },
}

/** Paletten-Schlüssel als CSS-Variablen (--p-skin, --p-hair, …) */
export function paletteStyle(who: PersonId): string {
  const p = PALETTE[who]
  return `--p-skin:${p.skin};--p-hair:${p.hair};--p-hair-hi:${p.hairHi};--p-brow:${p.brow};--p-top:${p.top};--p-top2:${p.top2};--p-acc:${p.acc}`
}

// ---------- gemeinsame Teile ----------
const FACE = 'M60 29C78 29 89.5 41 89.5 58C89.5 75 77 87 60 87C43 87 30.5 75 30.5 58C30.5 41 42 29 60 29Z'
const BODY_F = 'M60 88C80 88 97 94 103 106C105 110 105 113 104.4 116.5L15.6 116.5C15 113 15 110 17 106C23 94 40 88 60 88Z'
const BODY_M = 'M60 87C82 87 99 93 105 105C107 109 107 113 106.4 116.5L13.6 116.5C13 113 13 109 15 105C21 93 38 87 60 87Z'
const NECK = 'M52.5 78L52.5 92Q60 97 67.5 92L67.5 78Z'
const NECK_SHADE = 'M52.5 82Q60 88 67.5 82L67.5 78L52.5 78Z'
const EARS = [ell(31.6, 62, 4.4, 6), ell(88.4, 62, 4.4, 6)]
const EARS_IN = ['M31.4 58.6Q29.4 62 31.6 65.4', 'M88.6 58.6Q90.6 62 88.4 65.4']
const NOSE = '<path class="feat" d="M59.2 69.4Q60.2 70.6 61.2 69.6"/>'
const MOUTH = '<path class="feat" d="M56.4 74.4Q60 77.4 63.6 74.4"/>'
const BLUSH = (o = 1) => `<path class="blush" style="opacity:${o}" d="${ell(39.6, 71.4, 4.6, 2.6)}"/><path class="blush" style="opacity:${o}" d="${ell(80.4, 71.4, 4.6, 2.6)}"/>`

function eyes(): string {
  return [47.4, 72.6]
    .map(
      (x) =>
        `<path class="eye" d="${ell(x, 62.6, 4.8, 5.9)}"/>` +
        `<path class="hi" d="${ell(x - 1.5, 60.3, 1.85, 1.85)}"/>` +
        `<path class="hi" d="${ell(x + 1.7, 65.1, 0.85, 0.85)}"/>`,
    )
    .join('')
}
const brows = (d: [string, string], cls = 'brow') => d.map((p) => `<path class="${cls}" d="${p}"/>`).join('')
const BROWS_SOFT: [string, string] = ['M42.6 55.4Q47 52.6 51.6 54.4', 'M68.4 54.4Q73 52.6 77.4 55.4']
const BROWS_MAN: [string, string] = ['M42.2 54.8Q47 52.2 51.8 53.6', 'M68.2 53.6Q73 52.2 77.8 54.8']

/** eine Figur: Umrissformen (Rand und Umriss) und die Flächen von hinten nach vorn */
interface Drawing {
  outline: string[]
  fill: (uid: string) => string
  clips?: Record<string, string>
}

// ---------- Lena ----------
const L_HAIR_BACK = 'M60 19C85 19 99 36 99 60C99 75 100 87 104 96C94 100 82 99 75 94L45 94C38 99 26 100 16 96C20 87 21 75 21 60C21 36 35 19 60 19Z'
const L_BANGS =
  'M28.6 64C26.4 40 40 22.6 60 22.6C80 22.6 94.4 38 91.6 64' +
  'C90.2 56 87.6 50 83.4 45.6C83 49.6 81.4 53 78.6 55.4' +
  'C77.6 50.4 74.6 46 70.4 43.4C68.4 47.4 64.8 50.4 59.6 51.6' +
  'C61.2 47.4 61.4 43 60.2 39.4C55 44.4 47.6 47.4 40 48C38.4 53.6 36.6 59 33.6 63.4Z'
const L_STRANDS = ['M50 30Q60 27 70 31', 'M76 33Q83 37 86.6 44']
const L_CLIP = 'M36.6 44.2L45.4 38.6Q47 37.8 47.8 39.4L48.4 40.6Q48.8 42.2 47.2 42.8L38.2 46.6Q36.6 47 36 45.6Q35.6 44.8 36.6 44.2Z'
const L_STRIPES = [96, 104, 112].map((y) => `M10 ${y}H110`)
const COLLAR_ROUND = 'M49.4 89.6Q60 99 70.6 89.6'

const lena: Drawing = {
  outline: [L_HAIR_BACK, BODY_F, FACE, L_BANGS, L_CLIP],
  clips: { body: BODY_F },
  fill: (uid) =>
    `<path class="hair o" d="${L_HAIR_BACK}"/>` +
    `<path class="top o" d="${BODY_F}"/>` +
    L_STRIPES.map((d) => `<path class="stripe" d="${d}" clip-path="url(#${uid}-body)"/>`).join('') +
    `<path class="skin o" d="${NECK}"/><path class="neck" d="${NECK_SHADE}"/>` +
    `<path class="collar" d="${COLLAR_ROUND}"/>` +
    `<path class="skin o" d="${FACE}"/>` +
    BLUSH() +
    brows(BROWS_SOFT) +
    eyes() +
    NOSE +
    MOUTH +
    `<path class="hair o" d="${L_BANGS}"/>` +
    L_STRANDS.map((d) => `<path class="strand" d="${d}"/>`).join('') +
    `<path class="acc o" d="${L_CLIP}"/>`,
}

// ---------- Xinyi ----------
// Pferdeschwanz hoch am Hinterkopf, fällt rechts hinter der Schulter herab
const X_PONY = 'M84 30C96 28 106 37 106 51C106 63 103 72 105 82C106.6 88 110 92 114 95C104 97 96 91 94 82C92 73 95 63 94 54C93.4 47 90 41 85 38Z'
const X_TIE = 'M82.4 31.6Q86.6 28.4 90.6 31.4L88.8 37.6Q85.6 36 83.4 37.4Z'
const X_HAIR_BACK = 'M60 21C80 21 93 36 93 57C93 66 92 73 89.6 78L30.4 78C28 73 27 66 27 57C27 36 40 21 60 21Z'
// gerader Pony, an den Seiten bis unter die Wangen
const X_FRINGE =
  'M29.4 64C27.2 40 41 23.6 60 23.6C79 23.6 92.8 40 90.6 64' +
  'C89.6 70 88.6 74 86.6 77.6C85.4 70 85.2 60 85.6 50.6' +
  'Q79.6 52.4 73 51Q66.6 52.6 60 51.2Q53.4 52.6 47 51Q40.4 52.4 34.4 50.6' +
  'C34.8 60 34.6 70 33.4 77.6C31.4 74 30.4 70 29.4 64Z'
const X_STRANDS = ['M48 29.4Q58 26.4 68 28.6', 'M74 31Q81 34.6 85.4 41']
const X_COLLAR = 'M48.6 89.4Q60 98.6 71.4 89.4'
const X_RIB = 'M46 90.4Q60 101.6 74 90.4'

const xinyi: Drawing = {
  outline: [X_PONY, X_HAIR_BACK, BODY_F, FACE, X_FRINGE, X_TIE],
  fill: () =>
    `<path class="hair o" d="${X_PONY}"/>` +
    `<path class="strand" d="M100 46Q100.6 60 98.6 72"/>` +
    `<path class="hair o" d="${X_HAIR_BACK}"/>` +
    `<path class="top o" d="${BODY_F}"/>` +
    `<path class="skin o" d="${NECK}"/><path class="neck" d="${NECK_SHADE}"/>` +
    `<path class="rib" d="${X_RIB}"/>` +
    `<path class="collar" d="${X_COLLAR}"/>` +
    `<path class="skin o" d="${FACE}"/>` +
    BLUSH() +
    brows(BROWS_SOFT) +
    eyes() +
    NOSE +
    MOUTH +
    `<path class="hair o" d="${X_FRINGE}"/>` +
    X_STRANDS.map((d) => `<path class="strand" d="${d}"/>`).join('') +
    `<path class="acc o" d="${X_TIE}"/>`,
}

// ---------- Haarschnitte der Männer (Paul, Haoran) ----------
// Tolle vorn, Scheitel links, die Ohren frei
const QUIFF =
  'M31.2 58C28.4 38 39 22.6 55 20.4C57.6 15.4 64.4 13 71.6 15C69.4 16.2 68.4 17.8 68.4 19.8' +
  'C83 22.4 92.6 36 88.8 58C88 52 86.4 47.4 83.6 44.2C78.6 46 72.6 45.6 67.4 42.4' +
  'C62 46.2 53.4 47.6 45.6 46.2C42 47.4 38.6 50 36.6 53.4C35.4 50.4 35 47.6 35.6 45C33 48.4 31.8 52.6 31.2 58Z'
const QUIFF_STRANDS = ['M50 27Q57.4 23 66 24.4', 'M73 27.4Q81 30.6 85 37.6']
// Mittelscheitel mit längerem Pony, der wie ein Vorhang zu beiden Seiten fällt und in Spitzen über den Brauen endet
// (中分, bei jungen Männern in China verbreitet); oben voll, die Seiten kurz, die Ohren frei
const MIDDLE_PART =
  'M31 58C27 38 35 21.4 50.4 18.6Q56.4 17.6 60 20.8Q63.6 17.6 69.6 18.6C85 21.4 93 38 89 58C88.4 54 87.4 51.2 85.6 49' +
  'C83.6 51 81.4 52.4 79.6 53.4C73 51.4 64 46.4 61 37.4L60 35.2L59 37.4' +
  'C56 46.4 47 51.4 40.4 53.4C38.6 52.4 36.4 51 34.4 49C32.6 51.2 31.6 54 31 58Z'
const MIDDLE_PART_STRANDS = ['M56.4 24.8Q48 27.6 42.6 36.4', 'M63.6 24.8Q72 27.6 77.4 36.4']

// ---------- Haoran ----------
// schwarzes Haar mit Mittelscheitel und Vorhang-Pony (Wunsch des Nutzers am 1.12.), hellblaues Hemd
const H_SHIRT_COLLAR = 'M49.8 87.4L60 97.4L70.2 87.4L74.4 92.2L66.6 101.2L60 97.4L53.4 101.2L45.6 92.2Z'
const H_PLACKET = 'M60 97.4V116.5'
const H_BUTTONS = [ell(60, 105, 1.3, 1.3), ell(60, 113, 1.3, 1.3)]

const haoran: Drawing = {
  outline: [...EARS, BODY_M, FACE, MIDDLE_PART],
  fill: () =>
    `<path class="top o" d="${BODY_M}"/>` +
    `<path class="placket" d="${H_PLACKET}"/>` +
    H_BUTTONS.map((d) => `<path class="button" d="${d}"/>`).join('') +
    `<path class="skin o" d="${NECK}"/><path class="neck" d="${NECK_SHADE}"/>` +
    `<path class="top o" d="${H_SHIRT_COLLAR}"/>` +
    EARS.map((d) => `<path class="skin o" d="${d}"/>`).join('') +
    EARS_IN.map((d) => `<path class="ear-in" d="${d}"/>`).join('') +
    `<path class="skin o" d="${FACE}"/>` +
    BLUSH(0.7) +
    brows(BROWS_MAN, 'brow man') +
    eyes() +
    NOSE +
    MOUTH +
    `<path class="hair o" d="${MIDDLE_PART}"/>` +
    MIDDLE_PART_STRANDS.map((d) => `<path class="strand" d="${d}"/>`).join(''),
}

// ---------- Paul ----------
// kurzes braunes Haar mit Tolle; kurzer Bart entlang des Kinns, der Mund bleibt frei
const P_BEARD =
  'M30.8 62C31.6 77.4 43.6 88.6 60 88.6C76.4 88.6 88.4 77.4 89.2 62' +
  'C87.4 70.4 83.4 76 77.6 78.4C72.6 80.4 67.6 79.4 64 80.6Q60 82.2 56 80.6C52.4 79.4 47.4 80.4 42.4 78.4C36.6 76 32.6 70.4 30.8 62Z'
const P_SWEATER_NECK = 'M47 88.6Q60 101 73 88.6'
const P_COLLAR = 'M51.2 89.6L60 98.4L68.8 89.6L72 93.4L66.4 99.6L60 98.4L53.6 99.6L48 93.4Z'

const paul: Drawing = {
  outline: [...EARS, BODY_M, FACE, P_BEARD, QUIFF],
  fill: () =>
    `<path class="top o" d="${BODY_M}"/>` +
    `<path class="rib" d="${P_SWEATER_NECK}"/>` +
    `<path class="skin o" d="${NECK}"/><path class="neck" d="${NECK_SHADE}"/>` +
    `<path class="top2 o" d="${P_COLLAR}"/>` +
    EARS.map((d) => `<path class="skin o" d="${d}"/>`).join('') +
    EARS_IN.map((d) => `<path class="ear-in" d="${d}"/>`).join('') +
    `<path class="skin o" d="${FACE}"/>` +
    BLUSH(0.6) +
    `<path class="beard o" d="${P_BEARD}"/>` +
    brows(BROWS_MAN, 'brow man') +
    eyes() +
    NOSE +
    MOUTH +
    `<path class="hair o" d="${QUIFF}"/>` +
    QUIFF_STRANDS.map((d) => `<path class="strand" d="${d}"/>`).join(''),
}

const DRAWINGS: Record<PersonId, Drawing> = { lena, xinyi, haoran, paul }

/** Umriss-Formen je Figur (für Tests: die Figur bleibt im Bild) */
export function personOutline(who: PersonId): readonly string[] {
  return DRAWINGS[who].outline
}

/** Kopf einer Figur als SVG-Text; `uid`: eindeutige ID auf der Seite (Buchstaben, Ziffern, Bindestrich) */
export function personSvg(who: PersonId, uid: string): string {
  const d = DRAWINGS[who]
  const clips = Object.entries(d.clips ?? {})
    .map(([name, p]) => `<clipPath id="${uid}-${name}"><path d="${p}"/></clipPath>`)
    .join('')
  const sil = (cls: string) => d.outline.map((p) => `<path class="${cls}" d="${p}"/>`).join('')
  return (
    `<svg class="m2 person person-${who}" viewBox="0 0 120 120" aria-hidden="true" focusable="false">` +
    (clips ? `<defs>${clips}</defs>` : '') +
    `<g class="rim-layer">${sil('rim')}</g>` +
    `<g class="sil-layer">${sil('sil')}</g>` +
    `<g class="fill-layer">${d.fill(uid)}</g>` +
    `</svg>`
  )
}
