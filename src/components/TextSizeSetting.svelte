<script lang="ts">
  // Schriftgröße in den Optionen (lib/text-size.ts, eine Zeile in der Liste „Darstellung“): ein Regler mit fünf festen Stufen, darüber eine Vorschau mit einem
  // Satz aus dem Kurs (Zeichen mit Pinyin, darunter die Übersetzung), in „Töne farbig“, wenn das an ist. Beim Ziehen
  // wächst nur die Vorschau; die ganze App übernimmt die Stufe beim Loslassen, mit den Pfeiltasten sofort. Die Vorschau
  // hält den Platz der größten Stufe frei, damit der Regler beim Ziehen nicht unter dem Finger wegrutscht, und beim
  // Übernehmen bleibt er an seiner Stelle auf dem Bildschirm, während die Seite darüber wächst oder schrumpft (sie steht
  // dabei verschoben und scrollt erst am Ende, siehe commit). Das kleine
  // und das große A an den Enden gehen eine Stufe zurück oder vor.
  // Der Knopf ist ein Tropfen wie die Markierung der Auswahlfelder (lib/liquid.ts): Gegriffen hebt er sich, folgt dem
  // Finger stufenlos, dehnt sich mit dem Tempo, prallt an den Enden ab und staucht sich dort, und er rastet beim
  // Loslassen wabbelnd in der nächsten Stufe ein; ein Tipp
  // auf die Leiste lässt ihn dorthin gleiten. Ziehen und Tippen übernimmt die Leiste selbst, der eigentliche Regler
  // darunter bleibt für Tastatur und Bildschirmleser.
  // Die Vorschau rechnet in em: Ihre Schrift ist die des Wurzelelements bei der gezeigten Stufe, und ihre Größen
  // entsprechen denen in rem von SentenceText (Pinyin 0.8, Zeichen 1.9) und der Grundschrift (1.0625).
  import { tick } from 'svelte'
  import { course } from '../lib/course.svelte'
  import { numSyllableToMarked } from '../lib/pinyin/pinyin'
  import { marked } from '../lib/pinyin/tone-shift'
  import { sentenceParts, wrapGroups } from '../lib/sentence'
  import { app, applyTheme, saveSettings } from '../lib/state.svelte'
  import {
    LARGEST_TEXT_SIZE,
    TEXT_SIZES,
    holdAt,
    previewSentence,
    rootFontSize,
    textSizeAt,
    textSizeBetween,
    textSizeIndex,
    textSizeLabel,
    type TextSize,
  } from '../lib/text-size'
  import { syllableColors, toneClass } from '../lib/tones/tone-colors'
  import { STALL_MS, leanShift, liquid, overrun, pickIndex, shapeOf, wallShift } from '../lib/liquid'
  import { shockWave } from '../lib/shock'
  import { FIRM } from '../lib/glide'
  import { still } from '../lib/motion'
  import { shiftPages } from '../lib/edge-bounce'
  import { haptic } from '../lib/haptics'

  /** Stufe in der Vorschau: folgt dem Regler schon beim Ziehen */
  let shown = $state<TextSize>(app.settings.textSize)
  let slider = $state<HTMLInputElement | null>(null)

  const index = $derived(textSizeIndex(shown))
  const last = TEXT_SIZES.length - 1

  /**
   * Die Stufen bleiben, die Übergänge fließen: Die Vorschau wächst stufenlos mit dem Knopf (`live`, auch zwischen den
   * Stufen), und beim Übernehmen gleitet die Schrift der ganzen App in die neue Stufe (`rootNow`). Beides wird je Bild
   * direkt gesetzt, nicht über Svelte.
   */
  let live: number = app.settings.textSize
  let rootNow: number = app.settings.textSize
  let preview = $state<HTMLElement | null>(null)
  let sample = $state<HTMLElement | null>(null)
  /** Schrift der Vorschau und Platz der größten Stufe, gemessen an der Schrift, die gerade am Wurzelelement gilt */
  const paint = () => {
    sample?.style.setProperty('font-size', `calc(1rem * ${live / rootNow})`)
    preview?.style.setProperty('--room', `${LARGEST_TEXT_SIZE / rootNow}`)
  }
  $effect(() => {
    if (preview && sample) paint()
  })
  /** gerade gleitet die Schrift der App */
  let gliding = false
  // Stufe von anderswo geändert (Abgleich mit einem anderen Gerät): ohne Gleiten übernehmen
  $effect(() => {
    const size = app.settings.textSize
    if (!gliding && size !== rootNow) {
      rootNow = size
      paint()
    }
  })

  /** so lange (ms) gleitet die Schrift der App von einer Stufe zur nächsten */
  const ROOT_MS = 320
  let rootRaf = 0
  /** Schrift des Wurzelelements weich von `rootNow` zu `size`; der Regler bleibt dabei an seiner Stelle */
  function glideRoot(size: TextSize, keep: () => void): Promise<void> {
    cancelAnimationFrame(rootRaf)
    const from = rootNow
    const root = document.documentElement
    if (still() || from === size) {
      rootNow = size
      paint()
      return Promise.resolve()
    }
    const t0 = performance.now()
    gliding = true
    return new Promise((done) => {
      // kommen keine Bilder (Stromsparen, App im Hintergrund), steht die Schrift trotzdem gleich auf der neuen Stufe
      const guard = setTimeout(() => {
        cancelAnimationFrame(rootRaf)
        step(t0 + ROOT_MS)
      }, ROOT_MS + STALL_MS)
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ROOT_MS)
        // weich an- und auslaufen (wie ease-in-out), ohne Überschwingen: Text, der wabbelt, liest sich schlecht
        const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
        rootNow = from + (size - from) * e
        root.style.fontSize = rootFontSize(rootNow)
        paint()
        keep()
        if (t < 1) rootRaf = requestAnimationFrame(step)
        else {
          clearTimeout(guard)
          gliding = false
          done()
        }
      }
      rootRaf = requestAnimationFrame(step)
    })
  }

  const sentence = $derived(course.data ? previewSentence(course.data.sentences) : undefined)
  const groups = $derived(sentence ? wrapGroups(sentenceParts(sentence, (k) => course.data?.words.get(k))) : [])

  /**
   * Stufe für die ganze App übernehmen; die Schrift gleitet hinüber, der Regler bleibt an seiner Stelle. Dafür steht die
   * Seite während des Gleitens verschoben (`holdAt`, `shiftPages`) und scrollt erst am Ende einmal; `data-resize` am
   * Wurzelelement schaltet so lange die Scroll-Verankerung des Browsers (app.css) und den federnden Rand ab.
   */
  async function commit(size: TextSize) {
    shown = size
    if (size === app.settings.textSize) return
    const root = document.documentElement
    const se = document.scrollingElement ?? root
    // gemessen, wie der Regler gerade zu sehen ist (auch mitten in einem früheren Gleiten, dann samt Verschiebung)
    const before = slider?.getBoundingClientRect().top
    let target: number | null = null
    // Die Seite behält ihre Höhe, bis sie am Ende scrollt: Schrumpft sie unten am Ende, würde der Browser sonst schon
    // unterwegs zurückscrollen. Gerechnet wird mit ihrer eigentlichen Höhe (body, dazu was außerhalb liegt).
    const extra = se.scrollHeight - document.body.offsetHeight
    if (!root.style.minHeight) root.style.minHeight = `${se.scrollHeight}px`
    const keep = () => {
      if (!slider || before === undefined) return
      shiftPages(0)
      const drift = slider.getBoundingClientRect().top - before
      const hold = holdAt(se.scrollTop, drift, document.body.offsetHeight + extra - window.innerHeight)
      shiftPages(hold.shift)
      target = hold.scroll
    }
    root.dataset.resize = 'text'
    gliding = !still()
    app.settings.textSize = size
    await glideRoot(size, keep)
    applyTheme()
    await tick()
    keep()
    root.style.minHeight = ''
    shiftPages(0)
    if (target !== null) window.scrollTo(0, target)
    // das Scroll-Ereignis dieses Sprungs kommt vor dem nächsten Bild; erst danach federt der Rand wieder
    requestAnimationFrame(() => {
      if (!gliding && root.dataset.resize === 'text') delete root.dataset.resize
    })
    await saveSettings()
  }

  const valueOf = (e: Event & { currentTarget: HTMLInputElement }) => textSizeAt(Number(e.currentTarget.value))

  /** Knopf (28 px) als Tropfen auf der Leiste: Mitte je Stufe, gefüllt bis zu seiner Mitte */
  const THUMB = 28
  /** der Tropfen steht (bis dahin zeigt der eigentliche Regler seinen Knopf) */
  let knobReady = $state(false)
  /** erst ab so viel Weg (px) wird aus einem Tipp ein Ziehen */
  const SLOP = 6

  function knobDrag(track: HTMLElement) {
    const knob = track.querySelector<HTMLElement>('.knob')!
    const fill = track.querySelector<HTMLElement>('.fill')!
    const centers = () => TEXT_SIZES.map((_, k) => THUMB / 2 + ((track.clientWidth - THUMB) * k) / last)
    const drop = liquid((b) => {
      const s = shapeOf(b, THUMB, FIRM.jelly)
      knob.style.transform = `translate(${b.x + leanShift(b, THUMB * s.grow) + wallShift(b, drop.target, THUMB * s.grow, THUMB) - THUMB / 2}px, -50%) scale(${s.w / THUMB}, ${s.sy})`
      knob.classList.toggle('lifted', b.lift > 0.35)
      fill.style.width = `${Math.max(0, b.x)}px`
      // die Vorschau wächst stufenlos mit dem Knopf
      const c = centers()
      live = textSizeBetween(((b.x - c[0]) / (c[last] - c[0] || 1)) * last)
      paint()
    }, undefined, (side, v) => {
      shock.hit(side, v)
      line.hit(side, v)
    })
    // an den Rand gestoßen: ein Wulst läuft durch den Knopf (klein, daher kräftiger) und die rote Linie entlang; ruhig
    // wie die Auswahlfelder (`FIRM`)
    const shock = shockWave(knob, 1.8 * FIRM.shock)
    const line = shockWave(fill, 3.5 * FIRM.shock, false)
    const at = (k: number) => drop.set({ x: centers()[k], w: THUMB, held: false, lo: centers()[0], hi: centers()[last] }, !drop.body)
    knobReady = true

    let grab: { id: number; x: number; y: number; moved: boolean; off: number } | null = null
    const inTrack = (clientX: number) => clientX - track.getBoundingClientRect().left
    const nearest = () => pickIndex(centers(), drop.body?.x ?? 0, 0)

    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0 || !drop.body) return
      const onKnob = Math.abs(inTrack(e.clientX) - drop.body.x) <= THUMB * 0.8
      grab = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, off: onKnob ? drop.body.x - inTrack(e.clientX) : 0 }
      if (onKnob) drop.set({ x: drop.body.x, lift: 1, held: true })
    }
    const move = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return
      const dx = e.clientX - grab.x
      const dy = e.clientY - grab.y
      if (!grab.moved) {
        if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return
        if (Math.abs(dy) > Math.abs(dx)) return cancel(e)
        grab.moved = true
        try {
          track.setPointerCapture(e.pointerId)
        } catch {
          // schon losgelassen
        }
      }
      const c = centers()
      // über das Ende hinaus: Der Knopf bleibt am Rand und staucht sich
      const raw = inTrack(e.clientX) + grab.off
      const x = Math.max(c[0], Math.min(c[last], raw))
      drop.set({ x: x + overrun(raw - x, THUMB), lo: c[0], hi: c[last], held: true, lift: 1 })
      const next = textSizeAt(nearest())
      // an jeder Stufe eine Rast (kurzes Vibrieren, wo das Gerät es kann)
      if (next !== shown) haptic('tap')
      shown = next
    }
    const up = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return
      const g = grab
      grab = null
      const b = drop.body!
      const k = g.moved ? pickIndex(centers(), b.x, b.v) : pickIndex(centers(), inTrack(e.clientX), 0)
      drop.set({ x: centers()[k], w: THUMB, held: false })
      void commit(textSizeAt(k))
    }
    const cancel = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return
      grab = null
      shown = app.settings.textSize
      drop.set({ x: centers()[textSizeIndex(shown)], held: false, lift: 0 })
    }
    track.addEventListener('pointerdown', down)
    track.addEventListener('pointermove', move)
    track.addEventListener('pointerup', up)
    track.addEventListener('pointercancel', cancel)
    // Breite geändert: ohne Bewegung an die Stelle
    const ro = new ResizeObserver(() => !grab && drop.set({ x: centers()[index], w: THUMB, held: false }, true))
    ro.observe(track)
    // Stufe von außen (Tastatur, A-Knöpfe): hinübergleiten
    $effect(() => {
      const k = index
      if (!grab) (still() ? drop.set({ x: centers()[k], w: THUMB, held: false }, true) : at(k))
    })
    return () => {
      drop.stop()
      shock.stop()
      line.stop()
      ro.disconnect()
      track.removeEventListener('pointerdown', down)
      track.removeEventListener('pointermove', move)
      track.removeEventListener('pointerup', up)
      track.removeEventListener('pointercancel', cancel)
      knobReady = false
    }
  }
