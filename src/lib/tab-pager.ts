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
// Elementen (eine Kopie, die nichts mehr tut, wie in lib/zeichen/slide.ts). Sie liegen schon bereit, bevor gewischt
// wird: Beim Verlassen eines Reiters merkt sich der Pager ein Abbild seiner Seite (`remember`), und Reiter, die noch
// nie offen waren, baut die Leiste kurz nach dem Start unsichtbar einmal auf (`preload`). So muss während des Wischens
// keine Seite gebaut werden (das hielte die App am Handy für 0,1 bis 0,2 s an, und die Seiten stockten unter dem
// Finger). Erst nach dem Loslassen wird die Seite, auf der der Tropfen landet, wieder echt, unter ihrem Abbild. Fehlt
// ein Abbild doch einmal, wird die echte Seite zum Abbild und der Router wechselt schon während des Wischens.
import { springStep } from './path/drop'

/** so weit (Seitenbreiten) dürfen die Seiten über die erste und letzte hinaus mitgehen, wenn der Tropfen überläuft */
export const PAGER_OVER = 0.06
/** so lange (ms) wartet ein Wechsel höchstens darauf, dass der Router die neue Seite zeigt */
const SWITCH_MS = 1200
/**
 * so lange (ms) nach der letzten Berührung bleibt die Zielseite ein Abbild, auch wenn alles steht: Wer gleich weiter
 * wischt oder tippt, soll nicht in ihren Aufbau geraten (der die App am Handy kurz anhält)
 */
const SWITCH_IDLE = 300
/**
 * Chrome am Handy zeichnet eine neu eingefügte Fläche erst im Hintergrund fertig und zeigt bis dahin nichts (im
 * Dunkelmodus schwarz, bei der Lernpfad-Seite mehrere Bilder lang). Darum: so lange (ms) bleibt das Abbild nach dem
 * Wechsel noch über der neuen echten Seite liegen, bis sie gezeichnet ist (die beiden sind deckungsgleich) …
 */
const COVER_MS = 220
/** … und so lange (ms) bleiben Abbilder nach dem Wischen fast unsichtbar liegen, damit sie beim nächsten Wischen schon
 * gezeichnet sind */
const PRIMED_MS = 2500
/** Deckkraft eines bereitliegenden Abbilds: nicht 0, sonst zeichnet Chrome es nicht vor */
const PRIMED = '0.002'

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

/** Tipp auf einen Reiter: Die Seiten gleiten mit dieser Feder hinüber und heben sich dabei so weit (0 bis 1) */
export const TAP = { response: 0.5, bounce: 0.08, lift: 0.6 }

/** Kinder der App-Fläche, die zur Seite gehören (nicht Leiste, Momo, Ton-Hinweis, Update-Zeile, Abbilder) */
const VIEWS = ':scope > :not(nav.tabbar, .momo-layer, .tip, .update, [data-ghost], [data-sheet], [inert])'
/** führt (zieht nicht nach) */
const LEAD = '.header'

/** Abbild einer Seite: Kopien ihrer Elemente, wo sie standen, und wie weit sie in sich gescrollt waren */
type Shot = { el: HTMLElement; at: Rect; scrolled: { i: number; left: number; top: number }[] }[]

/**
 * Abbilder je Reiter, über die Lebenszeit einer Leiste hinaus (die Leiste verschwindet in Lektionen und Übungsrunden).
 * `key`: Bildschirmgröße und Schriftgröße beim Aufnehmen; passt sie nicht mehr, ist das Abbild verworfen. `top`: Seite
 * war nicht gescrollt (nur solche frischt `preload` auf, eine gescrollte käme dort zurück, wo sie war)
 */
const shots = new Map<number, { shot: Shot; key: string; top: boolean }>()
const shotKey = () => `${innerWidth}x${innerHeight}/${getComputedStyle(document.documentElement).fontSize}`

