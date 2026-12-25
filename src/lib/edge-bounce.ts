// Federnder Rand oben und unten, wie in einer App: Zieht der Finger über den Anfang oder das Ende einer Seite hinaus,
// gibt der Inhalt gedämpft nach und federt beim Loslassen zurück; schwungvoll an den Rand gescrollt, schwingt er kurz
// über. Kopfzeile, Tab-Leiste und Knopfleiste bleiben stehen, ebenso was `data-edge-hold` trägt (Verzeichnis der
// Optionen). Das Gummiband des Browsers bleibt aus (overscroll-behavior: none in app.css), weil es die ganze Seite
// samt Leisten verschiebt und Neuladen per Ziehen auslösen kann. Nur auf Seiten mit Tab-Leiste, die länger sind als der
// Bildschirm: Passt eine Seite ganz darauf (html.fits, App.svelte), steht sie fest wie die Vollbild-Seiten (Lektion,
// Übungsrunden). Sonst gab sie am iPad gut die Hälfte des Fingerwegs nach und wirkte, als ließe sie sich scrollen.
// Innere Scrollbereiche federn wie gehabt selbst.
import { still } from './motion'

/** Gummiband nach Apples Formel: je weiter gezogen, desto weniger gibt der Inhalt nach; nie mehr als `dim` */
export function rubberband(excess: number, dim: number, c = 0.55): number {
  if (excess <= 0 || dim <= 0) return 0
  return (1 - 1 / ((excess * c) / dim + 1)) * dim
}

/** Federsteife: gefühlte Dauer (s) des Zurückfederns */
export const BOUNCE_RESPONSE = 0.4
/** stärkster Schwung (px/s), mit dem eine Seite gegen den Rand läuft; gibt höchstens gut 45 px Ausschlag */
export const MAX_SPEED = 2000
/** langsamer (px/s) läuft sie einfach aus, ohne Überschwingen */
export const MIN_SPEED = 300

/**
 * Ausschlag `t` Sekunden nach dem Loslassen bei `x0` px mit Geschwindigkeit `v0` px/s (kritisch gedämpfte Feder: kein
 * Hin und Her, nur einmal hinaus und zurück).
 */
export function bounceAt(x0: number, v0: number, t: number, response = BOUNCE_RESPONSE): number {
  const w = (2 * Math.PI) / response
  return (x0 + (v0 + w * x0) * t) * Math.exp(-w * t)
}

/** Schwung (px/s) beim Aufprall am Rand aus der Scrollgeschwindigkeit (px/ms); 0, wenn er nicht für einen Ausschlag reicht */
export function impactSpeed(pxPerMs: number): number {
  const v = Math.abs(pxPerMs) * 1000
  return v < MIN_SPEED ? 0 : Math.min(v, MAX_SPEED)
}

/** Hier drin gehört die Geste dem Element selbst (Fenster, Leisten, Felder) */
const OWN = '.dock, .tabbar, .header, [role="dialog"], [data-backdrop], [data-liquid], .momo-layer, .update, input, textarea, select'
/** Achse erst nach so viel Bewegung (px) festlegen */
const SLOP = 8

/** Scrollt `el` (bis zur Seite hinauf) selbst senkrecht? Dann federt es selbst. */
function scrollsItself(el: Element, stop: Element): boolean {
  for (let n: Element | null = el; n && n !== stop; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1) {
      const o = getComputedStyle(n).overflowY
      if (o === 'auto' || o === 'scroll') return true
    }
  }
  return false
}

/** Seiten der App, ohne Seiten in Fenstern und auf der Bühne der Menüleiste (lib/tab-pager.ts) */
function pagesIn(scope: ParentNode): HTMLElement[] {
  return [...scope.querySelectorAll<HTMLElement>('.page')].filter(
    (p) => !p.parentElement?.closest('.page, [role="dialog"], [data-pager]'),
  )
}

/**
 * Seiten senkrecht um `y` px verschieben (0 = zurück); was `data-edge-hold` trägt, bleibt stehen. Für den federnden
 * Rand und für das Gleiten der Schriftgröße (components/TextSizeSetting.svelte), das den Regler so an seiner Stelle hält.
 */
export function shiftPages(y: number, scope: ParentNode = document) {
  for (const p of pagesIn(scope)) {
    p.style.translate = y ? `0 ${y}px` : ''
    for (const h of p.querySelectorAll<HTMLElement>('[data-edge-hold]')) h.style.translate = y ? `0 ${-y}px` : ''
  }
}