</script>

<div class="stack text-size">
  <div class="head">
    <span class="title" id="text-size-title">Schriftgröße</span>
    <span class="level muted">{textSizeLabel(shown)}</span>
  </div>
  <div class="preview" bind:this={preview} aria-hidden="true">
    {#if sentence}
      <div class="sample" bind:this={sample}>
        <p class="zh" lang="zh-Hans">
          {#each groups as g, gi (gi)}<span class="group"
              >{#each g as p, i (i)}{#if p.kind === 'punct'}<span class="ch"><span class="py">&nbsp;</span><span class="hz">{p.text}</span></span
                  >{:else}{@const tones = app.settings.toneColors ? syllableColors(p.chars.map((c) => c.syl)) : []}{#each p.chars as c, j (j)}<span
                      class="ch"
                      ><span class="py" class:shift={marked(c)}>{c.syl ? numSyllableToMarked(c.syl) : ' '}</span><span class="hz {toneClass(tones[j]) ?? ''}"
                        >{c.ch}</span
                      ></span
                    >{/each}{/if}{/each}</span
            >{/each}
        </p>
        <p class="de">{sentence.de}</p>
      </div>
    {/if}
  </div>
  <div class="slider-row">
    <button class="end small-a" aria-label="Kleiner" disabled={index === 0} onclick={() => commit(textSizeAt(index - 1))}>A</button>
    <div class="track" class:ready={knobReady} style:--i={index} style:--n={last} data-liquid {@attach knobDrag}>
      <span class="rail" aria-hidden="true"
        ><span class="fill"></span>{#each TEXT_SIZES as size, k (size)}<span class="tick" class:on={k <= index} style:--k={k}></span>{/each}</span
      >
      <span class="knob" aria-hidden="true"></span>
      <input
        type="range"
        min="0"
        max={last}
        step="1"
        value={index}
        bind:this={slider}
        aria-labelledby="text-size-title"
        aria-valuetext={textSizeLabel(shown)}
        oninput={(e) => (shown = valueOf(e))}
        onchange={(e) => commit(valueOf(e))}
      />
    </div>
    <button class="end big-a" aria-label="Größer" disabled={index === last} onclick={() => commit(textSizeAt(index + 1))}>A</button>
  </div>
  <span class="muted small">Gilt für Texte, Zeichen und Pinyin in der ganzen App.</span>
</div>

<style>
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  /* wie die übrigen Zeilen der Optionen, in deren Liste der Regler steht */
  .title {
    font-weight: 600;
  }
  .level {
    font-size: 0.875rem;
    font-weight: 600;
  }
  /* Vorschau: Platz für die größte Stufe (Inhalt etwa 5,1 Schrifthöhen), Inhalt mittig */
  .preview {
    min-height: calc(var(--room) * 5.1rem + 28px);
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 14px 12px;
    border-radius: 14px;
    background: var(--surface-2);
    overflow-wrap: anywhere;
  }
  .sample p {
    margin: 0;
    text-align: center;
  }
  .zh {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: center;
    line-height: 1.1;
  }
  .group {
    display: inline-flex;
    align-items: flex-end;
    padding: 0 0.12em;
  }
  .ch {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
  }
  .py {
    font-size: 0.8em;
    min-height: 1.1em;
    color: var(--muted);
    white-space: nowrap;
    font-family: var(--font);
  }
  .py.shift {
    color: var(--shift);
    font-weight: 600;
  }
  .hz {
    font-family: var(--font-zh);
    font-size: 1.9em;
  }
  .de {
    margin-top: 0.5em !important;
    font-size: 1.0625em;
    line-height: 1.45;
  }
  .slider-row {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  /* kleines und großes A: feste Größe, sie sind Zeichen für die Richtung */
  .end {
    flex-shrink: 0;
    width: 40px;
    height: 44px;
    border: none;
    border-radius: 10px;
    background: transparent;
    color: var(--ink);
    font-family: var(--font);
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
  }
  .end:disabled {
    color: var(--muted);
    opacity: 0.45;
    cursor: default;
  }
  .end:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .small-a {
    font-size: 14px;
  }
  .big-a {
    font-size: 24px;
  }
  /* Regler: Leiste mit Punkten an den Stufen, gefüllt bis zur Stufe, darüber der Knopf (28 px) des eigentlichen
     Reglers, dessen eigene Leiste unsichtbar ist. Die Mitte des Knopfs läuft von thumb/2 bis 100 % − thumb/2. */
  .track {
    --thumb: 28px;
    position: relative;
    flex: 1;
    min-width: 0;
  }
  .rail {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 6px;
    margin-top: -3px;
    border-radius: 3px;
    background: var(--line);
  }
  .fill {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: calc(var(--thumb) / 2 + (100% - var(--thumb)) * var(--i) / var(--n));
    border-radius: 3px;
    background: var(--accent);
  }
  .tick {
    position: absolute;
    top: 50%;
    left: calc(var(--thumb) / 2 + (100% - var(--thumb)) * var(--k) / var(--n));
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--muted);
    opacity: 0.6;
    transform: translate(-50%, -50%);
  }
  .tick.on {
    background: var(--surface);
    opacity: 0.85;
  }
  /* der Knopf als Tropfen (knobDrag): liegt über der Leiste, Lage und Form setzt das Skript; bis dahin zeigt der
     eigentliche Regler seinen Knopf selbst */
  .knob {
    display: none;
    position: absolute;
    z-index: 1;
    left: 0;
    top: 50%;
    width: var(--thumb);
    height: var(--thumb);
    border-radius: 999px;
    background: #fff;
    box-shadow:
      0 1px 4px rgb(0 0 0 / 0.3),
      0 0 0 1px rgb(0 0 0 / 0.06);
    pointer-events: none;
    transform-origin: 50% 50%;
    will-change: transform;
    transition:
      background-color 0.25s ease-out,
      box-shadow 0.25s ease-out;
  }
  .knob:global(.lifted) {
    box-shadow:
      0 6px 16px rgb(0 0 0 / 0.24),
      0 0 0 1px rgb(0 0 0 / 0.06);
  }
  .track.ready .knob {
    display: block;
  }
  .track.ready {
    cursor: pointer;
  }
  /* Ziehen und Tippen nimmt die Leiste an; der Regler bleibt für Tastatur und Bildschirmleser, sein Knopf unsichtbar */
  .track.ready input[type='range'] {
    pointer-events: none;
  }
  .track.ready input[type='range']::-webkit-slider-thumb {
    opacity: 0;
  }
  .track.ready input[type='range']::-moz-range-thumb {
    opacity: 0;
  }
  input[type='range'] {
    position: relative;
    display: block;
    width: 100%;
    height: 44px;
    margin: 0;
    background: transparent;
    -webkit-appearance: none;
    appearance: none;
    cursor: pointer;
  }
  input[type='range']:focus {
    outline: none;
  }
  input[type='range']:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
    border-radius: 12px;
  }
  input[type='range']::-webkit-slider-runnable-track {
    height: 6px;
    background: transparent;
  }
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: var(--thumb);
    height: var(--thumb);
    margin-top: -11px;
    border-radius: 50%;
    border: none;
    background: #fff;
    box-shadow:
      0 1px 4px rgb(0 0 0 / 0.3),
      0 0 0 1px rgb(0 0 0 / 0.06);
  }
  input[type='range']::-moz-range-track {
    height: 6px;
    background: transparent;
  }
  input[type='range']::-moz-range-thumb {
    width: var(--thumb);
    height: var(--thumb);
    border-radius: 50%;
    border: none;
    background: #fff;
    box-shadow:
      0 1px 4px rgb(0 0 0 / 0.3),
      0 0 0 1px rgb(0 0 0 / 0.06);
  }
</style>
