import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MOUTH_SKETCHES, sketchSlides } from '../../src/lib/pinyin/pinyin-course'
import { checkPinyin } from './pinyin-rules'

const TODAY = '2026-12-07'
const real = () => JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../content/pinyin.json'), 'utf8'))

/** Probleme der echten Datei nach einer Änderung */
function problemsAfter(change: (d: ReturnType<typeof real>) => void): string[] {
  const d = real()
  change(d)
  return checkPinyin('pinyin.json', d, TODAY).problems
}

describe('checkPinyin', () => {
  it('lässt die echte Datei durch', () => {
    expect(checkPinyin('pinyin.json', real(), TODAY).problems).toEqual([])
  })

  it('lässt nur gezeichnete Mundskizzen zu, jede in einer Etappe, mit Bild', () => {
    expect(problemsAfter((d) => (d.sketches[0].id = 'xyz')).join()).toMatch(/eine der Skizzen/)
    expect(problemsAfter((d) => d.sketches.push({ ...d.sketches[0] })).join()).toMatch(/doppelt/)
    expect(problemsAfter((d) => (d.units[0].stages[0].sketches = ['gibtsnicht'])).join()).toMatch(/steht nicht unter/)
    expect(problemsAfter((d) => delete d.units[0].stages[0].sketches).join()).toMatch(/kommt in keiner Etappe vor/)
    expect(problemsAfter((d) => (d.sketches[0].text = 'Bei b bleibt es ruhig.')).join()).toMatch(/nicht ausgezeichnet: b/)
    const pub = path.resolve(import.meta.dirname, '../../public')
    for (const id of MOUTH_SKETCHES) {
      for (const { url } of sketchSlides([{ id, title: '', text: '' }])) expect(fs.existsSync(pub + url), url).toBe(true)
    }
  })

  it('verlangt einen Prüfvermerk', () => {
    expect(problemsAfter((d) => delete d.reviewed).join()).toMatch(/Prüfvermerk/)
  })

  it('lässt nur Silben der Tabelle mit Ton 1 bis 4 zu', () => {
    expect(problemsAfter((d) => (d.units[0].stages[0].sounds[0].examples = ['ba5'])).join()).toMatch(/keine Silbe der Tabelle/)
    expect(problemsAfter((d) => (d.units[0].stages[0].listen[0] = ['bai2', 'fiao2'])).join()).toMatch(/keine Silbe der Tabelle/)
    expect(problemsAfter((d) => (d.units[0].stages[0].listen[0] = ['bai2', 'jv2'])).join()).toMatch(/keine Silbe der Tabelle/)
  })

  it('verlangt Hörgruppen im selben Ton, die sich nur im geübten Laut unterscheiden', () => {
    expect(problemsAfter((d) => (d.units[0].stages[0].listen[0] = ['bai2', 'pai3'])).join()).toMatch(/verschiedenen Tönen/)
    // Anlaut-Etappe: gleicher Auslaut
    expect(problemsAfter((d) => (d.units[0].stages[0].listen[0] = ['bai2', 'pao2'])).join()).toMatch(/denselben Auslaut/)
    // Auslaut-Etappe: gleicher Anlaut
    expect(problemsAfter((d) => (d.units[1].stages[0].listen[0] = ['mai3', 'bei3'])).join()).toMatch(/denselben Anlaut/)
    expect(problemsAfter((d) => (d.units[1].stages[0].listen[0] = ['mai3'])).join()).toMatch(/zwei bis vier/)
  })

  it('prüft, dass Beispiele den erklärten Laut enthalten', () => {
    expect(problemsAfter((d) => (d.units[0].stages[0].sounds[0].examples = ['pa4'])).join()).toMatch(/enthält den Laut „b“ nicht/)
    const ei = (d: ReturnType<typeof real>) => d.units[1].stages[0].sounds.find((x: { sound: string }) => x.sound === 'ei')
    expect(problemsAfter((d) => (ei(d).examples = ['mai3'])).join()).toMatch(/enthält den Laut „ei“ nicht/)
  })

  it('lässt als falsche Schreibweise keine gültige Silbe zu', () => {
    const spell = (d: ReturnType<typeof real>) => d.units[2].stages[0].spell
    expect(problemsAfter((d) => (spell(d)[0] = { say: 'ju3', wrong: ['zu3'] })).join()).toMatch(/gültige Silbe/)
    expect(problemsAfter((d) => (spell(d)[0] = { say: 'ju3', wrong: ['jv4'] })).join()).toMatch(/anderen Ton/)
  })

  it('verlangt, dass alle Anlaute und Auslaute der Tabelle erklärt werden', () => {
    expect(problemsAfter((d) => d.units[0].stages.splice(1, 1)).join()).toMatch(/Anlaut „j“ wird in keiner/)
    const dropOng = (d: ReturnType<typeof real>) => {
      for (const st of d.units[1].stages) st.sounds = st.sounds.filter((x: { sound: string }) => x.sound !== 'ong')
    }
    expect(problemsAfter(dropOng).join()).toMatch(/Auslaut „ong“ wird in keiner/)
  })

  it('findet doppelte Etappen und unbekannte Felder', () => {
    expect(problemsAfter((d) => (d.units[0].stages[1].id = d.units[0].stages[0].id)).join()).toMatch(/doppelt/)
    expect(problemsAfter((d) => (d.units[0].stages[0].extra = 1)).join()).toMatch(/unbekanntes Feld/)
  })

  it('hält die Texte knapp, Genaueres steht in more', () => {
    const long = 'Stimmlos und ohne Luftstoß, für deutsche Ohren zwischen „[b]“ und „[p]“.'
    expect(problemsAfter((d) => (d.units[0].stages[0].sounds[0].text = long)).join()).toMatch(/länger als 45 Zeichen/)
    expect(problemsAfter((d) => (d.units[0].stages[0].sounds[0].more = long))).toEqual([])
    expect(problemsAfter((d) => (d.units[0].stages[0].sounds[0].more = 3)).join()).toMatch(/more ist kein Text/)
    expect(problemsAfter((d) => (d.units[0].stages[0].goal = `${long} ${long}`)).join()).toMatch(/länger als 90 Zeichen/)
    expect(problemsAfter((d) => d.intro.push(long, long, long)).join()).toMatch(/intro: zusammen länger/)
    expect(problemsAfter((d) => d.units[0].stages[0].sounds[0].examples.push('bo1')).join()).toMatch(/mehr als 3 Beispiele/)
    // gezählt wird der Text, wie er zu sehen ist, ohne Auszeichnung
    const marked = 'Mit Hauch, wie in „[P]ost“, sehr deutlich gesagt'
    expect(marked.length).toBeGreaterThan(45)
    expect(problemsAfter((d) => (d.units[0].stages[0].sounds[0].text = marked))).toEqual([])
  })

  it('verlangt eindeutige Aussprachehilfen: Pinyin in { }, deutsche Wörter mit markiertem Laut', () => {
    const old = problemsAfter((d) => (d.units[0].stages[1].sounds[5].text = 'Wie ch in „ich“, nie „ks“')).join()
    expect(old).toMatch(/nicht ausgezeichnet: ch/)
    expect(old).toMatch(/„ich“: den gemeinten Laut markieren/)
    expect(old).toMatch(/„ks“: als Laut/)
    expect(problemsAfter((d) => (d.units[0].stages[0].goal = 'Der Hauch unterscheidet b von p.')).join()).toMatch(/goal: nicht ausgezeichnet: b, p/)
    expect(problemsAfter((d) => (d.units[0].stages[0].sounds[0].more = 'Wie [p] in Spiel')).join()).toMatch(/\[ \] nur in einem deutschen/)
  })
})
