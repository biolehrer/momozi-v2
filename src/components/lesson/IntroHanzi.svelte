<script lang="ts">
  // Die großen Zeichen der Karte „Neues Wort“: Es gibt jedes Zeichen nur einmal. Beim Erscheinen schreibt es sich mit
  // Hanzi Writer selbst, Zeichen nach Zeichen, zusammen etwa 1,5 s (lib/stroke-pace.ts), und geht danach weich in die
  // Druckschrift über, die man überall sonst sieht. Das geschriebene Zeichen liegt dabei genau auf dem gedruckten
  // (Tintenrahmen beider Fassungen gemessen, lib/ink-fit.ts), damit nichts springt. Ein Tipp auf ein Zeichen schreibt
  // es ruhig noch einmal (REPLAY), replayAll() (Pinsel-Taste in WordIntro) das ganze Wort.
  // Der Übergang ist ein Morph: Jeder geschriebene Strich verformt sich in sein Stück der Druckschrift (lib/ink-morph).
  // Gerechnet wird er im Hintergrund, während sich das Zeichen schreibt; angezeigt mit WebGL über dem Kästchen. Geht er
  // für ein Zeichen nicht sauber (die Rechnung prüft jedes Bild) oder ist er nicht rechtzeitig fertig, blendet das
  // Zeichen wie früher über. Mit „Töne farbig“ schreibt
  // jedes Zeichen in der Farbe seines Tons. Bis es sich schreibt, steht nur sein grauer Umriss da, den die Striche dann
  // füllen; die Druckschrift erscheint erst am Ende. Ist in den Optionen „Strichfolge bei neuen Wörtern“ aus oder
  // „Bewegung reduzieren“ an, steht gleich die Druckschrift da; die Strichfolge kommt dann nur auf Tipp oder über die
  // Pinsel-Taste.
  // Hanzi Writer lädt erst hier (eigener Teil des Codes), die Strichdaten wie unter „Zeichen üben“ (lib/zeichen/strokes.ts,
  // offline aus dem Zwischenspeicher, Lesson.svelte lädt sie für die nächsten Karten vor). Dauert das zu lange oder
  // fehlen sie, steht gleich die Druckschrift da.
  // Zerlegung (parts, aus content/hskN/word-parts.json): Unter jedem Teil steht klein, was er im Wort bedeutet (你 du,
  // 好 gut); ein Teil aus mehreren Zeichen (出租 vermieten) hält seine Zeichen zusammen. Reine Funktion in Klammern
  // steht kursiv.
  import type HanziWriter from 'hanzi-writer'
  import { onDestroy, onMount, untrack } from 'svelte'
  import { app } from '../../lib/state.svelte'
  import type { WordPart } from '../../lib/content'
  import { fitInk, scaleBox, strokeInk, type Box } from '../../lib/ink-fit'
  import { REPLAY, charBudget, strokePace, type StrokePace } from '../../lib/stroke-pace'
  import { coloredChars, toneClass } from '../../lib/tones/tone-colors'
  import { spokenNumeric } from '../../lib/pinyin/tone-shift'
  import { loadStrokes } from '../../lib/zeichen/strokes'
  import { settled } from '../../lib/page-motion'
  import { FADE_MS } from '../../lib/motion'
  import { requestMorph, type MorphFrames } from '../../lib/ink-morph/client'
  import { MorphPlayer } from '../../lib/ink-morph/player'
  import { MORPH_MS } from '../../lib/ink-morph/morph'
  import { GRID, placeGrid, strokeMatrix, type Place } from '../../lib/ink-morph/place'
  import type { Fit } from '../../lib/ink-fit'

  let {
    s,
    n,
    parts,
    playable = $bindable(false),
    writing = $bindable(false),
  }: {
    s: string
    n: string
    parts?: readonly WordPart[]
    /** gibt es Strichdaten für mindestens ein Zeichen? (für die Pinsel-Taste) */
    playable?: boolean
    /** schreibt gerade ein Zeichen? */
    writing?: boolean
  } = $props()

  /** so lange darf das Laden dauern, sonst steht gleich die Druckschrift da (ms) */
  const WAIT_MS = 700
  /** so lange steht das fertig geschriebene Wort, bevor es in die Druckschrift übergeht (ms) */
  const HOLD_MS = 350
  /** so lange darf der Morph nach dem Halten noch rechnen, sonst wird übergeblendet (ms) */
  const MORPH_WAIT_MS = 800
  /**
   * Übergaben zwischen Hanzi Writer, Morph und Schrift: Je nach Gerät liegen die Fassungen um Bruchteile eines Pixels
   * auseinander. Statt eines harten Wechsels blendet die neue erst darüber ein und die alte darunter aus.
   */
  const HANDOFF_MS = 60

  const isHan = (ch: string) => /\p{Script=Han}/u.test(ch)
  /** Schriftzeichen des Wortes; für ein anderes Wort legt WordIntro die Anzeige neu an ({#key}) */
  const chars = untrack(() => [...s].filter(isHan))
  /** Zeichen in Gruppen: je Teil der Zerlegung mit seiner Bedeutung, sonst ein Teil fürs ganze Wort */
  const groups = $derived.by(() => {
    if (parts && parts.map(([zh]) => zh).join('') === chars.join('')) {
      let at = 0
      return parts.map(([zh, de]) => {
        const idx = [...zh].map((_, k) => at + k)
        at += idx.length
        return { idx, de }
      })
    }
    return [{ idx: chars.map((_, i) => i), de: '' }]
  })
  const tones = $derived(app.settings.toneColors ? coloredChars(s, spokenNumeric(s, n))?.filter((c) => isHan(c.ch)) : null)

  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  /** schreibt sich das Wort beim Erscheinen von selbst? */
  const autoWrite = () => app.settings.strokeIntro && !still()

  /** je Zeichen: steht die geschriebene Fassung (sonst die Druckschrift)? Anfangs verdeckt, wenn es sich schreiben soll */
  let inked = $state<boolean[]>(untrack(() => chars.map(() => autoWrite())))
  /** je Zeichen: Strichdaten da? */
  let usable = $state<boolean[]>(untrack(() => chars.map(() => false)))
  /** je Zeichen: Lage des geschriebenen Zeichens über dem gedruckten (CSS transform) */
  let fits = $state<string[]>(untrack(() => chars.map(() => '')))
  /** je Zeichen: läuft gerade der Morph (geschriebene und gedruckte Fassung verdeckt)? */
  let morphing = $state<boolean[]>(untrack(() => chars.map(() => false)))
  /** je Zeichen: Druckschrift blendet kurz über dem letzten Morph-Bild ein (Ende des Morphs) */
  let landing = $state<boolean[]>(untrack(() => chars.map(() => false)))

  type Morph = { frames: MorphFrames; place: Place }
  /** je Zeichen: vorbereiteter Morph und wofür er gilt (Größe, Schrift, Lage) */
  let morphs: { key: string; job: Promise<Morph | null> }[] = []
  /** laufende Anzeigen (zum Aufräumen) */
  let shows: { i: number; cv: HTMLCanvasElement; player: MorphPlayer }[] = []

  const boxes: HTMLButtonElement[] = $state([])
  const prints: HTMLSpanElement[] = $state([])
  const bases: HTMLElement[] = $state([])
  const hosts: HTMLDivElement[] = $state([])

  let writers: (HanziWriter | null)[] = chars.map(() => null)
  let Writer: typeof HanziWriter | null = null
  let datas: unknown[] = chars.map(() => null)
  let destroyed = false
  /** Nummer des laufenden Durchgangs; ein Tipp beginnt einen neuen, der alte hört dann auf */
  let run = 0
  let canvas: HTMLCanvasElement | null = null

  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
  const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const colorOf = (i: number) => {
    const tone = tones?.[i]?.tone
    return (tone && cssVar(`--tone${tone}`)) || cssVar('--ink')
  }

  /** Tintenrahmen des gedruckten Zeichens `i` relativ zu seinem Kästchen (px), über die Schrift gemessen */
  function printInk(i: number): Box | null {
    return printMetrics(i)?.ink ?? null
  }

  /** Tintenrahmen, Ursprung und Grundlinie des gedruckten Zeichens `i` im Kästchen, dazu die Schrift */
  function printMetrics(i: number): { ink: Box; x: number; y: number; font: [string, string]; size: number } | null {
    const box = boxes[i]
    const print = prints[i]
    const base = bases[i]
    const text = print?.firstChild
    if (!box || !base || !(text instanceof Text)) return null
    const range = document.createRange()
    range.selectNodeContents(text)
    const origin = range.getBoundingClientRect().left
    const baseline = base.getBoundingClientRect().top
    const cs = getComputedStyle(print)
    const ctx = (canvas ??= document.createElement('canvas')).getContext('2d')
    if (!ctx) return null
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    const m = ctx.measureText(chars[i])
    if (!(m.actualBoundingBoxLeft + m.actualBoundingBoxRight > 0 && m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > 0)) return null
    const b = box.getBoundingClientRect()
    const x = origin - b.left
    const y = baseline - b.top
    return {
      ink: { x0: x - m.actualBoundingBoxLeft, x1: x + m.actualBoundingBoxRight, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent },
      x,
      y,
      font: [`${cs.fontStyle} ${cs.fontWeight}`, cs.fontFamily],
      size: parseFloat(cs.fontSize),
    }
  }

  /**
   * Morph für Zeichen `i` im Hintergrund vorbereiten: gedruckte Fassung ins Rechenraster zeichnen, geschriebene über die
   * Lage, die die Karte ihr gibt (fit). Bleibt alles gleich (Antippen), gilt der alte weiter.
   */
  function prepareMorph(i: number, fit: Fit, size: number) {
    const data = datas[i] as { strokes?: string[]; medians?: [number, number][][] } | null
    const pm = printMetrics(i)
    if (!data?.strokes || !data.medians || !pm || still()) return
    const key = [size, pm.font, pm.size, pm.x, pm.y, fit.k, fit.tx, fit.ty].join('|')
    if (morphs[i]?.key === key) return
    const place = placeGrid(pm.ink, pm.size)
    const cv = document.createElement('canvas')
    cv.width = cv.height = GRID
    const ctx = cv.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    const q = GRID / place.L
    ctx.font = `${pm.font[0]} ${pm.size * q}px ${pm.font[1]}`
    ctx.fillText(chars[i], (pm.x - place.x0) * q, (pm.y - place.y0) * q)
    const px = ctx.getImageData(0, 0, GRID, GRID).data
    const print = new Float32Array(GRID * GRID)
    for (let k = 0; k < print.length; k++) print[k] = px[k * 4 + 3] / 255
    const job = requestMorph({ S: GRID, strokes: data.strokes, medians: data.medians, m: strokeMatrix(fit, size, place), print }).then(
      (frames) => (frames ? { frames, place } : null),
      () => null,
    )
    morphs[i] = { key, job }
  }

  /** Zeichen `i` neu anlegen (leer mit Umriss, zum Schreiben im Tempo `pace`) und über das gedruckte legen */
  function create(i: number, pace: StrokePace): HanziWriter | null {
    const host = hosts[i]
    const box = boxes[i]
    const data = datas[i] as { strokes?: string[] } | null
    if (!Writer || !host || !box || !data || destroyed) return null
    writers[i]?.cancelQuiz()
    host.replaceChildren()
    const size = Math.round(box.clientWidth)
    const ink = strokeInk(data.strokes ?? [])
    const target = printInk(i)
    if (ink && target) {
      const f = fitInk(scaleBox(ink, size), target)
      fits[i] = `translate(${f.tx}px, ${f.ty}px) scale(${f.k})`
      prepareMorph(i, f, size)
    } else fits[i] = `translate(0, ${(box.clientHeight - size) / 2}px)`
    const w = Writer.create(host, chars[i], {
      width: size,
      height: size,
      padding: 0,
      showOutline: true,
      showCharacter: false,
      strokeColor: colorOf(i),
      outlineColor: cssVar('--outline') || cssVar('--line'),
      strokeAnimationSpeed: pace.speed,
      delayBetweenStrokes: pace.delay,
      strokeFadeDuration: 0,
      renderer: 'svg',
      charDataLoader: (_c, onLoad) => onLoad(data as Parameters<typeof onLoad>[0]),
    })
    writers[i] = w
    return w
  }

  /** Hanzi Writer und Strichdaten laden; false, wenn nichts davon geht */
  let loading: Promise<boolean> | null = null
  function load(): Promise<boolean> {
    return (loading ??= (async () => {
      try {
        Writer = (await import('hanzi-writer')).default
      } catch {
        return false
      }
      datas = await Promise.all(chars.map((ch) => loadStrokes(ch).catch(() => null)))
      usable = datas.map((d) => !!d && Array.isArray((d as { strokes?: unknown }).strokes))
      playable = usable.some(Boolean)
      return playable
    })())
  }

  /**
   * Zeichen `order` nacheinander schreiben (die übrigen stehen gedruckt), danach weich zur Druckschrift. `ready`: schon
   * angelegte Zeichen (beim Erscheinen steht der Umriss, bevor sie sich schreiben)
   */
  async function write(order: number[], paceOf: (i: number) => StrokePace, ready?: (HanziWriter | null)[]) {
    const mine = ++run
    stopShows()
    writing = true
    inked = chars.map((_, i) => order.includes(i) && usable[i])
    const ws = ready ?? order.map((i) => (usable[i] ? create(i, paceOf(i)) : null))
    for (const w of ws) {
      if (destroyed || mine !== run) return
      if (w) await w.animateCharacter()
    }
    await sleep(HOLD_MS)
    if (destroyed || mine !== run) return
    await land(order, mine)
    writing = false
  }

  const rgbOf = (css: string): [number, number, number] => {
    const m = css.match(/[\d.]+/g)?.map(Number) ?? []
    return [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0]
  }

  /** Morphs dieser Durchgänge aufräumen */
  function stopShows() {
    for (const s of shows) {
      s.player.destroy()
      s.cv.remove()
      hosts[s.i]?.style.removeProperty('opacity')
      prints[s.i]?.style.removeProperty('opacity')
    }
    shows = []
    morphing = chars.map(() => false)
    landing = chars.map(() => false)
  }

  /**
   * Zeichen `order` von der geschriebenen in die gedruckte Fassung: alle gemeinsam als Morph, wo er fertig ist; sonst
   * (oder bei „Bewegung reduzieren“) überblenden
   */
  async function land(order: number[], mine: number) {
    const ready: { i: number; m: Morph }[] = []
    if (!still()) {
      const timeout = sleep(MORPH_WAIT_MS).then(() => null)
      const got = await Promise.all(order.map((i) => (usable[i] && morphs[i] ? Promise.race([morphs[i].job, timeout]) : null)))
      if (destroyed || mine !== run) return
      got.forEach((m, k) => m && ready.push({ i: order[k], m }))
    }
    stopShows()
    const dpr = Math.min(3, window.devicePixelRatio || 1)
    const now = ready.flatMap(({ i, m }) => {
      const box = boxes[i]
      const print = prints[i]
      const host = hosts[i]
      if (!box || !print || !host) return []
      const cv = document.createElement('canvas')
      const { x0, y0, L } = m.place
      // auf ganze Gerätepixel des Bildschirms legen, den Rest verschiebt der Player
      const b = box.getBoundingClientRect()
      const snapTo = (v: number, at: number) => Math.round((at + v) * dpr) / dpr - at
      const left = snapTo(x0, b.left)
      const top = snapTo(y0, b.top)
      const side = Math.round(L * dpr) / dpr
      cv.width = cv.height = Math.round(L * dpr)
      cv.setAttribute('aria-hidden', 'true')
      Object.assign(cv.style, {
        position: 'absolute',
        left: `${left}px`,
        top: `${top}px`,
        width: `${side}px`,
        height: `${side}px`,
        pointerEvents: 'none',
        opacity: '0',
      })
      const player = MorphPlayer.create(cv, m.frames)
      if (!player) return []
      player.shift((left - x0) / L, (top - y0) / L)
      box.append(cv)
      shows.push({ i, cv, player })
      const rgb = rgbOf(getComputedStyle(print).color)
      player.draw(0, rgb)
      return [{ i, cv, player, rgb, host, print }]
    })
    if (!now.length) return void (inked = chars.map(() => false))
    // Ablauf in Bildern, damit jede Übergabe gleitet: Je nach Gerät liegen geschriebenes Zeichen, Morph und Schrift um
    // Bruchteile eines Pixels auseinander. Darum blendet die neue Fassung jeweils erst darüber ein und die alte darunter
    // aus; dazwischen läuft der Morph. Die übrigen Zeichen blenden wie bisher über.
    const H = HANDOFF_MS
    const T = [H, 2 * H, 2 * H + MORPH_MS, 2 * H + MORPH_MS + FADE_MS, 2 * H + MORPH_MS + 2 * FADE_MS]
    const set = (el: HTMLElement, a: number) => (el.style.opacity = String(a))
    let gone = false
    let landed = false
    const t0 = performance.now()
    await new Promise<void>((done) => {
      const step = (t: number) => {
        if (destroyed || mine !== run) return done()
        const e = t - t0
        const k = (from: number, len: number) => Math.min(1, Math.max(0, (e - from) / len))
        if (!gone && e >= T[0]) {
          gone = true
          morphing = chars.map((_, i) => now.some((r) => r.i === i))
          inked = chars.map(() => false)
        }
        if (!landed && e >= T[2]) {
          landed = true
          landing = chars.map((_, i) => now.some((r) => r.i === i))
          morphing = chars.map(() => false)
        }
        for (const r of now) {
          set(r.cv, k(0, H) * (1 - k(T[3], FADE_MS)))
          set(r.host, 1 - k(T[0], H))
          set(r.print, k(T[2], FADE_MS))
          r.player.draw(k(T[1], MORPH_MS), r.rgb)
        }
        if (e < T[4]) requestAnimationFrame(step)
        else done()
      }
      requestAnimationFrame(step)
    })
    if (mine !== run) return
    stopShows()
  }

  onMount(() => {
    const animate = autoWrite()
    let ready = false
    // lädt es zu lange, steht gleich die Druckschrift da
    const timer = animate ? setTimeout(() => !ready && (run++, (inked = chars.map(() => false))), WAIT_MS) : 0
    void (async () => {
      await document.fonts?.ready
      const ok = await load()
      ready = true
      clearTimeout(timer)
      if (destroyed || !animate || run > 0) return
      if (!ok) return void (inked = chars.map(() => false))
      // der graue Umriss steht gleich da; schreiben erst, wenn das Wort im Bild steht (nicht, während die Seite oder
      // Aufgabe noch hereingleitet)
      const budget = charBudget(chars.length)
      const pace = (i: number) => strokePace(((datas[i] as { strokes?: unknown[] }).strokes ?? []).length, budget)
      const outlined = chars.map((_, i) => (usable[i] ? create(i, pace(i)) : null))
      inked = chars.map((_, i) => usable[i])
      await settled()
      if (destroyed || run > 0) return
      await write(
        chars.map((_, i) => i),
        pace,
        outlined,
      )
    })()
    return () => clearTimeout(timer)
  })

  onDestroy(() => {
    destroyed = true
    run++
    stopShows()
    for (const w of writers) w?.cancelQuiz()
  })

  /** Antippen: dieses Zeichen ruhig noch einmal schreiben */
  async function replay(i: number) {
    if (!(await load()) || !usable[i]) return
    await write([i], () => REPLAY)
  }

  /** Pinsel-Taste: das ganze Wort ruhig noch einmal schreiben */
  export async function replayAll() {
    if (!(await load())) return
    await write(
      chars.map((_, i) => i),
      () => REPLAY,
    )
  }

  // Farben folgen „Töne farbig“ und dem Farbschema
  $effect(() => {
    void tones
    void app.settings.theme
    writers.forEach((w, i) => w?.updateColor('strokeColor', colorOf(i)))
  })
