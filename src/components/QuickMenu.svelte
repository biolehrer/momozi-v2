<script lang="ts">
  // Zahnrad oben rechts in Lektionen, Geschichten, Gesprächen und den Runden unter „Zeichen üben“ (dort mit „Gerade nicht
  // hören“ für die Runde, views/zeichen/Practice.svelte und Sketch.svelte): ein kleines Fenster für Einstellungen, die man mitten
  // in einer Übung umstellen möchte, knapp gehalten (ausführlich erklärt in den Optionen): die Pinyin-Stufe
  // (lib/pinyin/pinyin-mode.ts) als Umschalter in einer Zeile und „Töne farbig“ (Zeichen in Tonfarben, lib/tones/tone-colors.ts).
  // Weitere Punkte kommen als eigene Zeile dazu: die Stimme (Frau oder Mann, lib/audio/audio-voice.ts), sobald die
  // Audiodatenbank eine Männerstimme anbietet. In Lektionen gibt es „Gerade nicht hören“ (lib/audio/hearing.svelte.ts): Es
  // gilt nur für die laufende Runde, eine kleine Zeile sagt, dass es eher ein Notbehelf ist, und solange es an ist,
  // (in Gesprächen gilt es nur für das Gespräch und hält das automatische Abspielen der Zeilen an)
  // trägt das Zahnrad einen durchgestrichenen Lautsprecher. Sprechübungen haben bewusst keinen Schalter, nur „Ich kann
  // gerade nicht sprechen“ in der Übung selbst. Im Abschlusstest ist Pinyin vor dem Start für den ganzen Versuch gewählt
  // (fixedPinyin): Statt des Umschalters steht dort nur, was gilt.
  // Eine Wahl wirkt sofort, das Fenster bleibt offen, damit man sieht, was sich ändert; es schließt mit dem Zahnrad,
  // mit Escape, mit Antippen außerhalb oder wenn der Fokus es verlässt. Pfeiltasten wählen in Pinyin-Stufe und Stimme
  // wie bei Optionsfeldern. Tasten im Fenster erreichen die Übung dahinter nicht (1–4, Enter).
  import { tick } from 'svelte'
  import Icon from './Icon.svelte'
  import { glide } from '../lib/glide'
  import { SNAPPY, enter, leave } from '../lib/motion'
  import { audio, offersVoice } from '../lib/audio/audio.svelte'
  import type { WordVoice } from '../lib/audio/audio-voice'
  import { PINYIN_MODES, type PinyinMode } from '../lib/pinyin/pinyin-mode'
  import { currentAutoStatusShort, setPinyinMode } from '../lib/pinyin/pinyin-mode.svelte'
  import { app, saveSettings, setVoice } from '../lib/state.svelte'

  let {
    open = $bindable(false),
    hearingPaused = false,
    onhearing,
    hearingNote = 'Nur für diese Runde, eher ein Notbehelf.',
    fixedPinyin,
    level,
  }: {
    open?: boolean
    /** „Gerade nicht hören“ ist an */
    hearingPaused?: boolean
    /** in Lektionen und Gesprächen: schaltet „Gerade nicht hören“ für die laufende Runde bzw. das Gespräch */
    onhearing?: (paused: boolean) => void
    /** kleine Zeile unter „Gerade nicht hören“ */
    hearingNote?: string
    /** Abschlusstest: Pinyin ist für den Versuch fest gewählt (an oder aus) */
    fixedPinyin?: boolean
    /** HSK-Stufe des Inhalts: Ab HSK 3 sagt der Stand von „Automatisch“, dass es strenger greift */
    level?: number
  } = $props()

  const LABEL: Record<PinyinMode, string> = { immer: 'Immer', automatisch: 'Automatisch', aus: 'Aus' }
  const VOICES: { id: WordVoice; label: string }[] = [
    { id: 'f', label: 'Frau' },
    { id: 'm', label: 'Mann' },
  ]
  /** Umschalter nur, wenn die Audiodatenbank die Männerstimme anbietet */
  const voiceChoice = $derived(audio.ready && offersVoice('m'))

  let root = $state<HTMLElement | null>(null)
  let button = $state<HTMLButtonElement | null>(null)
  let panel = $state<HTMLElement | null>(null)

  const radios = () => [...(panel?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])]

  async function show() {
    open = true
    await tick()
    radios()
      .find((el) => el.getAttribute('aria-checked') === 'true')
      ?.focus()
  }

  function hide(refocus = true) {
    open = false
    if (refocus) button?.focus()
  }

  async function choose(mode: PinyinMode) {
    await setPinyinMode(mode)
  }

  async function setToneColors(on: boolean) {
    app.settings.toneColors = on
    await saveSettings()
  }

  function onkeydown(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      return hide()
    }
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    // Pfeiltasten bleiben in der Gruppe (Pinyin-Stufe oder Stimme), in der der Fokus steht
    const active = document.activeElement as HTMLElement | null
    const group = active?.closest('[role="radiogroup"]')
    if (!step || !active || !group) return
    const list = [...group.querySelectorAll<HTMLElement>('[role="radio"]')]
    const i = list.indexOf(active)
    if (i < 0) return
    e.preventDefault()
    const next = list[(i + step + list.length) % list.length]
    next.focus()
    next.click()
  }

  function onpointerdown(e: PointerEvent) {
    if (open && root && !root.contains(e.target as Node)) hide(false)
  }

  /** Fokus verlässt das Fenster (Tab): schließen */
  function onfocusout(e: FocusEvent) {
    const to = e.relatedTarget as Node | null
    if (open && to && root && !root.contains(to)) hide(false)
  }