/** Abbild der Elemente `els`: Kopien, die nichts mehr tun, fest dort, wo die Elemente stehen (ohne eigene Verschiebung) */
function snapshot(els: HTMLElement[]): Shot {
  return els.map((el) => {
    const at = rectOf(el)
    const z = getComputedStyle(el).zIndex
    const g = el.cloneNode(true) as HTMLElement
    // Ids in SVG bleiben: Verläufe, Masken und <use> (Momo, Landschaft) verweisen darauf, und ist die echte Seite
    // fort, fände die Kopie sie sonst nicht mehr
    for (const x of [g, ...g.querySelectorAll('[id]')]) if (!x.closest('svg')) x.removeAttribute('id')
    g.dataset.ghost = ''
    g.setAttribute('aria-hidden', 'true')
    g.inert = true
    // eigene Ebene: Verschieben und Verkleinern ohne neu zu zeichnen
    g.style.willChange = 'translate, scale'
    for (const p of ['translate', 'scale', 'clipPath', 'transformOrigin', 'visibility'] as const) g.style[p] = ''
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
    // Kopien merken sich nicht, wie weit gescrollt war (die Rolle stünde am Anfang statt bei Momo)
    const from = [el, ...el.querySelectorAll('*')]
    const scrolled = from.flatMap((x, i) =>
      x.scrollLeft || x.scrollTop ? [{ i, left: x.scrollLeft, top: x.scrollTop }] : [],
    )
    return { el: g, at, scrolled }
  })
}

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

export interface TabPager {
  /** Lage des Tropfens als Bruchteil der Reiter und wie weit er angehoben ist; null: er steht, die Seiten setzen sich */
  track(at: number | null, lift?: number): void
  /** losgelassen über Reiter `index` */
  release(index: number): void
  /** Finger auf der Leiste: Abbilder der Nachbarn schon bereitlegen, damit sie gezeichnet sind, wenn gewischt wird */
  prime(): void
  /** Tipp auf Reiter `index`: Die Seiten gleiten von selbst hinüber */
  slide(index: number): void
  /** läuft gerade ein Wischen? Dann wechselt der Reiter ohne Überblenden */
  active(): boolean
  /** Abbild der Seite merken, die gerade offen ist (vor dem Wechsel zu einem anderen Reiter) */
  remember(): void
  /**
   * Reiter `index` unsichtbar aufbauen und sein Abbild merken, wenn keins bereitliegt oder es frisch sein soll
   * (`fresh`, nicht bei gescrollt verlassenen Seiten). `render` baut die Seite in `host` und gibt zurück, wie sie
   * wieder abgebaut wird.
   */
  preload(index: number, render: (host: HTMLElement) => () => void, fresh?: boolean): Promise<void>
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
  /** Wechsel des Routers zu Reiter `to`, seit `since` (ms); fertig, sobald der Router ihn zeigt */
  let switching: { to: number; since: number } | null = null
  let ending = false
  /** Tipp: Die Lage folgt einer eigenen Feder zum Ziel (sonst dem Tropfen) */
  let sliding: { v: number } | null = null
  let frame = 0
  let last = 0
  /** Abbilder, die gerade in der App-Fläche liegen */
  const ghosts = new Map<number, Shot>()
  /** je Seite ein Blatt (Fläche mit Ecken und Schatten) hinter ihr, darunter ein dunklerer Grund */
  let ground: HTMLElement | null = null
  const sheets = new Map<number, HTMLElement>()
  /**
   * Lage der Elemente der echten Seite ohne Verschiebung, einmal gemessen: Verschieben ändert die Lage nicht, und in
   * jedem Bild neu zu messen hieße, die ganze Seite in jedem Bild neu zu setzen
   */
  const rects = new Map<HTMLElement, Rect>()
  /** letzte Berührung (Wischen, Loslassen, Tipp) */
  let touched = 0
  /** Abbild von Reiter `index` bleibt bis `until` über der neuen echten Seite (siehe COVER_MS) */
  let cover: { index: number; until: number } | null = null
  /** räumt bereitliegende Abbilder weg, wenn eine Weile nicht gewischt wurde */
  let unprime: ReturnType<typeof setTimeout> | undefined
  /** Elemente der echten Seite, deren `position` für die Dauer auf relative steht (damit sie über den Blättern liegen) */
  const raised = new Set<HTMLElement>()

  const views = () => (shell ? [...shell.querySelectorAll<HTMLElement>(VIEWS)] : [])

  /** Abbild der echten Seite für Reiter `index` merken und zeigen */
  function keep(index: number) {
    if (!shell) return
    drop(index)
    shots.set(index, { shot: snapshot(views()), key: shotKey(), top: scrollY < 2 })
    show(index)
  }

  /** gemerktes Abbild von Reiter `index` in die App-Fläche legen */
  function show(index: number) {
    const s = shots.get(index)
    if (!shell || !s || ghosts.has(index)) return
    for (const g of s.shot) {
      shell.append(g.el)
      if (g.scrolled.length) {
        const to = [g.el, ...g.el.querySelectorAll('*')]
        for (const p of g.scrolled) {
          to[p.i].scrollLeft = p.left
          to[p.i].scrollTop = p.top
        }
      }
    }
    ghosts.set(index, s.shot)
  }

