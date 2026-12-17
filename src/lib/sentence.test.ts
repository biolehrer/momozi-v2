import { describe, expect, it } from 'vitest'
import { parseSpoken, plainHanzi, sentenceParts, spokenWords, wrapGroups, zhPunctuation, type SentencePart } from './sentence'
import type { Word } from './types'

const WORDS: Record<string, Word> = {
  '你好|ni3 hao3': { s: '你好', n: 'ni3 hao3', m: 'hallo!' },
  '我|wo3': { s: '我', n: 'wo3', m: 'ich' },
  '叫|jiao4': { s: '叫', n: 'jiao4', m: 'heißen' },
  '保罗|bao3 luo2': { s: '保罗', n: 'Bao3 luo2', m: 'Paul (Name)' },
  '也|ye3': { s: '也', n: 'ye3', m: 'auch' },
  '不|bu4': { s: '不', n: 'bu4', m: 'nicht' },
  '去|qu4': { s: '去', n: 'qu4', m: 'gehen' },
  '一|yi1': { s: '一', n: 'yi1', m: 'eins' },
  '个|ge4': { s: '个', n: 'ge4', m: 'Zählwort' },
  '人|ren2': { s: '人', n: 'ren2', m: 'Mensch' },
  '一点儿|yi4 dian3 r5': { s: '一点儿', n: 'yi4 dian3 r5', m: 'ein bisschen' },
}
const lookup = (k: string) => WORDS[k]

describe('parseSpoken', () => {
  it('Wörter, Silben und Satzzeichen', () => {
    expect(parseSpoken('ni2 hao3 , wo3/jiao4/Bao3 luo2 .')).toEqual([
      { kind: 'word', syllables: ['ni2', 'hao3'] },
      { kind: 'punct', text: ',' },
      { kind: 'word', syllables: ['wo3'] },
      { kind: 'word', syllables: ['jiao4'] },
      { kind: 'word', syllables: ['Bao3', 'luo2'] },
      { kind: 'punct', text: '.' },
    ])
  })
  it('überzählige Leerzeichen stören nicht', () => {
    expect(spokenWords('  wo2/ye3 /bu2/qu4  . ')).toEqual([['wo2'], ['ye3'], ['bu2'], ['qu4']])
  })
  it('leere Wörter bleiben sichtbar (für die Inhaltsprüfung)', () => {
    expect(spokenWords('wo3//qu4 .')).toEqual([['wo3'], [], ['qu4']])
  })
  it('Satzzeichen am Wort angeklebt ist kein Satzzeichen-Teil', () => {
    expect(parseSpoken('hao3,')).toEqual([{ kind: 'word', syllables: ['hao3,'] }])
  })
})

describe('zhPunctuation und plainHanzi', () => {
  it('chinesische Satzzeichen in Pinyin-Schreibweise', () => {
    expect(zhPunctuation('你好，我叫保罗。你呢？')).toEqual([',', '.', '?'])
    expect(zhPunctuation('“好！”')).toEqual(['!'])
  })
  it('nur gelesene Zeichen', () => {
    expect(plainHanzi('你好，我叫保罗。')).toBe('你好我叫保罗')
  })
})