</script>

<svelte:window {onpointerdown} />

<div class="quick" bind:this={root} {onfocusout}>
  <button
    class="icon-btn"
    class:open
    bind:this={button}
    aria-label={hearingPaused ? 'Einstellungen, gerade nicht hören ist an' : 'Einstellungen'}
    title="Einstellungen"
    aria-haspopup="dialog"
    aria-expanded={open}
    onclick={() => (open ? hide() : show())}
    ><Icon name="gear" />{#if hearingPaused}<span class="off-mark" aria-hidden="true"><Icon name="speakerOff" size={12} stroke={2.4} /></span
      >{/if}</button
  >
  {#if open}
    <div class="panel" role="dialog" aria-label="Einstellungen" tabindex="-1" bind:this={panel} {onkeydown} in:enter={{ y: -6, scale: 0.9, spring: SNAPPY }} out:leave={{ y: -4, scale: 0.95 }}>
      <p class="title" id="quick-pinyin">Pinyin</p>
      {#if fixedPinyin !== undefined}
        <p class="fixed">{fixedPinyin ? 'Mit Pinyin' : 'Ohne Pinyin'}, für diesen Test gewählt</p>
      {:else}
        <div class="seg" role="radiogroup" {@attach glide} aria-labelledby="quick-pinyin">
          {#each PINYIN_MODES as m (m)}
            {@const on = app.settings.pinyin === m}
            <button role="radio" aria-checked={on} tabindex={on ? 0 : -1} onclick={() => choose(m)}>{LABEL[m]}</button>
          {/each}
        </div>
        {#if app.settings.pinyin === 'automatisch'}<p class="status">{currentAutoStatusShort(level)}</p>{/if}
      {/if}
      <label class="row">
        <span class="row-text">
          <span class="label">Töne farbig</span>
          <span class="sample zh" lang="zh-Hans" aria-hidden="true"
            ><span class="tone1">妈</span> <span class="tone2">麻</span> <span class="tone3">马</span> <span class="tone4">骂</span>
            <span class="tone5">吗</span></span
          >
        </span>
        <input type="checkbox" switch class="switch" checked={app.settings.toneColors} onchange={(e) => setToneColors(e.currentTarget.checked)} />
      </label>
      {#if voiceChoice}
        <div class="row stacked">
          <span class="label" id="quick-voice">Stimme</span>
          <div class="seg" role="radiogroup" {@attach glide} aria-labelledby="quick-voice">
            {#each VOICES as v (v.id)}
              {@const on = app.settings.voice === v.id}
              <button role="radio" aria-checked={on} tabindex={on ? 0 : -1} onclick={() => setVoice(v.id)}>{v.label}</button>
            {/each}
          </div>
        </div>
      {/if}
      {#if onhearing}
        <label class="row">
          <span class="row-text">
            <span class="label">Gerade nicht hören</span>
            <span class="note">{hearingNote}</span>
          </span>
          <input type="checkbox" switch class="switch" checked={hearingPaused} onchange={(e) => onhearing(e.currentTarget.checked)} />
        </label>
      {/if}
    </div>
  {/if}
</div>

<style>
  .quick {
    position: relative;
    flex-shrink: 0;
  }
  .icon-btn {
    position: relative;
    color: var(--muted);
  }
  /* „Gerade nicht hören“ ist an: kleiner durchgestrichener Lautsprecher am Zahnrad */
  .off-mark {
    position: absolute;
    right: 1px;
    bottom: 1px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--accent-soft);
    color: var(--accent);
    box-shadow: 0 0 0 2px var(--bg);
  }
  .icon-btn.open {
    background: var(--surface-2);
    color: var(--ink);
  }
  .panel {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 40;
    width: min(300px, calc(100vw - 24px));
    padding: 10px 12px 12px;
    border-radius: 18px;
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.18);
    /* wächst aus dem Zahnrad heraus und schrumpft dorthin zurück */
    transform-origin: calc(100% - 24px) -6px;
  }
  .panel:focus {
    outline: none;
  }
  .title {
    margin: 2px 2px 8px;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  /* Pinyin-Stufe: drei Felder in einer Zeile wie .segmented in den Optionen, etwas kleiner */
  .seg {
    display: flex;
    gap: 3px;
    padding: 3px;
    border-radius: 12px;
    background: var(--surface-2);
  }
  .seg button {
    flex: 1 1 auto;
    min-height: 40px;
    padding: 0 8px;
    border: none;
    border-radius: 9px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.92rem;
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    transition: color var(--dur-snappy) ease-out;
  }
  /* gewählte Stufe leicht in der Akzentfarbe hervorgehoben (wie in den Optionen) */
  .seg button[aria-checked='true'] {
    color: var(--accent);
  }
  /* bis die gleitende Markierung (lib/glide.ts) steht, markiert sich der Knopf selbst */
  .seg:not(:global(.glides)) button[aria-checked='true'] {
    background: var(--accent-soft);
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.12);
  }
  .seg button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .status {
    margin: 6px 2px 0;
    font-size: 0.8rem;
    line-height: 1.3;
    color: var(--muted);
  }
  /* Abschlusstest: Pinyin steht für den Versuch fest */
  .fixed {
    margin: 0 2px;
    padding: 9px 12px;
    border-radius: 12px;
    background: var(--surface-2);
    font-size: 0.92rem;
    font-weight: 600;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 12px;
    padding-top: 12px;
    border-top: var(--hair) solid var(--line);
    cursor: pointer;
  }
  /* Stimme: Bezeichnung über dem Umschalter, wie die Pinyin-Stufe oben */
  .row.stacked {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    cursor: default;
  }
  .row-text {
    flex: 1;
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 2px 10px;
  }
  .label {
    font-weight: 600;
  }
  .sample {
    font-size: 1.1rem;
  }
  .note {
    flex-basis: 100%;
    font-size: 0.8rem;
    line-height: 1.3;
    color: var(--muted);
  }
  .switch:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
</style>
