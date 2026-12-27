import { describe, expect, it } from 'vitest'
import { addressCheck, answerLayout, checkBuild, clausesOf, differingParts, otherForms, punctuationOf, unsolvedOrder, vocativeOrders } from './answer'

const names = new Set(['丽娜|li4 na4', '欣怡|xin1 yi2', '王|wang2'])
const isAddress = addressCheck(names)
const w = (...s: string[]) => s.map((x) => ({ s: x }))

const bye = { zh: '丽娜，再见！', words: ['丽娜|li4 na4', '再见|zai4 jian4'] }
const helloLena = { zh: '你好，丽娜！', words: ['你好|ni3 hao3', '丽娜|li4 na4'] }
const both = { zh: '丽娜、欣怡，你们好！', words: ['丽娜|li4 na4', '欣怡|xin1 yi2', '你们|ni3 men5', '好|hao3'] }
const teacher = { zh: '王老师，我不懂。', words: ['王|wang2', '老师|lao3 shi1', '我|wo3', '不|bu4', '懂|dong3'] }
const intro = { zh: '你好，我是老师。', words: ['你好|ni3 hao3', '我|wo3', '是|shi4', '老师|lao3 shi1'] }

describe('Satzteile und Anrede', () => {
  it('Satzteile zwischen Kommas; 、 trennt nur innerhalb eines Teils', () => {
    expect(clausesOf(bye)).toEqual([['丽娜|li4 na4'], ['再见|zai4 jian4']])
    expect(clausesOf(both)).toEqual([
      ['丽娜|li4 na4', '欣怡|xin1 yi2'],
      ['你们|ni3 men5', '好|hao3'],
    ])
    expect(clausesOf({ zh: '我是老师。', words: ['我|wo3', '是|shi4', '老师|lao3 shi1'] })).toEqual([['我|wo3', '是|shi4', '老师|lao3 shi1']])
  })

  it('Anrede vorn oder hinten: auch am anderen Ende richtig', () => {
    expect(vocativeOrders(bye, isAddress)).toEqual(['再见丽娜'])
    expect(vocativeOrders(helloLena, isAddress)).toEqual(['丽娜你好'])
    expect(vocativeOrders(both, isAddress)).toEqual(['你们好丽娜欣怡'])
    expect(vocativeOrders(teacher, isAddress)).toEqual(['我不懂王老师'])
  })

  it('ohne Anrede als eigenen Satzteil keine weitere Wortstellung', () => {
    expect(vocativeOrders(intro, isAddress)).toEqual([])
    expect(vocativeOrders({ zh: '丽娜是学生。', words: ['丽娜|li4 na4', '是|shi4', '学生|xue2 sheng1'] }, isAddress)).toEqual([])
    // 我妈妈 ist keine Anrede, sondern das Thema des Satzes
    expect(vocativeOrders({ zh: '我妈妈，她是老师。', words: ['我|wo3', '妈妈|ma1 ma5', '她|ta1', '是|shi4', '老师|lao3 shi1'] }, isAddress)).toEqual([])
  })

  it('Ergebnis: genau, weitere Wortstellung, Anrede am anderen Ende, falsch', () => {
    expect(checkBuild(bye, w('丽娜', '再见'), isAddress)).toBe('exact')
    expect(checkBuild(bye, w('再见', '丽娜'), isAddress)).toBe('anrede')
    expect(checkBuild(bye, w('再见', '丽娜'))).toBe(false)
    expect(checkBuild(intro, w('我', '是', '老师', '你好'), isAddress)).toBe(false)
    const alt = { zh: '我今年二十二岁。', alt: ['今年我二十二岁。'], words: ['我|wo3', '今年|jin1 nian2', '二十二|er4 shi2 er4', '岁|sui4'] }
    expect(checkBuild(alt, w('今年', '我', '二十二', '岁'), isAddress)).toBe('alt')
  })
})

