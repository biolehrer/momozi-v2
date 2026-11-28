import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/lib/types'
import { checkTones } from './tone-rules'

const W = (s: string, n: string, m = 'x'): [string, Word] => [`${s}|${n}`, { s, n, m }]
const words = new Map<string, Word>([
  W('他', 'ta1'),
  W('书', 'shu1'),
  W('喝', 'he1'),
  W('三', 'san1'),
  W('天', 'tian1'),
  W('人', 'ren2'),
  W('茶', 'cha2'),
  W('学', 'xue2'),
  W('十', 'shi2'),
  W('和', 'he2'),
  W('我', 'wo3'),
  W('你', 'ni3'),
  W('好', 'hao3'),
  W('五', 'wu3'),
  W('买', 'mai3'),
  W('是', 'shi4'),
  W('去', 'qu4'),
  W('大', 'da4'),
  W('四', 'si4'),
  W('卖', 'mai4'),
  W('你们', 'ni3 men5'),
  W('你好', 'ni3 hao3'),
])
const TODAY = '2026-11-28'

function valid() {
  return {
    reviewed: { by: 'Claude', date: '2026-11-28' },
    intro: ['Jede Silbe hat einen Ton.'],
    tones: [
      { tone: 1, title: '1. Ton', mark: 'ā', text: 'hoch', examples: ['他|ta1'] },
      { tone: 2, title: '2. Ton', mark: 'á', text: 'steigend', examples: ['人|ren2'] },
      { tone: 3, title: '3. Ton', mark: 'ǎ', text: 'tief', examples: ['我|wo3'] },
      { tone: 4, title: '4. Ton', mark: 'à', text: 'fallend', examples: ['是|shi4'] },
      { tone: 5, title: 'Neutraler Ton', mark: 'a', text: 'leicht', examples: ['你们|ni3 men5'] },
    ],
    contrasts: [{ words: ['买|mai3', '卖|mai4'] }],
    rules: [{ title: 'Zwei 3. Töne', text: '你好 klingt ní hǎo.', examples: ['你好|ni3 hao3'] }],
    practice: [
      '他|ta1', '书|shu1', '喝|he1', '三|san1', '天|tian1',
      '人|ren2', '茶|cha2', '学|xue2', '十|shi2', '和|he2',
      '我|wo3', '你|ni3', '好|hao3', '五|wu3', '买|mai3',
      '是|shi4', '去|qu4', '大|da4', '四|si4', '卖|mai4',
    ],
  }
}

describe('Inhaltsprüfung Töne', () => {
  it('gültige Datei ohne Probleme', () => {
    const r = checkTones('toene.json', valid(), words, TODAY)
    expect(r.problems).toEqual([])
    expect(r.summary).toContain('5 Töne')
  })

  it('Prüfvermerk, unbekannte Felder und fehlende Töne', () => {
    const d = { ...valid(), reviewed: undefined, extra: 1, tones: valid().tones.slice(0, 4) }
    const problems = checkTones('t', d, words, TODAY).problems.join('\n')
    expect(problems).toContain('Prüfvermerk')
    expect(problems).toContain('unbekanntes Feld „extra“')
    expect(problems).toContain('Ton 5 fehlt')
  })

  it('Beispiele müssen den Ton haben und aus den Wortlisten stammen', () => {
    const d = valid()
    d.tones[0].examples = ['人|ren2', '猫|mao1']
    d.tones[4].examples = ['你好|ni3 hao3']
    const problems = checkTones('t', d, words, TODAY).problems.join('\n')
    expect(problems).toContain('人|ren2 ist kein einsilbiges Wort im 1. Ton')
    expect(problems).toContain('"猫|mao1" ist kein Wort')
    expect(problems).toContain('你好|ni3 hao3 hat nach der ersten Silbe keine leichte Silbe')
  })

  it('Tonpaare: gleiche Silbe, verschiedene Töne', () => {
    const d = valid()
    d.contrasts = [{ words: ['买|mai3', '是|shi4'] }, { words: ['好|hao3', '你|ni3'] }]
    const problems = checkTones('t', d, words, TODAY).problems.join('\n')
    expect(problems).toContain('contrasts[0]: Die Wörter klingen nicht bis auf den Ton gleich')
    expect(problems).toContain('contrasts[1]: Zwei Wörter haben denselben Ton')
  })

  it('Hörübung: nur einsilbige Wörter im 1. bis 4. Ton, genug je Ton, keine doppelten', () => {
    const d = valid()
    d.practice = [...d.practice.filter((k) => !k.endsWith('2')), '你们|ni3 men5', '他|ta1']
    const problems = checkTones('t', d, words, TODAY).problems.join('\n')
    expect(problems).toContain('你们|ni3 men5 ist kein einsilbiges Wort')
    expect(problems).toContain('他|ta1 doppelt')
    expect(problems).toContain('nur 0 Wörter im 2. Ton')
  })
})