</script>

<div class="word" role="group" aria-label={s} lang="zh-Hans">
  {#each groups as g, gi (gi)}
    <div class="part">
      <div class="chars">
        {#each g.idx as i (i)}
          {@const ch = chars[i]}
          <button
            class="ch"
            class:inked={inked[i]}
            class:morphing={morphing[i]}
            class:landing={landing[i]}
            bind:this={boxes[i]}
            aria-label="Strichfolge von {ch} abspielen"
            title="Strichfolge abspielen"
            onclick={() => replay(i)}
          >
            <span class="print {toneClass(tones?.[i]?.tone) ?? ''}" bind:this={prints[i]} aria-hidden="true"
              >{ch}<i class="base" bind:this={bases[i]}></i></span
            >
            <div class="host" bind:this={hosts[i]} style:transform={fits[i]} aria-hidden="true"></div>
          </button>
        {/each}
      </div>
      {#if g.de}<span class="part-de" class:fn={g.de.startsWith('(')} lang="de">{g.de}</span>{/if}
    </div>
  {/each}
</div>

<style>
  .word {
    display: flex;
    justify-content: center;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 2px 0.16em;
    font-family: var(--font-zh);
    font-size: clamp(4.5rem, 20vw, 7rem);
  }
  /* Lektion im Querformat: wächst mit der Höhe (app.css, „Lektion im Querformat“) */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 340px) {
    :global(.ex-page) .word {
      font-size: clamp(4.5rem, 16vh, 9rem);
      justify-content: flex-start;
    }
  }
  .part {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .chars {
    display: flex;
  }
  .ch {
    position: relative;
    width: 1em;
    height: 1.1em;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    line-height: 1.1;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .ch:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
    border-radius: 8px;
  }
  .print {
    display: block;
    opacity: 1;
    transition: opacity 0.45s ease;
  }
  /* Grundlinie des gedruckten Zeichens (zum Messen) */
  .base {
    display: inline-block;
    width: 0;
    height: 0;
    vertical-align: baseline;
  }
  .host {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: 0 0;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.45s ease;
  }
  .ch.inked .print {
    opacity: 0;
    transition-duration: 0.12s;
  }
  .ch.inked .host {
    opacity: 1;
    transition-duration: 0.12s;
  }
  /* Morph (lib/ink-morph): Die Deckkraft der Fassungen setzt der Ablauf Bild für Bild, die Schrift liegt am Ende oben */
  .ch.morphing .print,
  .ch.morphing .host,
  .ch.landing .print {
    transition: none;
  }
  .ch.morphing .print {
    opacity: 0;
  }
  .ch.landing .print {
    position: relative;
    z-index: 1;
  }
  /* Bedeutung des Teils: höchstens so breit wie seine Zeichen, sonst umbrechen */
  .part-de {
    width: 0;
    min-width: 100%;
    margin-top: -0.1rem;
    font-family: var(--font);
    font-size: 0.85rem;
    line-height: 1.25;
    text-align: center;
    color: var(--muted);
    text-wrap: balance;
  }
  .part-de.fn {
    font-style: italic;
  }
</style>