  /** Abbild wieder aus der App-Fläche nehmen (gemerkt bleibt es) */
  function drop(index: number) {
    for (const g of ghosts.get(index) ?? []) {
      for (const p of ['translate', 'scale', 'clipPath', 'transformOrigin', 'visibility'] as const) g.el.style[p] = ''
      g.el.remove()
    }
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
        willChange: 'translate, scale',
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
    const list = views()
    // erst messen (nur neue Elemente), dann setzen
    for (const el of list) {
      if (switching || rects.has(el)) continue
      rects.set(el, rectOf(el))
      if (getComputedStyle(el).position === 'static') raised.add(el)
    }
    for (const el of list) {
      if (switching) {
        el.style.opacity = '0'
        continue
      }
      el.style.opacity = ''
      if (raised.has(el)) el.style.position = 'relative'
      place(el, rects.get(el)!, real, false)
    }
    for (const [i, list] of ghosts) {
      const visible = shown.has(i) && (i !== real || switching !== null || cover?.index === i)
      for (const g of list) {
        if (visible) {
          g.el.style.opacity = ''
          place(g.el, g.at, i, false)
        } else primed(g.el)
      }
    }
  }

  /** Abbild liegt bereit: fast unsichtbar an seinem Platz, damit Chrome es schon zeichnet */
  function primed(el: HTMLElement) {
    el.style.visibility = ''
    el.style.opacity = PRIMED
    el.style.translate = ''
    el.style.scale = ''
    el.style.clipPath = ''
  }

  /** alle gemerkten Abbilder außer dem der echten Seite bereitlegen */
  function prime() {
    for (const [i, s] of shots) if (i !== real && s.key === shotKey()) show(i)
    for (const [i, list] of ghosts)
      if (!on || !pagesAt(f, count).some((p) => p.index === i)) for (const g of list) primed(g.el)
    clearTimeout(unprime)
    unprime = setTimeout(() => {
      if (on) return
      for (const i of [...ghosts.keys()]) drop(i)
    }, PRIMED_MS)
  }

  /** zeigt der Router schon die Seite, zu der gewechselt wird? Dann ist sie die echte (auch nach einem verspäteten Wechsel) */
  function sync() {
    const now = current()
    if (switching && (now === switching.to || performance.now() - switching.since > SWITCH_MS)) switching = null
    if (switching) return
    if (now >= 0 && now !== real) {
      real = now
      rects.clear()
      // ihr Abbild deckt die neue echte Seite noch, bis sie gezeichnet ist
      if (ghosts.has(real)) cover = { index: real, until: performance.now() + COVER_MS }
    }
    if (cover && (cover.index !== real || performance.now() >= cover.until)) cover = null
    // die echte Seite zeigt sich selbst, ihr Abbild würde sie doppeln
    if (!cover) drop(real)
  }

  /** ein Schritt: Federn weiter, Wechsel nachhalten, Seiten setzen */
  function step(now: number) {
    const dt = Math.min(0.05, last ? Math.max(0, (now - last) / 1000) : 1 / 60)
    last = now
    if (sliding && goal !== null) {
      ;({ x: f, v: sliding.v } = springStep(f, sliding.v, goal, dt, TAP.response, TAP.bounce))
      // unterwegs angehoben, auf dem letzten Stück setzen sie sich
      liftGoal = Math.abs(goal - f) > 0.35 ? TAP.lift : 0
    }
    ;({ x: trail, v: vtrail } = springStep(trail, vtrail, f, dt, SHEET.follow.response, SHEET.follow.bounce))
    ;({ x: lift, v: vlift } = springStep(lift, vlift, liftGoal, dt, SHEET.lift.response, SHEET.lift.bounce))
    sync()
    if (!switching) {
      // nach dem Loslassen wird die Zielseite erst echt, wenn alles steht: Ihr Aufbau hält die App kurz an, und unter
      // ihrem stehenden Abbild sieht man davon nichts
      need(!ending)
      if (ending && goal !== null && goal !== real && calm() && now - touched > SWITCH_IDLE) switchTo(goal)
    }
    layout()
  }

  const calm = () =>
    (!sliding || (Math.abs(f - (goal ?? f)) < 0.001 && Math.abs(sliding.v) < 0.01)) &&
    Math.abs(trail - f) < 0.001 &&
    Math.abs(vtrail) < 0.01 &&
    Math.abs(lift - liftGoal) < 0.002 &&
    Math.abs(vlift) < 0.01

  function run(now: number) {
    frame = 0
    step(now)
    if (ending && calm() && !switching && !cover && (goal === null || goal === real) && now - touched > SWITCH_IDLE)
      return settle()
    frame = requestAnimationFrame(run)
  }
  function wake() {
    if (frame) return
    frame = requestAnimationFrame(run)
  }

