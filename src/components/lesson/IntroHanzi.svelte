<script lang="ts">
  // Die großen Zeichen der Karte „Neues Wort“: Es gibt jedes Zeichen nur einmal. Beim Erscheinen schreibt es sich mit
  // Hanzi Writer selbst, Zeichen nach Zeichen, zusammen etwa 1,5 s (lib/stroke-pace.ts), und geht danach weich in die
  // Druckschrift über, die man überall sonst sieht. Das geschriebene Zeichen liegt dabei genau auf dem gedruckten
  // (Tintenrahmen beider Fassungen gemessen, lib/ink-fit.ts), damit nichts springt. Ein Tipp auf ein Zeichen schreibt
  // es ruhig noch einmal (REPLAY), replayAll() (Pinsel-Taste in WordIntro) das ganze Wort. Mit „Töne farbig“ schreibt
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
    return {
      x0: origin - m.actualBoundingBoxLeft - b.left,
      x1: origin + m.actualBoundingBoxRight - b.left,
      y0: baseline - m.actualBoundingBoxAscent - b.top,
      y1: baseline + m.actualBoundingBoxDescent - b.top,
    }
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
    writing = true
    inked = chars.map((_, i) => order.includes(i) && usable[i])
    const ws = ready ?? order.map((i) => (usable[i] ? create(i, paceOf(i)) : null))
    for (const w of ws) {
      if (destroyed || mine !== run) return
      if (w) await w.animateCharacter()
    }
    await sleep(HOLD_MS)
    if (destroyed || mine !== run) return
    inked = chars.map(() => false)
    writing = false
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