describe('Bausteine liegen nicht schon als Lösung da', () => {
  const greet = { zh: '老师好！', words: ['老师|lao3 shi1', '好|hao3'] }
  const read = (tiles: { s: string }[], order: number[]) => order.map((i) => tiles[i].s)

  it('zwei Bausteine in richtiger Folge: getauscht', () => {
    const tiles = w('老师', '好')
    expect(read(tiles, unsolvedOrder(greet, tiles))).toEqual(['好', '老师'])
  })

  it('schon gemischt: bleibt, wie es ist', () => {
    const tiles = w('好', '老师')
    expect(unsolvedOrder(greet, tiles)).toEqual([0, 1])
  })

  it('Ablenker zählen nicht: auch mit Ablenker dazwischen wird getauscht, der Ablenker bleibt an seiner Stelle', () => {
    const tiles = w('老师', '你', '好')
    const order = unsolvedOrder(greet, tiles)
    expect(order[1]).toBe(1)
    expect(checkBuild(greet, read(tiles, order).filter((x) => x !== '你').map((s) => ({ s })))).toBe(false)
  })

  it('auch die Anrede am anderen Ende gilt als Lösung', () => {
    const tiles = w('再见', '丽娜')
    // ohne Anrede-Regel: 再见丽娜 wäre falsch und darf so liegen
    expect(unsolvedOrder(bye, tiles)).toEqual([0, 1])
    // mit Anrede-Regel ist es richtig; jede Folge ist richtig, also bleibt es
    expect(unsolvedOrder(bye, tiles, isAddress)).toEqual([0, 1])
  })

  it('weitere Wortstellung: getauscht wird so, dass keine richtige Folge entsteht', () => {
    const alt = { zh: '我今年二十二岁。', alt: ['今年我二十二岁。'], words: ['我|wo3', '今年|jin1 nian2', '二十二|er4 shi2 er4', '岁|sui4'] }
    const tiles = w('今年', '我', '二十二', '岁')
    const order = unsolvedOrder(alt, tiles)
    expect(checkBuild(alt, read(tiles, order).map((s) => ({ s })))).toBe(false)
  })

  it('ein Baustein: nichts zu tun', () => {
    const one = { zh: '好！', words: ['好|hao3'] }
    expect(unsolvedOrder(one, w('好'))).toEqual([0])
    expect(unsolvedOrder(one, w('你', '好'))).toEqual([0, 1])
  })
})

describe('Nach dem Gehörten: 他, 她 und 它 klingen gleich', () => {
  const two = { zh: '他是德国人，她是中国人。', words: ['他|ta1', '是|shi4', '德国人|de2 guo2 ren2', '她|ta1', '是|shi4', '中国人|zhong1 guo2 ren2'] }
  const cat = { zh: '浩然有一只猫，他很喜欢它。', words: ['浩然|hao4 ran2', '有|you3', '一|yi1', '只|zhi1', '猫|mao1', '他|ta1', '很|hen3', '喜欢|xi3 huan5', '它|ta1'] }
  const doctor = { zh: '医生说要吃药。', words: ['医生|yi1 sheng1', '说|shuo1', '要|yao4', '吃|chi1', '药|yao4'] }

  it('vertauschtes tā ist beim Hören auch richtig, beim Lesen nicht', () => {
    const swapped = w('她', '是', '德国人', '他', '是', '中国人')
    expect(checkBuild(two, swapped, isAddress, true)).toBe('klang')
    expect(checkBuild(two, swapped, isAddress)).toBe(false)
    expect(checkBuild(cat, w('浩然', '有', '一', '只', '猫', '它', '很', '喜欢', '他'), isAddress, true)).toBe('klang')
    // auch in 他们/她们 und mit Bausteinen, die anders geschnitten sind
    const they = { zh: '她们是中国学生。', words: ['她们|ta1 men5', '是|shi4', '中国|zhong1 guo2', '学生|xue2 sheng1'] }
    expect(checkBuild(they, w('他', '们', '是', '中国', '学生'), isAddress, true)).toBe('klang')
  })

  it('richtig bleibt richtig, und vertauschtes tā in einer weiteren Wortstellung zählt auch', () => {
    expect(checkBuild(two, w('他', '是', '德国人', '她', '是', '中国人'), isAddress, true)).toBe('exact')
    const today = { zh: '她今天很忙。', alt: ['今天她很忙。'], words: ['她|ta1', '今天|jin1 tian1', '很|hen3', '忙|mang2'] }
    expect(checkBuild(today, w('今天', '他', '很', '忙'), isAddress, true)).toBe('klang')
  })

  it('andere gleich klingende Wörter tauschen nicht (要/药): da entscheidet der Satzbau', () => {
    expect(checkBuild(doctor, w('医生', '说', '药', '吃', '要'), isAddress, true)).toBe(false)
  })

  it('Rückmeldung markiert alle tā im Kurs und in der Antwort', () => {
    expect(differingParts(two, w('她', '是', '德国人', '他', '是', '中国人'), 'klang')).toEqual({ course: [0, 3], answer: [0, 3] })
  })
})

