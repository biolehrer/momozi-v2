import { describe, expect, it } from 'vitest'
import { makeRng } from '../rng'
import { answerDrill, contourMotion, contourPath, drillFinished, drillKey, drillProgress, singleTone, startDrill, syllablesOfKey, toneless, toneOfSyllable, toneRound, MOTION_MIN } from './tones'

const POOL = ['他|ta1', '书|shu1', '喝|he1', '人|ren2', '茶|cha2', '十|shi2', '我|wo3', '好|hao3', '五|wu3', '是|shi4', '去|qu4', '大|da4', '吗|ma5', '你好|ni3 hao3']

describe('Töne', () => {
  it('Silben und Töne aus Wortschlüsseln', () => {
    expect(syllablesOfKey('你好|ni3 hao3')).toEqual(['ni3', 'hao3'])
    expect(toneOfSyllable('men5')).toBe(5)
    expect(toneOfSyllable('r')).toBeNull()
    expect(toneless('lv4')).toBe('lü')
    expect(singleTone('买|mai3')).toBe(3)
    expect(singleTone('你好|ni3 hao3')).toBeNull()
  })

  it('Hörübung: nur einsilbige Wörter im 1. bis 4. Ton, Töne gleich verteilt', () => {
    const round = toneRound(POOL, 8, makeRng(1))
    expect(round).toHaveLength(8)
    expect(new Set(round).size).toBe(8)
    expect(round).not.toContain('吗|ma5')
    expect(round).not.toContain('你好|ni3 hao3')
    const perTone = [1, 2, 3, 4].map((t) => round.filter((k) => singleTone(k) === t).length)
    expect(perTone).toEqual([2, 2, 2, 2])
  })

  it('Hörübung: Wörter ohne Aufnahme fallen weg, bei kleinem Vorrat wird die Runde kürzer', () => {
    const round = toneRound(POOL, 20, makeRng(2), (k) => k !== '他|ta1')
    expect(round).not.toContain('他|ta1')
    expect(round).toHaveLength(11)
  })

  it('Tonverlauf: vier Pfade, neutraler Ton ohne Verlauf', () => {
    for (const t of [1, 2, 3, 4] as const) expect(contourPath(t)).toMatch(/^M/)
    expect(contourPath(5)).toBe('')
  })
})

describe('Hörübung: Ablauf einer Runde', () => {
  it('falsch erkannte Wörter kommen am Ende einmal wieder, gewertet wird der erste Versuch', () => {
    let d = startDrill(['他|ta1', '人|ren2', '我|wo3'])
    expect(drillKey(d)).toBe('他|ta1')
    d = answerDrill(d, true)
    d = answerDrill(d, false) // 人 falsch: kommt wieder
    expect(drillProgress(d)).toBeCloseTo(1 / 3)
    d = answerDrill(d, true)
    expect(drillFinished(d)).toBe(false)
    expect(drillKey(d)).toBe('人|ren2')
    d = answerDrill(d, false) // beim zweiten Mal wieder falsch: trotzdem erledigt
    expect(drillFinished(d)).toBe(true)
    expect(drillProgress(d)).toBe(1)
    expect(d.firstRight).toBe(2)
    expect(d.score[1]).toEqual({ right: 1, total: 1 })
    expect(d.score[2]).toEqual({ right: 0, total: 1 })
    expect(d.score[3]).toEqual({ right: 1, total: 1 })
    expect(d.score[4]).toEqual({ right: 0, total: 0 })
  })

  it('Tonpaare: beide Silben zählen einzeln, auch die leichte', () => {
    let d = startDrill(['老师|lao3 shi1', '谢谢|xie4 xie5'])
    d = answerDrill(d, false, [
      { tone: 3, right: false },
      { tone: 1, right: true },
    ])
    d = answerDrill(d, true, [
      { tone: 4, right: true },
      { tone: 5, right: true },
    ])
    expect(d.score[3]).toEqual({ right: 0, total: 1 })
    expect(d.score[1]).toEqual({ right: 1, total: 1 })
    expect(d.score[5]).toEqual({ right: 1, total: 1 })
    expect(d.firstRight).toBe(1)
    // 老师 kommt noch einmal, zählt dann aber nicht mehr
    d = answerDrill(d, true, [
      { tone: 3, right: true },
      { tone: 1, right: true },
    ])
    expect(drillFinished(d)).toBe(true)
    expect(d.score[3]).toEqual({ right: 0, total: 1 })
  })

  it('halber 3. Ton: tief, ohne Anstieg', () => {
    expect(contourPath(3, true)).not.toBe(contourPath(3))
    expect(contourPath(1, true)).toBe(contourPath(1))
  })

  it('leere Runde ist sofort fertig', () => {
    const d = startDrill([])
    expect(drillFinished(d)).toBe(true)
    expect(drillProgress(d)).toBe(0)
    expect(answerDrill(d, true)).toBe(d)
  })
})

describe('contourMotion', () => {
  it('wartet am Anfang der Kurve, bis die Stimme einsetzt, und läuft dann bis zum Ende', () => {
    const m = contourMotion(0.1, 0.4)
    expect(m.dur).toBeCloseTo(0.5)
    expect(m.keyTimes).toBe('0;0.2;1')
    expect(m.keyPoints).toBe('0;0;1')
  })

  it('ohne Wartezeit gleich los', () => {
    expect(contourMotion(0, 0.5)).toEqual({ dur: 0.5, keyTimes: '0;1', keyPoints: '0;1' })
    expect(contourMotion(-0.2, 0.5).keyTimes).toBe('0;1')
  })

  it('auch bei sehr kurzer Stimme sichtbar lange', () => {
    expect(contourMotion(0, 0.05).dur).toBe(MOTION_MIN)
  })
})
