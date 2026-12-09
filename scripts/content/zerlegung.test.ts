import { describe, expect, it } from 'vitest'
import { Zerlegung } from './zerlegung'

const z = new Zerlegung({ 你: '⿰亻尔', 茶: '⿱艹⿱人木', 希: '⿱乂布', 布: '⿸𠂇巾', 跑: '⿰足包', 足: '⿱口？', 门: '⿰⿱丶丨？' })

describe('Zerlegung', () => {
  it('oberste Ebene mit zusammengesetzten Teilen', () => {
    expect(z.split('你')).toEqual({ op: '⿰', parts: ['亻', '尔'] })
    expect(z.split('茶')).toEqual({ op: '⿱', parts: ['艹', '⿱人木'] })
    expect(z.split('好')).toBeUndefined()
  })

  it('Baustein auf jeder Ebene, Formen im Zeichen und allein zusammengeführt', () => {
    expect(z.contains('茶', '木')).toBe(true)
    expect(z.contains('希', '巾')).toBe(true)
    expect(z.contains('跑', '⻊')).toBe(true)
    expect(z.contains('门', '门')).toBe(true)
    expect(z.contains('你', '女')).toBe(false)
  })

  it('berichtigt Fehler der Daten: 舞 hat kein 灬, aber 夕', () => {
    const fixed = new Zerlegung({ 舞: '⿱無舛', 無: '⿱？灬', 舛: '⿰夕？' })
    expect(fixed.contains('舞', '灬')).toBe(false)
    expect(fixed.contains('舞', '夕')).toBe(true)
  })
})