describe('sentenceParts', () => {
  it('Wörter mit Anzeige-Pinyin je Zeichen, Satzzeichen dazwischen', () => {
    const parts = sentenceParts(
      { zh: '你好，我叫保罗。', words: ['你好|ni3 hao3', '我|wo3', '叫|jiao4', '保罗|bao3 luo2'], spoken: 'ni2 hao3 , wo3/jiao4/Bao3 luo2 .' },
      lookup,
    )
    expect(parts.map((p) => (p.kind === 'punct' ? p.text : p.chars.map((c) => `${c.ch}:${c.syl}`).join(' ')))).toEqual([
      '你:ni2 好:hao3',
      '，',
      '我:wo3',
      '叫:jiao4',
      '保:Bao3 罗:luo2',
      '。',
    ])
    expect(parts[0]).toMatchObject({ kind: 'word', key: '你好|ni3 hao3', index: 0 })
  })
  it('Pinyin wie gesprochen, Grundform bei jeder Änderung (3.-Ton-Sandhi, 不)', () => {
    const parts = sentenceParts({ zh: '我也不去。', words: ['我|wo3', '也|ye3', '不|bu4', '去|qu4'], spoken: 'wo2/ye3/bu2/qu4 .' }, lookup)
    const chars = parts.flatMap((p) => (p.kind === 'word' ? p.chars : []))
    expect(chars.map((c) => c.syl)).toEqual(['wo2', 'ye3', 'bu2', 'qu4'])
    expect(chars.map((c) => c.base)).toEqual(['wo3', undefined, 'bu4', undefined])
  })
  it('leichter Ton im Satz (一个人): 个 mit Grundform gè', () => {
    const parts = sentenceParts({ zh: '一个人', words: ['一|yi1', '个|ge4', '人|ren2'], spoken: 'yi2/ge5/ren2' }, lookup)
    const chars = parts.flatMap((p) => (p.kind === 'word' ? p.chars : []))
    expect(chars.map((c) => c.syl)).toEqual(['yi2', 'ge5', 'ren2'])
    expect(chars.map((c) => c.base)).toEqual(['yi1', 'ge4', undefined])
  })
  it('neutraler Ton, der zum Wort gehört, ist keine Änderung (早上)', () => {
    const parts = sentenceParts({ zh: '早上', words: ['早上|zao3 shang5'], spoken: 'zao3 shang5' }, lookup)
    expect(parts[0].kind === 'word' && parts[0].chars.map((c) => c.base)).toEqual([undefined, undefined])
  })
  it('leichte Lesung aus Word.a (前面 qiánmian) ist keine Änderung', () => {
    const qm = (k: string) => (k === '前面|qian2 mian4' ? { s: '前面', n: 'qian2 mian4', m: 'vorn', a: ['qian2 mian5'] } : undefined)
    const parts = sentenceParts({ zh: '前面', words: ['前面|qian2 mian4'], spoken: 'qian2 mian5' }, qm)
    expect(parts[0].kind === 'word' && parts[0].chars.map((c) => [c.syl, c.base])).toEqual([
      ['qian2', undefined],
      ['mian5', undefined],
    ])
  })
  it('不 aus der Wortliste (不客气 bu2): Grundform bù', () => {
    const parts = sentenceParts({ zh: '不客气', words: ['不客气|bu2 ke4 qi5'], spoken: 'bu2 ke4 qi5' }, lookup)
    expect(parts[0].kind === 'word' && parts[0].chars.map((c) => [c.syl, c.base])).toEqual([
      ['bu2', 'bu4'],
      ['ke4', undefined],
      ['qi5', undefined],
    ])
  })
  it('Erhua: r bei 儿', () => {
    const parts = sentenceParts({ zh: '一点儿', words: ['一点儿|yi4 dian3 r5'], spoken: 'yi4 dian3 r5' }, lookup)
    expect(parts[0].kind === 'word' && parts[0].chars.map((c) => c.syl)).toEqual(['yi4', 'dian3', 'r5'])
  })
  it('falsch ausgerichtetes gesprochenes Pinyin: das Wort, wie es allein klingt, statt Unsinn', () => {
    const parts = sentenceParts({ zh: '你好', words: ['你好|ni3 hao3'], spoken: 'ni2' }, lookup)
    expect(parts[0].kind === 'word' && parts[0].chars.map((c) => c.syl)).toEqual(['ni2', 'hao3'])
  })
})

