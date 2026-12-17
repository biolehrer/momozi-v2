// Wechsel zwischen den Reitern Schreiben und Decks unter „Zeichen üben“ (ebenso unter „Pinyin üben“ und „Töne“) wie ein
// Folienwechsel: Der alte Reiter schiebt sich zur Seite hinaus, der neue kommt von der anderen Seite herein, beide mit
// der ruhigen Feder. Nach einem Wisch geht es dort weiter, wo der Finger losließ. Kopfzeile und Tab-Leiste bleiben
// stehen.
//
// Die alte Seite fährt als Abbild aus Elementen hinaus (eine Kopie von Seite und Knopfleiste, die nichts mehr tut),
// nicht als Bildschirmfoto einer View Transition: Das Foto muss der Browser erst aufnehmen, und am iPad mit seinem
// großen Bildschirm stockte der Wechsel dabei sichtbar. Die Kopie bewegt sich sofort, die neue Seite baut sich daneben
// auf. Für die Dauer des Wechsels steht die Richtung in data-slide an <html> (ZeichenArea.svelte und andere lassen die
// neue Seite dann nicht noch einmal extra hereingleiten). Bei „Bewegung reduzieren“ wechselt der Reiter sofort.
import { tick } from 'svelte'
import { CALM, cssEase, still } from '../motion'
import { go } from '../router.svelte'
import { tabGroup, tabIndex } from './swipe'

/** Läuft gerade ein Folienwechsel? Dann gleitet die neue Seite nicht noch einmal extra herein */
export function sliding(): boolean {
  return typeof document !== 'undefined' && !!document.documentElement.dataset.slide
}

const AREA = ':is(.zeichen-area, .pinyin-area, .tone-area)'
const MOVERS = ':scope > .page, :scope > .dock'

/**
 * Kopie des Bereichs (Kopfzeile unsichtbar), genau über dem alten, die nichts mehr annimmt. Sie liegt in derselben Fläche, damit
 * dieselben Stile greifen, und ist auf die Fläche des Bereichs beschnitten (neben der Seitenleiste).
 */
function ghostOf(area: HTMLElement): HTMLElement {
  const r = area.getBoundingClientRect()
  const g = area.cloneNode(true) as HTMLElement
  // die Kopfzeile bleibt (unsichtbar) im Fluss, damit die Seite darunter genau dort steht, wo sie stand
  g.querySelector<HTMLElement>(':scope > .area-head')?.style.setProperty('visibility', 'hidden')
  g.removeAttribute('id')
  for (const el of g.querySelectorAll('[id]')) el.removeAttribute('id')
  g.setAttribute('aria-hidden', 'true')
  g.inert = true
  Object.assign(g.style, {
    position: 'fixed',
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    margin: '0',
    zIndex: '0',
    pointerEvents: 'none',
    clipPath: 'inset(-200vh 0 -200vh 0)',
  })
  // ans Ende der Fläche, außerhalb der Teile, die Svelte beim Seitenwechsel neu baut (dort würde sie mit entfernt)
  const shell = area.closest('.shell') ?? document.body
  shell.append(g)
  return g
}

/**
 * Zum Reiter `to` wechseln (vom Reiter `from`); ist eins davon kein Reiter, ein gewöhnlicher Seitenwechsel. `dragX`:
 * so weit (px) hatte der Finger die Seite schon geschoben.
 */
export function switchTab(to: string, from: string, dragX = 0) {
  if (to === from) return
  const a = tabIndex(from)
  const b = tabIndex(to)
  const root = document.documentElement
  const area = document.querySelector<HTMLElement>(AREA)
  if (
    a < 0 ||
    b < 0 ||
    tabGroup(from) !== tabGroup(to) ||
    still() ||
    sliding() ||
    !area ||
    typeof area.animate !== 'function'
  ) {
    go(to, { replace: true })
    return
  }
  const dir = b > a ? 1 : -1
  const slide = dir > 0 ? 'next' : 'prev'
  root.dataset.slide = slide
  const ghost = ghostOf(area)
  // was der Finger verschoben hatte (tab-drag.ts), steht jetzt in der Kopie; die echten Elemente gehen auf null
  for (const el of area.querySelectorAll<HTMLElement>(MOVERS)) {
    el.style.transform = ''
    el.style.transition = ''
    el.style.willChange = ''
  }
  const w = area.clientWidth || innerWidth
  const opts: KeyframeAnimationOptions = {
    duration: CALM.ms,
    easing: cssEase(CALM),
    fill: 'both',
  }
  const out = [...ghost.querySelectorAll<HTMLElement>(MOVERS)].map((el) => {
    el.style.transform = ''
    return el.animate([{ transform: `translateX(${dragX}px)` }, { transform: `translateX(${-dir * w}px)` }], opts)
  })
  go(to, { replace: true })
  void tick().then(() => {
    const now = document.querySelector<HTMLElement>(AREA)
    const ins = now
      ? [...now.querySelectorAll<HTMLElement>(MOVERS)].map((el) =>
          el.animate([{ transform: `translateX(${dir * w + dragX}px)` }, { transform: 'none' }], {
            ...opts,
            fill: 'backwards',
          }),
        )
      : []
    let done = false
    const end = () => {
      if (done) return
      done = true
      ghost.remove()
      if (root.dataset.slide === slide) delete root.dataset.slide
    }
    void Promise.all([...out, ...ins].map((x) => x.finished.catch(() => {}))).then(end)
    // falls eine Animation hängen bleibt (Tab im Hintergrund), räumt die Uhr auf
    setTimeout(end, CALM.ms + 400)
  })
}
