// Prüft die Regel zur Wortstellung: fehlende Stellungen finden, begründete Ausnahmen durchlassen, kaputte melden.
import { describe, expect, it } from 'vitest'
import { checkTimeOrders } from './order-rules.ts'

const s = (id: string, zh: string, words: string[], alt?: string[]) => ({ id, zh, words: words.map((w) => `${w}|x`), alt })
const noName = () => false
const tea = s('a', '我早上喝茶。', ['我', '早上', '喝', '茶'])

describe('checkTimeOrders', () => {
  it('verlangt die zweite Stellung unter alt', () => {
    expect(checkTimeOrders([tea], noName, {})).toEqual([
      'a 我早上喝茶。: Zeitangabe und Subjekt können tauschen („早上我喝茶。“) – unter alt eintragen oder in order-exceptions.json begründen',
    ])
    expect(checkTimeOrders([{ ...tea, alt: ['早上我喝茶。'] }], noName, {})).toEqual([])
  })

  it('lässt eine begründete Ausnahme durch', () => {
    expect(checkTimeOrders([tea], noName, { _info: 'Hinweis', a: { '早上我喝茶。': 'Begründung mit genug Text' } })).toEqual([])
  })

  it('meldet kaputte Ausnahmen', () => {
    expect(checkTimeOrders([tea], noName, { b: { '早上我喝茶。': 'Begründung mit genug Text' } })).toContain('order-exceptions.json: Satz „b“ gibt es nicht')
    expect(checkTimeOrders([tea], noName, { a: { '早上喝茶我。': 'Begründung mit genug Text' } })).toContain(
      'order-exceptions.json: „早上喝茶我。“ ist keine Stellung von a (Satz geändert?)',
    )
    expect(checkTimeOrders([tea], noName, { a: { '早上我喝茶。': '' } })).toEqual(['order-exceptions.json: „早上我喝茶。“ (a) braucht eine Begründung'])
    expect(checkTimeOrders([{ ...tea, alt: ['早上我喝茶。'] }], noName, { a: { '早上我喝茶。': 'Begründung mit genug Text' } })).toEqual([
      'order-exceptions.json: „早上我喝茶。“ steht schon unter alt von a',
    ])
  })

  it('Sätze ohne Zeitangabe neben dem Subjekt brauchen nichts', () => {
    expect(checkTimeOrders([s('c', '今天很冷。', ['今天', '很', '冷']), s('d', '你几点起床？', ['你', '几', '点', '起床'])], noName, {})).toEqual([])
  })
})
