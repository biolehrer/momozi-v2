// Gesten zwischen den Reitern der Bereiche unter „Üben“ (Zeichen üben, Pinyin, Töne): `{@attach tabDrag()}` am
// Bereich. Am Handy folgt die Seite samt Knopfleiste dem Finger, sobald er deutlich waagerecht zieht, und die
// Reiter-Markierung oben läuft mit (lib/glide.ts). Beim Loslassen wechselt der Reiter oder die Seite gleitet zurück
// (Rechenlogik: swipe.ts); der Wechsel geht dort weiter, wo der Finger losließ (slide.ts). Wische, die am Bildschirmrand
// beginnen, bleiben dem System (Zurück-Geste), ebenso Gesten in Feldern, Menüs, Fenstern und in Flächen, die selbst
// seitlich scrollen (Silbentabelle). Am Rechner wechseln Trackpad-Wisch und die Pfeiltasten links/rechts den Reiter.
import { route } from '../router.svelte'
import { FOLLOW_EVENT } from '../glide'
import { endVelocity, type Sample } from '../sheet-swipe'
import { sliding, switchTab } from './slide'
import { EDGE, WHEEL_STEP, dragAxis, dragCommits, dragOffset, neighborTab, tabIndex } from './swipe'

/** Gesten hier drin gehören dem Element selbst */
const OWN =
  'input, textarea, select, [contenteditable], [role="menu"], [role="dialog"], [role="slider"], [data-backdrop], [data-liquid], .table-scroll'

/** Liegt `el` (bis zum Bereich hinauf) in etwas, das selbst seitlich scrollt? */
function scrollsSideways(el: Element, area: Element): boolean {
  for (let n: Element | null = el; n && n !== area; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 1) {
      const o = getComputedStyle(n).overflowX
      if (o === 'auto' || o === 'scroll') return true
    }
  }
  return false
}

/** Gehört die Geste woandershin? Auf dem Bereich oder dem leeren Grund um ihn herum (kurze Seiten) gehört sie uns. */
function ownGesture(t: EventTarget | null, area: Element): boolean {
  if (!(t instanceof Element)) return true
  if (t.contains(area)) return false
  if (!area.contains(t)) return true
  return !!t.closest(OWN) || scrollsSideways(t, area)
}

/** Reiter-Markierung oben mitziehen (null: zurück an ihren Platz) */
function follow(progress: number | null) {
  document.querySelector('.area-head .tabs')?.dispatchEvent(new CustomEvent(FOLLOW_EVENT, { detail: progress }))
}

/** Nach einem Zug kommt kein Klick auf das, was unter dem Finger lag */
function swallowClick() {
  const stop = (e: Event) => {
    e.stopPropagation()
    e.preventDefault()
  }
  window.addEventListener('click', stop, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 400)
}

// Trackpad: eine Geste liefert viele Wheel-Ereignisse samt Nachlauf, auch noch nach dem Wechsel an den neu gebauten
// Bereich. Darum hier außerhalb: erst nach einer Pause zählt die nächste Geste.
let wheelSum = 0
let wheelLocked = false
let wheelIdle: ReturnType<typeof setTimeout> | undefined
/** so lange (ms) Ruhe beendet eine Trackpad-Geste */
const WHEEL_PAUSE = 220

export function tabDrag() {
  return (area: HTMLElement) => {
    let start: { x: number; y: number } | null = null
    let axis: 'x' | 'y' | null = null
    let samples: Sample[] = []
    let movers: HTMLElement[] = []
    let width = 1

    const moveTo = (x: number) => {
      for (const m of movers) m.style.transform = x ? `translateX(${x}px)` : ''
    }

    const springBack = () => {
      const ms = movers
      for (const m of ms) m.style.transition = 'transform var(--dur-snappy) var(--spring-snappy)'
      moveTo(0)
      follow(null)
      setTimeout(() => {
        for (const m of ms) {
          m.style.transition = ''
          m.style.willChange = ''
        }
      }, 450)
    }

    const onStart = (e: TouchEvent) => {
      start = null
      const p = e.touches[0]
      if (e.touches.length !== 1 || tabIndex(route.path) < 0 || sliding() || ownGesture(e.target, area)) return
      if (p.clientX <= EDGE || p.clientX >= innerWidth - EDGE) return
      start = { x: p.clientX, y: p.clientY }
      axis = null
      samples = [{ y: p.clientX, t: e.timeStamp }]
    }

    const onMove = (e: TouchEvent) => {
      if (!start) return
      if (e.touches.length !== 1) {
        if (axis === 'x') springBack()
        start = null
        return
      }
      const p = e.touches[0]
      const dx = p.clientX - start.x
      if (!axis) {
        axis = dragAxis(dx, p.clientY - start.y)
        if (!axis) return
        if (axis === 'y') {
          start = null
          return
        }
        movers = [...area.querySelectorAll<HTMLElement>(':scope > .page, :scope > .dock')]
        width = area.clientWidth || innerWidth
        for (const m of movers) {
          m.style.transition = 'none'
          m.style.willChange = 'transform'
        }
      }
      // waagerecht: die Seite gehört jetzt dem Finger, nicht dem Scrollen
      if (e.cancelable) e.preventDefault()
      samples.push({ y: p.clientX, t: e.timeStamp })
      if (samples.length > 12) samples.shift()
      const to = neighborTab(route.path, dx < 0 ? 1 : -1)
      const x = dragOffset(dx, !!to)
      moveTo(x)
      follow(to ? -x / width : 0)
    }

    const onEnd = (e: TouchEvent) => {
      if (!start) return
      const from = start
      start = null
      if (axis !== 'x') return
      swallowClick()
      const p = e.changedTouches[0]
      samples.push({ y: p.clientX, t: e.timeStamp })
      const dx = p.clientX - from.x
      const to = neighborTab(route.path, dx < 0 ? 1 : -1)
      const x = dragOffset(dx, !!to)
      if (to && dragCommits(x, endVelocity(samples), width, true)) switchTab(to, route.path, x)
      else springBack()
    }

    const onCancel = () => {
      if (start && axis === 'x') springBack()
      start = null
    }

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || tabIndex(route.path) < 0) return
      if (ownGesture(e.target, area)) return
      // sonst blättert der Browser im Verlauf zurück
      e.preventDefault()
      clearTimeout(wheelIdle)
      wheelIdle = setTimeout(() => {
        wheelSum = 0
        wheelLocked = false
      }, WHEEL_PAUSE)
      if (wheelLocked) return
      wheelSum += e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX
      if (Math.abs(wheelSum) < WHEEL_STEP) return
      wheelLocked = true
      const to = neighborTab(route.path, wheelSum > 0 ? 1 : -1)
      if (to && !sliding()) switchTab(to, route.path)
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || tabIndex(route.path) < 0) return
      const f = document.activeElement
      if (f instanceof Element && f !== document.body && (f.closest(`${OWN}, [role="radiogroup"], [role="tablist"]`) || scrollsSideways(f, document.body))) return
      if (document.querySelector('[role="dialog"], [data-backdrop]')) return
      const to = neighborTab(route.path, e.key === 'ArrowRight' ? 1 : -1)
      if (!to || sliding()) return
      e.preventDefault()
      switchTab(to, route.path)
    }

    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onEnd)
    window.addEventListener('touchcancel', onCancel)
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onCancel)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
  }
}
