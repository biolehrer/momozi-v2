// Menüleiste am Handy wischen: Die Seiten der drei Reiter liegen nebeneinander wie Blätter auf einem Streifen, und der
// Streifen gleitet mit dem Tropfen der Leiste (lib/glide.ts, `track`). Steht der Tropfen zwischen zwei Reitern, sieht man
// von beiden Seiten je einen Teil; wischt der Finger nach rechts, kommt die nächste Seite von rechts herein. Nach dem
// Loslassen folgen die Seiten dem Tropfen bis an seinen Platz, mit seinem Schwung.
//
// Hebt sich der Tropfen, heben sich auch die Seiten: Sie werden etwas kleiner, bekommen runde Ecken und Schatten, und
// zwischen ihnen öffnet sich ein Spalt über einem dunkleren Grund, so dass man zwei Blätter sieht. Der Inhalt unter der
// Kopfzeile zieht ein wenig hinterher (Feder) und wippt beim Ankommen nach. Setzt sich der Tropfen, legen sich die
// Seiten wieder bildschirmfüllend hin.
//
// Echt aufgebaut ist immer nur eine Seite (die des Reiters, den der Router zeigt). Die Nachbarn sind Abbilder aus
// Elementen (eine Kopie, die nichts mehr tut, wie in lib/zeichen/slide.ts): Wird eine Seite gebraucht, die es noch nicht
// gibt, wird die echte zum Abbild und der Router wechselt zur neuen. Nach dem Loslassen wird die Seite, auf der der
// Tropfen landet, wieder echt, und alle Abbilder verschwinden.
import { springStep } from './path/drop'

/** so weit (Seitenbreiten) dürfen die Seiten über die erste und letzte hinaus mitgehen, wenn der Tropfen überläuft */
export const PAGER_OVER = 0.06

/**
 * Angehobene Seiten: so viel kleiner, Spalt und Ecken (px); Inhalt zieht nach (Anteil des Abstands zur Kopfzeile,
 * höchstens `lagMax` px) mit einer Feder, die beim Ankommen einmal nachwippt; Feder des Anhebens
 */
export const SHEET = {
  shrink: 0.035,
  gap: 10,
  radius: 12,
  lag: 0.14,
  lagMax: 40,
  follow: { response: 0.34, bounce: 0.45 },
  lift: { response: 0.45, bounce: 0 },
}

/**
 * Lage `at` (px) als Bruchteil der Plätze mit den Mitten `x`: 0 auf dem ersten, 1,5 mitten zwischen dem zweiten und
 * dritten. Über die Enden hinaus geht es mit dem Abstand der letzten beiden weiter.
 */
export function tabFraction(x: number[], at: number): number {
  const n = x.length
  if (n < 2) return 0
  if (at <= x[0]) return (at - x[0]) / (x[1] - x[0] || 1)
  for (let i = 0; i < n - 1; i++) if (at <= x[i + 1]) return i + (at - x[i]) / (x[i + 1] - x[i] || 1)
  return n - 1 + (at - x[n - 1]) / (x[n - 1] - x[n - 2] || 1)
}

/** welche Seiten bei Lage `f` zu sehen sind und um wie viele Seitenbreiten verschoben (negativ: nach links) */
export function pagesAt(f: number, count: number): { index: number; shift: number }[] {
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i))
  const near = [...new Set([clamp(Math.floor(f)), clamp(Math.ceil(f))])]
  return near.map((index) => ({ index, shift: index - f })).filter((p) => Math.abs(p.shift) < 1)
}

/**
 * Lage der Seiten, wenn sie um `lift` (0 bis 1) angehoben sind: Maßstab, Abstand von Seite zu Seite (px), Ecken (px) und
 * wie weit der Inhalt hinter der Kopfzeile zurückbleibt (px), wenn die nachziehende Lage `trail` ist
 */
export function sheetAt(width: number, f: number, trail: number, lift: number) {
  const scale = 1 - SHEET.shrink * lift
  const pitch = width * scale + SHEET.gap * lift
  const lag = Math.max(-SHEET.lagMax, Math.min(SHEET.lagMax, (f - trail) * pitch * SHEET.lag))
  return { scale, pitch, radius: SHEET.radius * lift, lag }
}

/** Kinder der App-Fläche, die zur Seite gehören (nicht Leiste, Momo, Ton-Hinweis, Update-Zeile, Abbilder) */
const VIEWS = ':scope > :not(nav.tabbar, .momo-layer, .tip, .update, [data-ghost], [data-sheet], [inert])'
/** führt (zieht nicht nach) */
const LEAD = '.header'