  function switchTo(index: number) {
    keep(real)
    switching = { to: index, since: performance.now() }
    void go(index).then(wake)
  }

  /**
   * braucht die Lage eine Seite, die nicht echt ist, kommt ihr Abbild; gibt es keins, wird sie die echte (`swap`, nur
   * solange der Finger führt)
   */
  function need(swap: boolean) {
    if (switching) return
    for (const p of pagesAt(f, count)) {
      if (p.index === real || ghosts.has(p.index)) continue
      if (shots.get(p.index)?.key === shotKey()) show(p.index)
      else if (swap) return switchTo(p.index)
    }
  }

  /** Wischen beginnt bei Lage `at`: Grund und Beschnitt vorbereiten */
  function begin(at: number) {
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
    // Nachbarn gleich bereitlegen, nicht erst, wenn sie hereingleiten
    prime()
  }

  function settle() {
    cancelAnimationFrame(frame)
    frame = 0
    drop(real)
    on = false
    for (const el of views()) {
      for (const p of [
        'translate',
        'scale',
        'clipPath',
        'transformOrigin',
        'opacity',
        'visibility',
        'willChange',
      ] as const)
        el.style[p] = ''
      if (raised.has(el)) el.style.position = ''
    }
    raised.clear()
    rects.clear()
    for (const s of sheets.values()) s.remove()
    sheets.clear()
    ground?.remove()
    ground = null
    if (shell) shell.style.overflowX = ''
    ending = false
    cover = null
    // bleiben fast unsichtbar liegen, fürs nächste Wischen
    prime()
    sliding = null
    switching = null
    goal = null
    last = 0
  }

  return {
    track(at, to = 0) {
      touched = performance.now()
      if (at === null) {
        if (!on) return
        ending = true
        liftGoal = 0
        f = goal ?? Math.round(f)
        wake()
        return
      }
      if (!on) begin(at)
      if (!on) return
      ending = false
      liftGoal = to
      f = Math.max(-PAGER_OVER, Math.min(count - 1 + PAGER_OVER, at))
      // im selben Bild wie der Tropfen setzen (nicht erst im nächsten Takt der eigenen Schleife)
      step(performance.now())
      wake()
    },
    release(index) {
      if (!on) return
      touched = performance.now()
      goal = index
      // ohne Abbild der Zielseite gleich wechseln (sonst stünde die Lücke bis zum Ende der Bewegung leer)
      if (!switching && index !== real && !ghosts.has(index)) switchTo(index)
    },
    slide(index) {
      if (on) return this.release(index)
      touched = performance.now()
      begin(current())
      if (!on) return
      ending = true
      goal = index
      sliding = { v: 0 }
      liftGoal = TAP.lift
      if (index !== real && shots.get(index)?.key !== shotKey()) switchTo(index)
      step(performance.now())
      wake()
    },
    active: () => on,
    remember() {
      const i = current()
      const el = document.querySelector<HTMLElement>('.shell')
      if (on || i < 0 || !el) return
      shell = el
      shots.set(i, { shot: snapshot(views()), key: shotKey(), top: scrollY < 2 })
    },
    async preload(index, render, fresh = false) {
      const have = shots.get(index)
      if (have && have.key === shotKey() && (!fresh || !have.top)) return
      const app = document.querySelector<HTMLElement>('.shell')
      if (!app || on || index === current()) return
      // wie die App-Fläche (gleiche Klassen, gleiche Breite), aber unsichtbar und ohne Folgen für die Seite
      const host = document.createElement('div')
      host.className = app.className
      host.inert = true
      host.setAttribute('aria-hidden', 'true')
      Object.assign(host.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: `${app.clientWidth}px`,
        height: `${innerHeight}px`,
        overflow: 'hidden',
        visibility: 'hidden',
        pointerEvents: 'none',
        zIndex: '-1',
      })
      document.body.append(host)
      const unmount = render(host)
      try {
        // Inhalt steht, Schrift und Maße sind da
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        if (!on && index !== current()) {
          shots.set(index, { shot: snapshot([...host.children] as HTMLElement[]), key: shotKey(), top: true })
        }
      } finally {
        unmount()
        host.remove()
      }
    },
    prime() {
      if (on) return
      const el = document.querySelector<HTMLElement>('.shell')
      if (!el) return
      shell = el
      real = current()
      prime()
    },
    stop() {
      if (on) settle()
      clearTimeout(unprime)
      for (const i of [...ghosts.keys()]) drop(i)
    },
  }
}
