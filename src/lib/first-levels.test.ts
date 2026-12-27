import { describe, expect, it } from 'vitest'
import { firstLevels, levelOfId } from './first-levels'

describe('Stufen, die der Start gleich ganz lädt', () => {
  it('die Stufe des Lernstands und die nächste', () => {
    expect([...firstLevels({ hash: '', done: [] })!]).toEqual([1, 2])
    expect([...firstLevels({ hash: '#/', done: [1, 3, 2] })!]).toEqual([3, 4])
  })
  it('mit der Stufe eines Sprungs und der gewählten Stufe im Pfad', () => {
    expect([...firstLevels({ hash: '#/?hsk=4', done: [1] })!]).toEqual([4, 5])
    expect([...firstLevels({ hash: '', done: [], jump: 'h3-u2' })!]).toEqual([3, 4])
  })
  it('alles, wenn die erste Seite nicht der Lernpfad ist oder alles frei ist', () => {
    expect(firstLevels({ hash: '#/lektion?id=h1-l01', done: [] })).toBeUndefined()
    expect(firstLevels({ hash: '#/ueben', done: [] })).toBeUndefined()
    expect(firstLevels({ hash: '', done: [], unlockAll: true })).toBeUndefined()
  })
  it('liest die Stufe aus IDs', () => {
    expect(levelOfId('h5-l01')).toBe(5)
    expect(levelOfId('l01')).toBe(0)
    expect(levelOfId(undefined)).toBe(0)
  })
})
