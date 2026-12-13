import { describe, expect, it } from 'vitest'
import { isTimeOrder, timeOrders } from './time-order'

/** Satz aus Zeichen-Wörtern (Lesungen spielen hier keine Rolle) */
const S = (zh: string, ...words: string[]) => ({ zh, words: words.map((w) => `${w}|x`) })
const names = new Set(['丽娜', '王'])
const isName = (h: string) => names.has(h)

describe('Zeitangabe vor oder nach dem Subjekt', () => {
  it('tauscht Subjekt und Zeit in beide Richtungen', () => {
    expect(timeOrders(S('我早上喝茶。', '我', '早上', '喝', '茶'))).toEqual(['早上我喝茶。'])
    expect(timeOrders(S('早上我喝茶。', '早上', '我', '喝', '茶'))).toEqual(['我早上喝茶。'])
    expect(timeOrders(S('我们中午在学校吃饭。', '我们', '中午', '在', '学校', '吃', '饭'))).toEqual(['中午我们在学校吃饭。'])
  })

  it('Subjekt mit Personenwort oder Name', () => {
    expect(timeOrders(S('晚上我妈妈做饭。', '晚上', '我', '妈妈', '做饭'))).toEqual(['我妈妈晚上做饭。'])
    expect(timeOrders(S('王老师今天不能上课。', '王', '老师', '今天', '不', '能', '上课'), isName)).toEqual(['今天王老师不能上课。'])
    // Namen erkennt nur isName: ohne Liste ist 丽娜 kein Subjekt
    expect(timeOrders(S('丽娜明天来。', '丽娜', '明天', '来'), isName)).toEqual(['明天丽娜来。'])
    expect(timeOrders(S('丽娜明天来。', '丽娜', '明天', '来'))).toEqual([])
  })

  it('Uhrzeiten und mehrere Zeitangaben: auch nur die größere vorn', () => {
    expect(timeOrders(S('我早上七点起床。', '我', '早上', '七', '点', '起床'))).toEqual(['早上我七点起床。', '早上七点我起床。'])
    expect(timeOrders(S('我六点半起床。', '我', '六', '点', '半', '起床'))).toEqual(['六点半我起床。'])
    expect(timeOrders(S('现在我两点十分走。', '现在', '我', '两', '点', '十', '分', '走'))).toEqual(['我现在两点十分走。'])
    expect(timeOrders(S('我们八点一刻见吧。', '我们', '八', '点', '一', '刻', '见', '吧'))).toEqual(['八点一刻我们见吧。'])
    expect(timeOrders(S('我每天八点上班。', '我', '每', '天', '八', '点', '上班'))).toEqual(['每天我八点上班。', '每天八点我上班。'])
    expect(timeOrders(S('星期一你在学校吗？', '星期', '一', '你', '在', '学校', '吗'))).toEqual(['你星期一在学校吗？'])
  })

  it('Fragewörter bleiben, nur eine Zeitangabe davor wandert', () => {
    expect(timeOrders(S('你几点起床？', '你', '几', '点', '起床'))).toEqual([])
    expect(timeOrders(S('你什么时候来？', '你', '什么', '时候', '来'))).toEqual([])
    expect(timeOrders(S('你晚上几点睡觉？', '你', '晚上', '几', '点', '睡觉'))).toEqual(['晚上你几点睡觉？'])
  })

  it('keine Stellung ohne Subjekt, ohne Rest oder vor 的', () => {
    expect(timeOrders(S('今天星期六。', '今天', '星期', '六'))).toEqual([])
    expect(timeOrders(S('现在八点。', '现在', '八', '点'))).toEqual([])
    expect(timeOrders(S('今天很冷。', '今天', '很', '冷'))).toEqual([])
    expect(timeOrders(S('今天天气很好。', '今天', '天气', '很', '好'))).toEqual([])
    expect(timeOrders(S('明天见！', '明天', '见'))).toEqual([])
    expect(timeOrders(S('我觉得今天有点儿冷。', '我', '觉得', '今天', '有点儿', '冷'))).toEqual([])
    expect(timeOrders(S('我很早起床。', '我', '很', '早', '起床'))).toEqual([])
    expect(timeOrders(S('一个星期有七天。', '一', '个', '星期', '有', '七', '天'))).toEqual([])
    expect(timeOrders(S('我今天的课很多。', '我', '今天', '的', '课', '很', '多'))).toEqual([])
  })

  it('jeder Satzteil für sich, Satzzeichen an ihrer Stelle', () => {
    expect(timeOrders(S('白天我工作，晚上我学汉语。', '白天', '我', '工作', '晚上', '我', '学', '汉语'))).toEqual([
      '白天我工作，我晚上学汉语。',
      '我白天工作，晚上我学汉语。',
      '我白天工作，我晚上学汉语。',
    ])
    expect(timeOrders(S('没关系，我今天不忙。', '没关系', '我', '今天', '不', '忙'))).toEqual(['没关系，今天我不忙。'])
    expect(timeOrders(S('我早上吃面包，喝牛奶。', '我', '早上', '吃', '面包', '喝', '牛奶'))).toEqual(['早上我吃面包，喝牛奶。'])
  })

  it('erkennt eine gebaute Antwort als solche Stellung', () => {
    const s = S('我们中午在学校吃饭。', '我们', '中午', '在', '学校', '吃', '饭')
    expect(isTimeOrder(s, '中午我们在学校吃饭')).toBe(true)
    expect(isTimeOrder(s, '我们在学校中午吃饭')).toBe(false)
  })
})
