import { describe, expect, it } from 'vitest'
import { checkPictures, picturesIn, type PictureContext } from './picture-rules'

const TODAY = '2026-12-01'
const R = { by: 'Claude', date: TODAY }
const ctx: PictureContext = { files: ['LICENSE.txt', 'red-apple.svg', 'cat.svg'], used: new Set(['aepfel', 'katze']), today: TODAY }
const valid = () => ({
  pictures: [
    { id: 'aepfel', show: ['red-apple', 'red-apple'], de: 'zwei Äpfel' },
    { id: 'katze', show: ['cat'], de: 'eine Katze' },
  ],
  reviewed: R,
})

describe('Bilder für den Abschlusstest: Prüfregeln', () => {
  it('gültige Bilder bestehen und erscheinen', () => {
    const r = checkPictures(valid(), ctx)
    expect(r.problems).toEqual([])
    expect(r.notes).toEqual([])
    expect([...r.ids]).toEqual(['aepfel', 'katze'])
  })

  it('ohne Prüfvermerk erscheint kein Bild', () => {
    const { reviewed: _, ...d } = valid()
    const r = checkPictures(d, ctx)
    expect(r.ids.size).toBe(0)
    expect(r.notes[0]).toContain('ohne Prüfvermerk')
  })

  it('id, show und de', () => {
    const p = (edit: (d: ReturnType<typeof valid>) => void) => {
      const d = valid()
      edit(d)
      return checkPictures(d, ctx).problems
    }
    expect(p((d) => (d.pictures[1].id = 'aepfel'))).toEqual(['pictures[1] aepfel: id doppelt'])
    expect(p((d) => (d.pictures[1].id = 'Katze 1'))).toEqual(['pictures[1] Katze 1: id fehlt oder ist nicht klein mit Bindestrichen'])
    expect(p((d) => (d.pictures[0].show = ['red-apple', 'red-apple', 'cat', 'cat']))[0]).toContain('1 bis 3 Bildzeichen')
    expect(p((d) => (d.pictures[0].show = []))[0]).toContain('1 bis 3 Bildzeichen')
    expect(p((d) => (d.pictures[1].show = ['dog']))).toEqual([
      'pictures[1] katze: Bildzeichen „dog“ fehlt in public/pictures (npm run import-pictures)',
      'public/pictures/cat.svg: kein Bild nennt diese Datei (npm run import-pictures räumt auf)',
    ])
    expect(p((d) => (d.pictures[1].de = ''))).toEqual(['pictures[1] katze: de fehlt'])
    expect(p((d) => ((d.pictures[1] as Record<string, unknown>).zh = '猫'))).toEqual(['pictures[1] katze: unbekanntes Feld „zh“'])
  })

  it('Ordner public/pictures: nur genannte Bildzeichen und der Lizenztext', () => {
    expect(checkPictures(valid(), { ...ctx, files: [...ctx.files, 'dog.svg', 'x.png'] }).problems).toEqual([
      'public/pictures/dog.svg: kein Bild nennt diese Datei (npm run import-pictures räumt auf)',
      'public/pictures/x.png: kein Bild nennt diese Datei (npm run import-pictures räumt auf)',
    ])
    expect(checkPictures(valid(), { ...ctx, files: ['red-apple.svg', 'cat.svg'] }).problems).toEqual([
      'public/pictures/LICENSE.txt fehlt (Lizenz der Bildzeichen)',
    ])
  })

  it('Bilder, die kein Abschlusstest nennt: Hinweis', () => {
    expect(checkPictures(valid(), { ...ctx, used: new Set(['katze']) }).notes).toEqual(['1 Bild nennt kein Abschlusstest: aepfel'])
  })

  it('findet die genannten Bild-IDs in einem Abschlusstest', () => {
    const exam = {
      hearPicture: [{ example: { pictures: ['a', 'b', 'c'] }, items: [{ pictures: ['c', 'd', 'e'] }] }],
      readPicture: [{ pictures: ['f', 'g'], items: [{ line: { words: ['x'] } }] }],
    }
    expect([...picturesIn(exam)].sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g'])
  })
})