describe('wrapGroups', () => {
  const w = (key: string): SentencePart => ({ kind: 'word', key, index: 0, chars: [] })
  const p = (text: string): SentencePart => ({ kind: 'punct', text })
  const shape = (groups: SentencePart[][]) => groups.map((g) => g.map((x) => (x.kind === 'word' ? x.key : x.text)).join(''))

  it('Satzzeichen hängen am Wort davor, öffnende am Wort danach', () => {
    const parts = [w('浩然'), p('，'), w('你'), w('家'), w('有'), w('几'), w('口'), w('人'), p('？')]
    expect(shape(wrapGroups(parts))).toEqual(['浩然，', '你', '家', '有', '几口人？'])
    expect(shape(wrapGroups([w('他'), w('说'), p('：'), p('“'), w('你好'), p('！'), p('”')]))).toEqual(['他', '说：', '“你好！”'])
  })

  it('eine Zahl bleibt bei ihrem Wort, auch über ein Zählwort hinweg', () => {
    expect(shape(wrapGroups([w('保罗'), w('家'), w('在'), w('五|wu3'), w('号'), w('楼'), p('，'), w('三'), w('楼'), w('的'), w('左边'), p('。')]))).toEqual([
      '保罗',
      '家',
      '在',
      '五|wu3号楼，',
      '三楼',
      '的',
      '左边。',
    ])
    expect(shape(wrapGroups([w('第一'), w('天'), w('很'), w('好'), w('玩儿')]))).toEqual(['第一天', '很', '好', '玩儿'])
    // ein Wort wie 一起 ist keine Zahl
    expect(shape(wrapGroups([w('一起'), w('去'), w('吧')]))).toEqual(['一起', '去吧'])
  })

  it('小 und 老 bleiben beim Namen', () => {
    expect(shape(wrapGroups([w('小'), w('刘'), p('，'), w('这次'), w('别'), w('迟到'), w('了'), p('。')]))).toEqual(['小刘，', '这次', '别', '迟到了。'])
    expect(shape(wrapGroups([w('我'), w('请'), w('老'), w('李'), w('喝'), w('咖啡')]))).toEqual(['我', '请', '老李', '喝', '咖啡'])
    // vor einem längeren Wort nicht
    expect(shape(wrapGroups([w('小'), w('朋友'), w('来'), w('了'), w('吗')]))).toEqual(['小', '朋友', '来', '了吗'])
  })

  it('Familien- und Vorname bleiben beisammen', () => {
    const name = (key: string, n: string): SentencePart => ({ kind: 'word', key, index: 0, word: { s: key, n, m: '' }, chars: [] })
    expect(shape(wrapGroups([w('他'), w('姓'), name('刘', 'Liu2'), p('，'), w('叫'), name('刘', 'Liu2'), name('浩然', 'Hao4 ran2'), p('。')]))).toEqual([
      '他',
      '姓',
      '刘，',
      '叫',
      '刘浩然。',
    ])
    // ein Wort mit kleinem Pinyin danach darf umbrechen
    expect(shape(wrapGroups([name('浩然', 'Hao4 ran2'), { kind: 'word', key: '是', index: 0, word: { s: '是', n: 'shi4', m: '' }, chars: [] }, w('老师')]))).toEqual([
      '浩然',
      '是',
      '老师',
    ])
  })

  it('ein einzelnes Zeichen am Satzende steht nicht allein', () => {
    expect(shape(wrapGroups([w('保罗'), w('在'), w('做'), w('饭'), p('。')]))).toEqual(['保罗', '在', '做饭。'])
    expect(shape(wrapGroups([w('欣怡'), w('呢'), p('？')]))).toEqual(['欣怡呢？'])
    expect(shape(wrapGroups([w('我'), w('喜欢'), p('。')]))).toEqual(['我', '喜欢。'])
    expect(shape(wrapGroups([w('好'), p('。')]))).toEqual(['好。'])
  })

  it('Satzzeichen am Anfang bleiben für sich, nichts geht verloren', () => {
    expect(shape(wrapGroups([p('…'), w('好')]))).toEqual(['…', '好'])
    expect(shape(wrapGroups([w('好'), p('（')]))).toEqual(['好', '（'])
    expect(wrapGroups([])).toEqual([])
  })
})
