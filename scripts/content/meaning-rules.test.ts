import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { checkWordMeanings } from './meaning-rules'

const FILE = 'content/hsk1/word-meanings.json'
const TODAY = '2026-12-10'
const list = new Map<string, Word>([
  ['对不起|dui4 bu5 qi3', { s: '对不起', n: 'dui4 bu5 qi3', m: 'Entschuldigung!; es tut mir leid' }],
  ['不好意思|bu4 hao3 yi4 si5', { s: '不好意思', n: 'bu4 hao3 yi4 si5', m: 'Entschuldigung!; verlegen sein' }],
])
const file = (meanings: Record<string, unknown>) => ({ level: 1, reviewed: { by: 'Claude', date: TODAY }, meanings })

describe('checkWordMeanings', () => {
  it('nimmt eine Schärfung mit gleichem Kernbegriff und anderer erster Bedeutung an', () => {
    const r = checkWordMeanings(FILE, file({ '对不起|dui4 bu5 qi3': { m: 'Entschuldigung! (echter Fehler); es tut mir leid', was: 'Entschuldigung!; es tut mir leid' } }), list, TODAY)
    expect(r.problems).toEqual([])
    expect(r.summary).toBe('1 geschärfte Bedeutungen')
  })

  it('meldet geänderte Listen, verlorenen Kernbegriff, gleiche erste Bedeutung und fremde Wörter', () => {
    const problems = checkWordMeanings(
      FILE,
      file({
        '对不起|dui4 bu5 qi3': { m: 'Verzeihung!', was: 'Entschuldigung!; es tut mir leid' },
        '不好意思|bu4 hao3 yi4 si5': { m: 'Entschuldigung!; peinlich', was: 'Entschuldigung!; verlegen sein' },
        '水|shui3': { m: 'Wasser (kalt)', was: 'Wasser' },
      }),
      list,
      TODAY,
    ).problems.join('\n')
    expect(problems).toContain('对不起: „Verzeihung!“ behält keinen Begriff')
    expect(problems).toContain('不好意思: Die erste Bedeutung bleibt „Entschuldigung!“')
    expect(problems).toContain('„水|shui3“ ist kein Wort der HSK-1-Liste')
    const stale = checkWordMeanings(FILE, file({ '对不起|dui4 bu5 qi3': { m: 'Entschuldigung! (x); y', was: 'Entschuldigung!' } }), list, TODAY).problems
    expect(stale).toEqual([`${FILE}: 对不起: Die Liste sagt jetzt „Entschuldigung!; es tut mir leid“ statt „Entschuldigung!“ (neuer Import aus Momozì): Schärfung neu ansehen`])
  })
})
