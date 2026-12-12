<script lang="ts">
  // Schriftgröße in den Optionen (lib/text-size.ts, eine Zeile in der Liste „Darstellung“): ein Regler mit fünf festen Stufen, darüber eine Vorschau mit einem
  // Satz aus dem Kurs (Zeichen mit Pinyin, darunter die Übersetzung), in „Töne farbig“, wenn das an ist. Beim Ziehen
  // wächst nur die Vorschau; die ganze App übernimmt die Stufe beim Loslassen, mit den Pfeiltasten sofort. Die Vorschau
  // hält den Platz der größten Stufe frei, damit der Regler beim Ziehen nicht unter dem Finger wegrutscht, und beim
  // Übernehmen bleibt er an seiner Stelle auf dem Bildschirm, während die Seite darüber wächst oder schrumpft. Das kleine
  // und das große A an den Enden gehen eine Stufe zurück oder vor (auf iOS lässt sich die Leiste nur ziehen, nicht
  // antippen).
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
    previewSentence,
    textScale,
    textSizeAt,
    textSizeIndex,
    textSizeLabel,
    type TextSize,
  } from '../lib/text-size'
  import { syllableColors, toneClass } from '../lib/tones/tone-colors'

  /** Stufe in der Vorschau: folgt dem Regler schon beim Ziehen */
  let shown = $state<TextSize>(app.settings.textSize)
  let slider = $state<HTMLInputElement | null>(null)

  const index = $derived(textSizeIndex(shown))
  const last = TEXT_SIZES.length - 1
  /** Schrift der Vorschau und Platz der größten Stufe, beide gemessen an der Schrift, die gerade gilt */
  const sampleScale = $derived(textScale(shown) / textScale(app.settings.textSize))
  const roomScale = $derived(textScale(LARGEST_TEXT_SIZE) / textScale(app.settings.textSize))

  const sentence = $derived(course.data ? previewSentence(course.data.sentences) : undefined)
  const groups = $derived(sentence ? wrapGroups(sentenceParts(sentence, (k) => course.data?.words.get(k))) : [])

  /** Stufe für die ganze App übernehmen; der Regler bleibt dabei an seiner Stelle auf dem Bildschirm */
  async function commit(size: TextSize) {
    shown = size
    if (size === app.settings.textSize) return
    const before = slider?.getBoundingClientRect().top
    app.settings.textSize = size
    applyTheme()
    await tick()
    if (slider && before !== undefined) window.scrollBy(0, slider.getBoundingClientRect().top - before)
    await saveSettings()
  }

  const valueOf = (e: Event & { currentTarget: HTMLInputElement }) => textSizeAt(Number(e.currentTarget.value))
</script>

<div class="stack text-size">
  <div class="head">
    <span class="title" id="text-size-title">Schriftgröße</span>
    <span class="level muted">{textSizeLabel(shown)}</span>
  </div>
  <div class="preview" style:--room={roomScale} aria-hidden="true">
    {#if sentence}
      <div class="sample" style:font-size="calc(1rem * {sampleScale})">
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
    <div class="track" style:--i={index} style:--n={last}>
      <span class="rail" aria-hidden="true"
        ><span class="fill"></span>{#each TEXT_SIZES as size, k (size)}<span class="tick" class:on={k <= index} style:--k={k}></span>{/each}</span
      >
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