/** `{@attach edgeBounce}` an der Fläche der App (App.svelte) */
export function edgeBounce(shell: HTMLElement) {
  const root = document.documentElement
  const se = () => document.scrollingElement ?? root

  let offset = 0
  let anim = 0
  /** zuletzt gesetzter Versatz in ganzen Pixeln (die halten Schrift scharf) */
  let applied = 0
  function set(y: number) {
    offset = y
    const r = Math.round(y)
    if (r === applied) return
    applied = r
    shiftPages(r, shell)
  }
  function stop() {
    cancelAnimationFrame(anim)
    anim = 0
  }
  /** Federn ab Ausschlag `x0` mit Geschwindigkeit `v0` (px/s) */
  function spring(x0: number, v0: number) {
    stop()
    const t0 = performance.now()
    const frame = (now: number) => {
      const t = (now - t0) / 1000
      const x = bounceAt(x0, v0, t)
      if (root.dataset.vt || root.dataset.slide || root.dataset.resize || (t > 0.1 && Math.abs(x) < 0.5)) {
        set(0)
        anim = 0
        return
      }
      set(x)
      anim = requestAnimationFrame(frame)
    }
    anim = requestAnimationFrame(frame)
  }
  function calm(): boolean {
    // Vollbild (Lektion, Übungsrunde) steht fest, ebenso eine Übersicht, die ganz auf den Bildschirm passt
    return (
      !still() &&
      shell.classList.contains('nav') &&
      !root.classList.contains('fits') &&
      !root.dataset.vt &&
      !root.dataset.slide &&
      !root.dataset.resize
    )
  }
  function maxTop() {
    return se().scrollHeight - window.innerHeight
  }

  // --- Ziehen mit dem Finger ---
  let tracking = false
  let touching = false
  let axis: 'x' | 'y' | null = null
  let x0 = 0
  let y0 = 0
  let lastY = 0
  /** Fingerposition, an der die Seite den Rand erreichte; dahinter gibt sie nach */
  let anchor: number | null = null
  let dir: 1 | -1 = 1
  let lastTouch = 0

  function onStart(e: TouchEvent) {
    touching = true
    tracking = false
    if (e.touches.length !== 1 || anim || !calm()) return
    const t = e.target
    if (!(t instanceof Element) || !shell.contains(t) || t.closest(OWN) || scrollsItself(t, shell)) return
    tracking = true
    axis = null
    anchor = null
    x0 = e.touches[0].clientX
    y0 = lastY = e.touches[0].clientY
  }
  function onMove(e: TouchEvent) {
    if (!tracking || e.touches.length !== 1) return
    const { clientX: x, clientY: y } = e.touches[0]
    if (!axis) {
      if (Math.abs(x - x0) < SLOP && Math.abs(y - y0) < SLOP) return
      axis = Math.abs(y - y0) >= Math.abs(x - x0) ? 'y' : 'x'
    }
    if (axis === 'x' || !calm()) {
      tracking = false
      if (offset) spring(offset, 0)
      return
    }
    const top = se().scrollTop
    if (anchor === null) {
      if (top <= 0 && y > lastY) {
        anchor = lastY
        dir = 1
      } else if (top >= maxTop() - 1 && y < lastY) {
        anchor = lastY
        dir = -1
      }
    }
    if (anchor !== null) {
      const excess = (y - anchor) * dir
      if (excess <= 0) {
        // zurück in die Seite: ab hier scrollt sie wieder selbst
        anchor = null
        set(0)
      } else set(dir * rubberband(excess, window.innerHeight))
    }
    lastY = y
  }
  function onEnd(e: TouchEvent) {
    if (e.touches.length) return
    touching = false
    lastTouch = performance.now()
    if (tracking && offset) spring(offset, 0)
    tracking = false
    anchor = null
  }

  // --- Schwung: die Seite läuft nach einem Wisch gegen den Rand ---
  let prevTop = se().scrollTop
  let prevTime = performance.now()
  let speed = 0
  function onScroll() {
    const now = performance.now()
    const top = se().scrollTop
    if (root.dataset.resize) {
      // die Seite wächst oder schrumpft (Schriftgröße) und scrollt dabei: kein Schwung, kein Anprall
      speed = 0
      prevTop = top
      prevTime = now
      return
    }
    const dt = now - prevTime
    const dy = top - prevTop
    // nur zusammenhängendes Auslaufen zählt; Sprünge (Seitenwechsel, gemerkte Position) nicht
    const v = dt > 0 && dt < 100 && Math.abs(dy) < 400 ? dy / dt : 0
    const max = maxTop()
    const hit = (top <= 0 && prevTop > 0) || (top >= max - 1 && prevTop < max - 1)
    if (hit && !touching && !anim && now - lastTouch < 2500 && calm()) {
      const s = impactSpeed(Math.abs(v) > Math.abs(speed) ? v : speed)
      // nach oben gelaufen: der Inhalt schwingt nach unten über, am Ende nach oben
      if (s && Math.sign(v || speed) === (top <= 0 ? -1 : 1)) spring(0, top <= 0 ? s : -s)
    }
    speed = v
    prevTop = top
    prevTime = now
  }

  const passive = { passive: true }
  window.addEventListener('touchstart', onStart, passive)
  window.addEventListener('touchmove', onMove, passive)
  window.addEventListener('touchend', onEnd, passive)
  window.addEventListener('touchcancel', onEnd, passive)
  window.addEventListener('scroll', onScroll, passive)
  return () => {
    stop()
    set(0)
    window.removeEventListener('touchstart', onStart)
    window.removeEventListener('touchmove', onMove)
    window.removeEventListener('touchend', onEnd)
    window.removeEventListener('touchcancel', onEnd)
    window.removeEventListener('scroll', onScroll)
  }
}

