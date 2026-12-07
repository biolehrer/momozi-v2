import { describe, expect, it } from 'vitest'
import { splitLead } from './lead'

describe('splitLead', () => {
  it('trennt den ersten Satz vom Rest', () => {
    expect(splitLead('Jede Silbe hat einen Ton. Er gehört zum Wort. Im Pinyin steht er oben.')).toEqual({
      lead: 'Jede Silbe hat einen Ton.',
      rest: 'Er gehört zum Wort. Im Pinyin steht er oben.',
    })
  })
  it('endet nicht bei Abkürzungen und Ordnungszahlen', () => {
    expect(splitLead('Etwa z. B. vor dem 3. Ton klingt es anders. Mehr dazu später.').lead).toBe('Etwa z. B. vor dem 3. Ton klingt es anders.')
  })
  it('ein Satz allein: kein Rest', () => {
    expect(splitLead('Nur ein Satz.')).toEqual({ lead: 'Nur ein Satz.', rest: '' })
    expect(splitLead('Was ist das? Ein Ton.')).toEqual({ lead: 'Was ist das?', rest: 'Ein Ton.' })
  })
})
