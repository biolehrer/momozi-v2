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
    rules: [{ title: 'Zwei 3. Töne', text: '你好 klingt ní hǎo.', examples: ['你好|ni3 hao3'] }] as { id?: string; title: string; text: string; examples: string[] }[],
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

  it('Wortpaare: gleiche Silbe, verschiedene Töne', () => {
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

  it('Tonpaare: zweisilbige Wörter ohne schwankende Lesung, Aufnahmen mit Hash, genug Tonfolgen', () => {
    // 24 Tonfolgen-Wörter: je 3 in 8 Tonfolgen
    const pw: [string, string][] = [
      ['飞机', 'fei1 ji1'], ['今天', 'jin1 tian1'], ['公司', 'gong1 si1'],
      ['中国', 'zhong1 guo2'], ['今年', 'jin1 nian2'], ['非常', 'fei1 chang2'],
      ['工作', 'gong1 zuo4'], ['商店', 'shang1 dian4'], ['天气', 'tian1 qi4'],
      ['明天', 'ming2 tian1'], ['昨天', 'zuo2 tian1'], ['时间', 'shi2 jian1'],
      ['学习', 'xue2 xi2'], ['同学', 'tong2 xue2'], ['明年', 'ming2 nian2'],
      ['你好', 'ni3 hao3'], ['可以', 'ke3 yi3'], ['苹果', 'ping2 guo3'],
      ['老师', 'lao3 shi1'], ['好吃', 'hao3 chi1'], ['手机', 'shou3 ji1'],
      ['电话', 'dian4 hua4'], ['电视', 'dian4 shi4'], ['汉字', 'han4 zi4'],
    ]
    const all = new Map(words)
    for (const [s, n] of pw) all.set(`${s}|${n}`, { s, n, m: 'x' })
    all.set('知道|zhi1 dao4', { s: '知道', n: 'zhi1 dao4', m: 'x', a: ['zhi1 dao5'] })
    const d = { ...valid(), pairs: pw.map(([s, n]) => ({ w: `${s}|${n}`, audio: [{ h: '1a2b3c4d' }] })) }
    expect(checkTones('t', d, all, TODAY).problems).toEqual([])
    expect(checkTones('t', d, all, TODAY).summary).toContain('24 Wörter für Tonpaare in 8 Tonfolgen')

    const bad = {
      ...valid(),
      pairs: [
        ...d.pairs.slice(3),
        { w: '知道|zhi1 dao4', audio: [{ h: '1a2b3c4d' }] },
        { w: '好|hao3', audio: [{ h: '1a2b3c4d' }] },
        { w: '电话|dian4 hua4', audio: [] },
        { w: '老师|lao3 shi1', audio: [{ h: 'xyz' }, { h: '1a2b3c4d', near: [[3], []] }, { h: '0000aaaa', near: [[1, 2, 4], []] }] },
      ],
    }
    const problems = checkTones('t', bad, all, TODAY).problems.join('\n')
    expect(problems).toContain('知道|zhi1 dao4 hat eine schwankende Lesung')
    expect(problems).toContain('好|hao3 ist kein zweisilbiges Wort')
    expect(problems).toContain('电话|dian4 hua4 doppelt')
    expect(problems).toContain('keine geprüfte Aufnahme')
    expect(problems).toContain('h muss der Inhalts-Hash')
    expect(problems).toContain('near braucht je Silbe eine Liste anderer Töne')
    expect(problems).toContain('zu wenige Alternativen')
    expect(problems).toContain('nur 7 Tonfolgen mit mindestens 3 Wörtern')
  })

  it('Etappen: gültige Verweise, genug Aufgaben, alle Töne und Tonänderungen kommen vor', () => {
    const stage = { id: 'vier-toene', title: 'Die Töne', glyph: 'ā á', goal: 'Hören.', tones: [1, 2, 3, 4, 5], rules: ['zwei-dritte'], drill: 'tones' }
    const withUnits = (stages: object[]) => {
      const d = valid()
      d.rules = [{ id: 'zwei-dritte', ...d.rules[0] }]
      return { ...d, units: [{ id: 'toene', title: 'Töne', text: 'Kurz.', stages }] }
    }
    expect(checkTones('t', withUnits([stage]), words, TODAY).problems).toEqual([])
    expect(checkTones('t', withUnits([stage]), words, TODAY).summary).toContain('1 Etappen')
    const problems = checkTones(
      't',
      withUnits([
        { ...stage, tones: [1, 2, 3, 4], rules: ['gibt-es-nicht'] },
        { ...stage, id: 'b', drill: 'raten' },
        { ...stage, id: 'c', drill: 'contrast', contrasts: true },
        { ...stage, id: 'd', pool: 'neutral' },
        { ...stage, id: 'e', tones: [5], speak: true },
        { ...stage, id: 'f', speak: 'ja' },
      ]),
      words,
      TODAY,
    ).problems.join('\n')
    expect(problems).toContain('keine Tonänderung mit id "gibt-es-nicht"')
    expect(problems).toContain('Etappe „b“: drill muss')
    expect(problems).toContain('Etappe „c“: weniger als 3 Wortpaare')
    expect(problems).toContain('Etappe „d“: pool nur bei drill „pairs“')
    expect(problems).toContain('Etappe „e“: speak braucht Töne 1–4')
    expect(problems).toContain('Etappe „f“.speak: true oder false erwartet')
    // Nachsprechen: Wörter aus speak, genug je Ton der Etappe
    const speakStage = withUnits([{ ...stage, tones: [1, 2, 3, 4, 5], speak: true }])
    const few = checkTones('t', { ...speakStage, speak: [{ w: '他|ta1', audio: [{ h: '1a2b3c4d' }] }] }, words, TODAY).problems.join('\n')
    expect(few).toContain('nur 1 Wörter zum Nachsprechen im 1. Ton')
    expect(few).toContain('nur 0 Wörter zum Nachsprechen im 4. Ton')
    const bad = checkTones(
      't',
      { ...speakStage, speak: [{ w: '你们|ni3 men5', audio: [{ h: '1a2b3c4d' }] }, { w: '我|wo3', audio: [{ h: 'xyz' }] }, { w: '他|ta1', audio: [] }] },
      words,
      TODAY,
    ).problems.join('\n')
    expect(bad).toContain('你们|ni3 men5 ist kein Einsilber im 1. bis 4. Ton')
    expect(bad).toContain('speak[1].audio[0]: h muss der Inhalts-Hash')
    expect(bad).toContain('speak[2]: keine geprüfte Aufnahme')
    const enough = valid().practice.map((w) => ({ w, audio: [{ h: '1a2b3c4d' }] }))
    expect(checkTones('t', { ...speakStage, speak: enough }, words, TODAY).problems).toEqual([])
    const missing = checkTones('t', withUnits([{ ...stage, tones: [1, 2, 3, 4], rules: [] }]), words, TODAY).problems.join('\n')
    expect(missing).toContain('Der neutrale Ton kommt in keiner Etappe vor')
    expect(missing).toContain('Die Tonänderung „zwei-dritte“ kommt in keiner Etappe vor')
  })

  it('Verwechslungen: alle sechs Paare, je zwei verschiedene Töne mit Hinweis', () => {
    const all = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]].map((tones) => ({ tones, text: 'Kurz und klar.' }))
    expect(checkTones('t', { ...valid(), confusions: all }, words, TODAY).problems).toEqual([])
    const bad = [{ tones: [3, 2], text: 'x' }, { tones: [1, 2], text: 'Kurz.' }, { tones: [1, 2], text: 'Kurz.', extra: 1 }]
    const problems = checkTones('t', { ...valid(), confusions: bad }, words, TODAY).problems.join('\n')
    expect(problems).toContain('confusions[0].tones: zwei verschiedene Töne 1–4, der kleinere zuerst')
    expect(problems).toContain('confusions[2]: 1 und 2 doppelt')
    expect(problems).toContain('confusions[2]: unbekanntes Feld „extra“')
    expect(problems).toContain('Hinweis zu 3. und 4. Ton fehlt')
  })
})