/** Federt der Browser innere Scrollbereiche selbst? (iOS ja; Android und Rechner nicht) */
function nativeBounce(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports('-webkit-touch-callout', 'none')
}

/**
 * Federnder Rand links und rechts für einen waagerechten Scrollbereich (die Rolle im Lernpfad), wo der Browser es nicht
 * selbst tut: Zieht der Finger über den Anfang oder das Ende hinaus, gibt `moving()` gedämpft nach und federt beim
 * Loslassen zurück; schwungvoll an den Rand gewischt, schwingt es kurz über. Solange `busy()` gilt (Auf- und Einrollen
 * scrollen selbst), federt nichts.
 */
export function sideBounce(el: HTMLElement, moving: () => HTMLElement | null | undefined, busy: () => boolean) {
  if (nativeBounce()) return () => {}
  let offset = 0
  let applied = 0
  let anim = 0
  function set(x: number) {
    offset = x
    const r = Math.round(x)
    if (r === applied) return
    applied = r
    const m = moving()
    if (m) m.style.translate = r ? `${r}px 0` : ''
  }
  function stop() {
    cancelAnimationFrame(anim)
    anim = 0
  }
  function spring(x0: number, v0: number) {
    stop()
    const t0 = performance.now()
    const frame = (now: number) => {
      const t = (now - t0) / 1000
      const x = bounceAt(x0, v0, t)
      if (t > 0.1 && Math.abs(x) < 0.5) {
        set(0)
        anim = 0
        return
      }
      set(x)
      anim = requestAnimationFrame(frame)
    }
    anim = requestAnimationFrame(frame)
  }
  const calm = () => !still() && !busy()
  const maxLeft = () => el.scrollWidth - el.clientWidth

  // --- Ziehen mit dem Finger ---
  let tracking = false
  let touching = false
  let axis: 'x' | 'y' | null = null
  let x0 = 0
  let y0 = 0
  let lastX = 0
  let anchor: number | null = null
  let dir: 1 | -1 = 1
  let lastTouch = 0
  function onStart(e: TouchEvent) {
    touching = true
    tracking = e.touches.length === 1 && !anim && calm()
    axis = null
    anchor = null
    if (!tracking) return
    x0 = lastX = e.touches[0].clientX
    y0 = e.touches[0].clientY
  }
  function onMove(e: TouchEvent) {
    if (!tracking || e.touches.length !== 1) return
    const { clientX: x, clientY: y } = e.touches[0]
    if (!axis) {
      if (Math.abs(x - x0) < SLOP && Math.abs(y - y0) < SLOP) return
      axis = Math.abs(x - x0) >= Math.abs(y - y0) ? 'x' : 'y'
    }
    if (axis === 'y' || !calm()) {
      tracking = false
      if (offset) spring(offset, 0)
      return
    }
    const left = el.scrollLeft
    if (anchor === null) {
      if (left <= 0 && x > lastX) {
        anchor = lastX
        dir = 1
      } else if (left >= maxLeft() - 1 && x < lastX) {
        anchor = lastX
        dir = -1
      }
    }
    if (anchor !== null) {
      const excess = (x - anchor) * dir
      if (excess <= 0) {
        anchor = null
        set(0)
      } else set(dir * rubberband(excess, el.clientWidth))
    }
    lastX = x
  }
  function onEnd(e: TouchEvent) {
    if (e.touches.length) return
    touching = false
    lastTouch = performance.now()
    if (tracking && offset) spring(offset, 0)
    tracking = false
    anchor = null
  }

  // --- Schwung: die Rolle läuft nach einem Wisch gegen den Rand ---
  let prevLeft = el.scrollLeft
  let prevTime = performance.now()
  let speed = 0
  function onScroll() {
    const now = performance.now()
    const left = el.scrollLeft
    const dt = now - prevTime
    const dx = left - prevLeft
    const v = dt > 0 && dt < 100 && Math.abs(dx) < 400 ? dx / dt : 0
    const max = maxLeft()
    const hit = (left <= 0 && prevLeft > 0) || (left >= max - 1 && prevLeft < max - 1)
    if (hit && !touching && !anim && now - lastTouch < 2500 && calm()) {
      const s = impactSpeed(Math.abs(v) > Math.abs(speed) ? v : speed)
      if (s && Math.sign(v || speed) === (left <= 0 ? -1 : 1)) spring(0, left <= 0 ? s : -s)
    }
    speed = v
    prevLeft = left
    prevTime = now
  }

  const passive = { passive: true }
  el.addEventListener('touchstart', onStart, passive)
  el.addEventListener('touchmove', onMove, passive)
  el.addEventListener('touchend', onEnd, passive)
  el.addEventListener('touchcancel', onEnd, passive)
  el.addEventListener('scroll', onScroll, passive)
  return () => {
    stop()
    set(0)
    el.removeEventListener('touchstart', onStart)
    el.removeEventListener('touchmove', onMove)
    el.removeEventListener('touchend', onEnd)
    el.removeEventListener('touchcancel', onEnd)
    el.removeEventListener('scroll', onScroll)
  }
}