describe('Was bei „auch richtig“ anders steht', () => {
  it('Anrede: im Kurs der Satzteil mit der Anrede, in der Antwort dieselbe am anderen Ende', () => {
    expect(differingParts(bye, w('再见', '丽娜'), 'anrede', isAddress)).toEqual({ course: [0], answer: [1] })
    expect(differingParts(helloLena, w('丽娜', '你', '好'), 'anrede', isAddress)).toEqual({ course: [1], answer: [0] })
    expect(differingParts(both, w('你们', '好', '丽娜', '欣怡'), 'anrede', isAddress)).toEqual({ course: [0, 1], answer: [2, 3] })
    expect(differingParts(teacher, w('我', '不', '懂', '王', '老师'), 'anrede', isAddress)).toEqual({ course: [0, 1], answer: [3, 4] })
  })

  it('weitere Wortstellung: alles zwischen gleichem Anfang und gleichem Ende', () => {
    const age = { zh: '我今年二十二岁。', words: ['我|wo3', '今年|jin1 nian2', '二十二|er4 shi2 er4', '岁|sui4'] }
    expect(differingParts(age, w('今年', '我', '二十二', '岁'), 'alt')).toEqual({ course: [0, 1], answer: [0, 1] })
    const time = { zh: '我明天上午去学校。', words: ['我|wo3', '明天|ming2 tian1', '上午|shang4 wu3', '去|qu4', '学校|xue2 xiao4'] }
    expect(differingParts(time, w('明天', '上午', '我', '去', '学校'), 'alt')).toEqual({ course: [0, 1, 2], answer: [0, 1, 2] })
    // Bausteine anders geschnitten (你 + 好 statt 你好): gezählt wird in Zeichen
    const helloAge = { zh: '你好，我今年二十二岁。', words: ['你好|ni3 hao3', '我|wo3', '今年|jin1 nian2', '二十二|er4 shi2 er4', '岁|sui4'] }
    expect(differingParts(helloAge, w('你', '好', '今年', '我', '二十二', '岁'), 'alt')).toEqual({ course: [1, 2], answer: [2, 3] })
  })
})

describe('Satzzeichen im Antwortfeld', () => {
  it('Satzzeichen mit ihrer Stelle in gelesenen Zeichen', () => {
    expect(punctuationOf('你好，丽娜！')).toEqual([
      { at: 2, text: '，' },
      { at: 4, text: '！' },
    ])
    expect(punctuationOf('丽娜、欣怡，你们好！')).toEqual([
      { at: 2, text: '、' },
      { at: 4, text: '，' },
      { at: 7, text: '！' },
    ])
  })

  const t = (...marks: string[]) => marks.map((m, tile) => ({ tile, marks: m }))

  it('Schlusszeichen steht hinter dem letzten Baustein', () => {
    expect(answerLayout('我是美国人。', ['我', '是', '美国', '人'])).toEqual(t('', '', '', '。'))
    expect(answerLayout('我是美国人。', ['我'])).toEqual(t('。'))
    expect(answerLayout('我是美国人。', [])).toEqual([])
  })

  it('Komma an seiner Stelle; hängt es am Ende, noch kein Schlusszeichen', () => {
    expect(answerLayout('你好，丽娜！', ['你好'])).toEqual(t('，'))
    expect(answerLayout('你好，丽娜！', ['你好', '丽娜'])).toEqual(t('，', '！'))
    // zerlegt gebaut: das Komma kommt erst nach 好
    expect(answerLayout('你好，丽娜！', ['你', '好', '丽娜'])).toEqual(t('', '，', '！'))
    // Anrede am anderen Ende: steht genauso richtig da
    expect(answerLayout('丽娜，再见！', ['再见', '丽娜'])).toEqual(t('，', '！'))
    // mehrere Zeichen an einer Stelle bleiben zusammen
    expect(answerLayout('一、二、三！', ['一', '二', '三'])).toEqual(t('、', '、', '！'))
  })
})

describe('Zeitangabe und Subjekt beim Satzbau', () => {
  const plan = { id: 'p', zh: '年初我想写一个新的计划。', words: ['年初|x', '我|x', '想|x', '写|x', '一个|x', '新的|x', '计划|x'] }
  const w = (...s: string[]) => s.map((x) => ({ s: x }))

  it('nimmt die getauschte Stellung ohne Eintrag unter alt an', () => {
    expect(checkBuild(plan, w('我', '年初', '想', '写', '一个', '新的', '计划'))).toBe('alt')
    expect(checkBuild(plan, w('我', '想', '年初', '写', '一个', '新的', '计划'))).toBe(false)
  })

  it('setzt das Komma nach der Fassung, mit der die Antwort beginnt', () => {
    const cold = { zh: '年初的时候，北京常常很冷。', alt: ['北京年初的时候常常很冷。'], words: ['年初|x', '的|x', '时候|x', '北京|x', '常常|x', '很|x', '冷|x'] }
    const forms = otherForms(cold)
    expect(answerLayout(cold.zh, ['北京', '年初', '的'], forms).map((t) => t.marks)).toEqual(['', '', '。'])
    expect(answerLayout(cold.zh, ['年初', '的', '时候'], forms).map((t) => t.marks)).toEqual(['', '', '，'])
  })
})