export interface TabPager {
  /** Lage des Tropfens als Bruchteil der Reiter und wie weit er angehoben ist; null: er steht, die Seiten setzen sich */
  track(at: number | null, lift?: number): void
  /** losgelassen über Reiter `index` */
  release(index: number): void
  /** läuft gerade ein Wischen? Dann wechselt der Reiter ohne Überblenden */
  active(): boolean
  stop(): void
}

interface Rect {
  left: number
  top: number
  right: number
  bottom: number
}

/**
 * `current`: Reiter, den der Router gerade zeigt; `go`: zu einem Reiter wechseln, erfüllt, sobald die neue Seite steht
 */
export function tabPager(count: number, current: () => number, go: (index: number) => Promise<void>): TabPager {
  let on = false
  let shell: HTMLElement | null = null
  let width = 0
  /** Lage des Tropfens, nachziehende Lage des Inhalts, Anheben (gefedert), Reiter der echten Seite, Ziel */
  let f = 0
  let trail = 0
  let vtrail = 0
  let lift = 0
  let vlift = 0
  let liftGoal = 0
  let real = 0
  let goal: number | null = null
  let switching: Promise<void> | null = null
  let ending = false
  let frame = 0
  let last = 0
  const ghosts = new Map<number, { el: HTMLElement; at: Rect }[]>()
  /** je Seite ein Blatt (Fläche mit Ecken und Schatten) hinter ihr, darunter ein dunklerer Grund */
  let ground: HTMLElement | null = null
  const sheets = new Map<number, HTMLElement>()
  /** Elemente der echten Seite, deren `position` für die Dauer auf relative steht (damit sie über den Blättern liegen) */
  const raised = new Set<HTMLElement>()

  const views = () => (shell ? [...shell.querySelectorAll<HTMLElement>(VIEWS)] : [])

  /** Lage ohne die eigene Verschiebung */
  function rectOf(el: HTMLElement): Rect {
    const t = el.style.translate
    const s = el.style.scale
    el.style.translate = ''
    el.style.scale = ''
    const r = el.getBoundingClientRect()
    el.style.translate = t
    el.style.scale = s
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
  }

  /** Abbild der echten Seite für Reiter `index`: jedes Element genau dort, wo es steht, festgehalten */
  function keep(index: number) {
    if (!shell || ghosts.has(index)) return
    const list = views().map((el) => {
      const at = rectOf(el)
      const z = getComputedStyle(el).zIndex
      const g = el.cloneNode(true) as HTMLElement
      for (const x of [g, ...g.querySelectorAll('[id]')]) x.removeAttribute('id')
      g.dataset.ghost = ''
      g.setAttribute('aria-hidden', 'true')
      g.inert = true
      Object.assign(g.style, {
        position: 'fixed',
        left: `${at.left}px`,
        top: `${at.top}px`,
        width: `${at.right - at.left}px`,
        height: `${at.bottom - at.top}px`,
        margin: '0',
        boxSizing: 'border-box',
        zIndex: z === 'auto' ? '0' : z,
        pointerEvents: 'none',
        opacity: '',
      })
      shell!.append(g)
      return { el: g, at }
    })
    ghosts.set(index, list)
  }

  function drop(index: number) {
    for (const g of ghosts.get(index) ?? []) g.el.remove()
    ghosts.delete(index)
  }

  function sheetFor(index: number): HTMLElement {
    let s = sheets.get(index)
    if (!s) {
      s = document.createElement('div')
      s.dataset.sheet = ''
      s.setAttribute('aria-hidden', 'true')
      Object.assign(s.style, {
        position: 'fixed',
        inset: '0',
        background: 'var(--bg)',
        boxShadow: 'var(--shadow-float)',
        pointerEvents: 'none',
      })
      ground!.after(s)
      sheets.set(index, s)
    }
    return s
  }

  function layout() {
    if (!shell) return
    const W = width
    const H = innerHeight
    const k = sheetAt(W, f, trail, lift)
    const flat = lift < 0.002
    const shown = new Set(pagesAt(f, count).map((p) => p.index))
    ground!.style.opacity = flat ? '0' : `${lift}`
    for (const [i, s] of sheets) if (!shown.has(i) || flat) s.style.visibility = 'hidden'
    for (const i of shown) {
      if (flat) break
      const s = sheetFor(i)
      s.style.visibility = ''
      s.style.translate = `${(i - f) * k.pitch}px 0`
      s.style.scale = `${k.scale}`
      s.style.borderRadius = `${k.radius / k.scale}px`
    }
    const place = (el: HTMLElement, r: Rect, i: number, hide: boolean) => {
      if (hide) {
        el.style.visibility = 'hidden'
        return
      }
      el.style.visibility = ''
      const lag = el.matches(LEAD) ? 0 : k.lag
      const x = (i - f) * k.pitch + lag
      el.style.translate = `${Math.round(x * 10) / 10}px 0`
      if (flat) {
        el.style.scale = ''
        el.style.clipPath = ''
        return
      }
      el.style.transformOrigin = `${W / 2 - r.left}px ${H / 2 - r.top}px`
      el.style.scale = `${k.scale}`
      // nur innerhalb des eigenen Blatts sichtbar (der nachziehende Inhalt ragt nicht in den Spalt)
      const d = lag / k.scale
      el.style.clipPath = `inset(${-r.top}px ${r.right - W + d}px ${r.bottom - H}px ${-r.left - d}px round ${k.radius / k.scale}px)`
    }
    for (const el of views()) {
      if (switching) {
        el.style.opacity = '0'
        continue
      }
      el.style.opacity = ''
      if (getComputedStyle(el).position === 'static') {
        el.style.position = 'relative'
        raised.add(el)
      }
      place(el, rectOf(el), real, false)
    }
    for (const [i, list] of ghosts) for (const g of list) place(g.el, g.at, i, !shown.has(i) || (i === real && !switching))
  }

  function run(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
    last = now
    ;({ x: trail, v: vtrail } = springStep(trail, vtrail, f, dt, SHEET.follow.response, SHEET.follow.bounce))
    ;({ x: lift, v: vlift } = springStep(lift, vlift, liftGoal, dt, SHEET.lift.response, SHEET.lift.bounce))
    layout()
    const calm =
      Math.abs(trail - f) < 0.001 && Math.abs(vtrail) < 0.01 && Math.abs(lift - liftGoal) < 0.002 && Math.abs(vlift) < 0.01
    if (ending && calm) {
      frame = 0
      settle()
      return
    }
    frame = requestAnimationFrame(run)
  }
  function wake() {
    if (frame) return
    last = 0
    frame = requestAnimationFrame(run)
  }

  function switchTo(index: number) {
    keep(real)
    const mine = go(index).then(() => {
      if (switching !== mine) return
      switching = null
      real = current()
      // die echte Seite zeigt jetzt, was das Abbild zeigte
      drop(real)
      layout()
      if (ending) wake()
      else need()
    })
    switching = mine
    layout()
  }

  /** braucht die Lage eine Seite, die es weder echt noch als Abbild gibt, wird sie die echte */
  function need() {
    if (switching) return
    for (const p of pagesAt(f, count)) if (p.index !== real && !ghosts.has(p.index)) return switchTo(p.index)
  }

  function settle() {
    if (switching || frame) return
    if (goal !== null && goal !== real) return switchTo(goal)
    for (const i of [...ghosts.keys()]) drop(i)
    for (const el of views()) {
      for (const p of ['translate', 'scale', 'clipPath', 'transformOrigin', 'opacity', 'visibility'] as const) el.style[p] = ''
      if (raised.has(el)) el.style.position = ''
    }
    raised.clear()
    for (const s of sheets.values()) s.remove()
    sheets.clear()
    ground?.remove()
    ground = null
    if (shell) shell.style.overflowX = ''
    on = false
    ending = false
    goal = null
  }

  return {
    track(at, to = 0) {
      if (at === null) {
        if (!on) return
        ending = true
        liftGoal = 0
        f = goal ?? Math.round(f)
        wake()
        return
      }
      if (!on) {
        shell = document.querySelector<HTMLElement>('.shell')
        if (!shell) return
        on = true
        goal = null
        real = current()
        width = shell.clientWidth || innerWidth
        // die verschobene echte Seite ragt über den Rand: Ohne Beschnitt würde die Seite breiter (am Handy zoomt der
        // Browser dann heraus, und die Leiste wird mit breiter)
        shell.style.overflowX = 'clip'
        ground = document.createElement('div')
        ground.dataset.sheet = ''
        ground.setAttribute('aria-hidden', 'true')
        Object.assign(ground.style, {
          position: 'fixed',
          inset: '0',
          background: 'color-mix(in srgb, var(--bg), #000 5%)',
          pointerEvents: 'none',
          opacity: '0',
        })
        shell.prepend(ground)
        f = Math.max(-PAGER_OVER, Math.min(count - 1 + PAGER_OVER, at))
        trail = f
        vtrail = 0
        lift = 0
        vlift = 0
      }
      ending = false
      liftGoal = to
      f = Math.max(-PAGER_OVER, Math.min(count - 1 + PAGER_OVER, at))
      need()
      wake()
    },
    release(index) {
      if (!on) return
      goal = index
      if (!switching && index !== real && ghosts.has(index)) switchTo(index)
    },
    active: () => on,
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
      switching = null
      goal = null
      ending = true
      settle()
    },
  }
}
