<script lang="ts">
  // Zeichen tippen wie auf einer chinesischen Handytastatur (lib/lesson/typing.ts, Rechenlogik lib/lesson/ime.ts): Man
  // tippt Pinyin ohne Töne (ü als v, ' trennt Silben) auf der Tastatur der App und wählt die Zeichen aus der Leiste
  // darüber. Nach der deutschen Bedeutung oder nach dem Gehörten. Eine eigene Tastatur statt der des Geräts, damit die
  // Seite fest steht und die App bestimmt, was zur Wahl steht (Entscheidung des Nutzers vom 1.12.2026; Momo erklärt das
  // beim ersten Mal): nur Zeichen aus den HSK-Listen, Gelerntes zuerst und gemischt, keine Abkürzungen; nach dem
  // Gehörten nichts, was genau so klingt (dann entscheidet der Ton), nach der Bedeutung keine ungelernten Wörter mit
  // derselben Bedeutung, gelernte zählen als „Auch richtig“. Pinyin steht hier nirgends, es wäre die Lösung.
  // Tastatur QWERTZ oder QWERTY (Optionen). Die Leertaste nimmt wie auf einer echten Pinyin-Tastatur den ersten Eintrag
  // der Leiste, und zwar so lange, bis kein Pinyin mehr übrig ist (woaini + Leertaste → 我爱你, wenn jedes Stück vorn
  // steht; takeAllFirst in ime.ts). Weil die Leiste gemischt ist, steht das Richtige nicht immer vorn: Man muss hinsehen.
  // Ab Einheit 3 auch ab und zu ein kurzer Satz nach der deutschen Übersetzung (`type-sentence`, statt ihn aus Bausteinen
  // zu bauen): Wort für Wort oder mehrere Wörter am Stück, dann stehen auch Wortgruppen in der Leiste (ime.ts, nur mit
  // gleich getippten Abwandlungen). Gewertet wird wie beim Satzbau (checkBuild): Andere richtige Wortstellungen zählen als
  // „Auch richtig“. Satzzeichen tippt man nicht; das am Ende steht blass hinter der Antwort.
  // Am Rechner tippt man direkt: Buchstaben, ü, ', Löschtaste, Leertaste, 1–9 (Zeichen der Leiste), Enter (prüfen). Die Tastatur steht unten fest; ein Platzhalter
  // gleicher Höhe hält den Inhalt darüber frei. Die Löschtaste wiederholt, solange man sie hält.
  import { onDestroy, onMount } from 'svelte'
  import Icon from '../Icon.svelte'
  import SpeakButton from '../SpeakButton.svelte'
  import { audio, playKey } from '../../lib/audio.svelte'
  import { mayListen } from '../../lib/listen-limit.svelte'
  import { answerCue } from '../../lib/cues'
  import { autoplayOn } from '../../lib/hearing.svelte'
  import { course } from '../../lib/course.svelte'
  import type { Sentence } from '../../lib/content'
  import type { Exercise } from '../../lib/lesson/exercises'
  import {
    backspace,
    IME_SYLLABLES,
    imeCandidates,
    imeTarget,
    judgeTyped,
    KEYBOARD_ROWS,
    takeAllFirst,
    segmentPinyin,
    takeCandidate,
    type Candidate,
    type TypedResult,
  } from '../../lib/lesson/ime'
  import { addressCheck, checkBuild, differingParts } from '../../lib/lesson/answer'
  import { isTimeOrder } from '../../lib/lesson/time-order'
  import { meaningRules, splitIntoWords, typingIndex } from '../../lib/lesson/typing'
  import { progress } from '../../lib/progress.svelte'
  import { app } from '../../lib/state.svelte'
  import type { Word } from '../../lib/types'

  type TypeEx = Extract<Exercise, { kind: 'type' | 'type-sentence' }>
  let {
    ex,
    onresult,
  }: {
    ex: TypeEx
    /**
     * `typed`: was getippt wurde (leer bei „Weiß ich nicht“), `alt`: gelerntes Wort mit derselben Bedeutung; beim Satz
     * `note` und `marks` wie beim Satzbau (andere richtige Wortstellung, Stellen im Satz des Kurses)
     */
    onresult: (correct: boolean, detail: { typed: string; alt?: boolean; note?: string; marks?: number[] }) => void
  } = $props()

  const ROWS = $derived(KEYBOARD_ROWS[app.settings.keyboard] ?? KEYBOARD_ROWS.qwertz)

  const data = course.data!
  const index = typingIndex(data.words, data.wordLevel)
  /** Satz zum Tippen, sonst ein Wort */
  const s = $derived(ex.kind === 'type-sentence' ? data.sentences.get(ex.id)! : undefined)
  const w = $derived(ex.kind === 'type' ? data.words.get(ex.key)! : undefined)
  const audioPrompt = $derived(ex.kind === 'type' && ex.prompt === 'audio')
  /** die gesuchten Wörter: das Wort oder die des Satzes */
  const parts = $derived(s ? s.words.map((k) => data.words.get(k)!) : [w!])
  const target = $derived(imeTarget(parts))
  /** so viele Buchstaben höchstens (ein Wort hat selten mehr als vier Silben, ein kurzer Satz selten mehr als zehn) */
  const MAX_BUF = $derived(s ? 60 : 30)
  /** Satzzeichen am Ende des Satzes: steht blass hinter der Antwort */
  const endMark = $derived(s ? (s.zh.match(/[。？！…]+$/u)?.[0] ?? '') : '')
  const isAddress = addressCheck(data.names)
  const nameHanzi = new Set([...(data.names ?? [])].map((k) => k.split('|')[0]))
  /** gelernte Wörter (in der Lernkartei); ihre Zeichen kommen in der Leiste zuerst */
  const learned = new Set<Word>()
  for (const id of progress.items.keys()) {
    const x = id.startsWith('w:') ? data.words.get(id.slice(2)) : undefined
    if (x) learned.add(x)
  }
  const learnedText = new Set([...learned].flatMap((x) => [x.s, ...x.s]))
  const rules = $derived(
    w && ex.kind === 'type' && ex.prompt === 'de'
      ? meaningRules(
          w,
          [...data.wordLevel.keys()].flatMap((k) => data.words.get(k) ?? []),
          (x) => learned.has(x),
        )
      : undefined,
  )

  let committed = $state('')
  let buf = $state('')
  let result = $state<TypedResult | null>(null)
  /** kurzer Hinweis an der Leiste: erst ein Zeichen wählen, dann prüfen */
  let nudge = $state(false)
  let kbHeight = $state(0)

  /** Leiste zu einem Stand der Eingabe */
  const barFor = (s: { committed: string; buf: string }) =>
    imeCandidates(s.buf, index, {
      target,
      committed: s.committed,
      audio: audioPrompt,
      phrases: !!s,
      exclude: rules?.exclude,
      known: (t) => learnedText.has(t),
      seed: ex.seed,
    })
  const cands = $derived(barFor({ committed, buf }))
  /** Text in der leeren Leiste */
  const hint = $derived.by(() => {
    if (result) return ''
    if (!buf) return committed ? 'Weiter tippen oder prüfen' : 'Pinyin ohne Töne tippen · ü = v'
    const rest = buf.slice(segmentPinyin(buf).at(-1)?.end ?? 0).replace(/'/g, '')
    if (!segmentPinyin(buf).length && [...IME_SYLLABLES].some((s) => s.startsWith(rest))) return '…'
    return `Keine Zeichen für „${buf}“`
  })
  const canCheck = $derived(!!committed && !buf)

  onMount(() => {
    if (ex.kind === 'type' && ex.prompt === 'audio' && autoplayOn()) playKey(ex.key)
  })

  function press(k: string) {
    if (result || buf.length >= MAX_BUF) return
    // ' trennt nur zwischen Buchstaben
    if (k === "'" && (!buf || buf.endsWith("'"))) return
    buf += k
  }

  function erase() {
    if (result) return
    ;({ committed, buf } = backspace({ committed, buf }))
  }

  function pick(c: Candidate) {
    if (result) return
    ;({ committed, buf } = takeCandidate({ committed, buf }, c))
  }

  /** Leertaste: erster Eintrag der Leiste, bis kein Pinyin mehr übrig ist */
  function space() {
    if (result || !buf) return
    ;({ committed, buf } = takeAllFirst({ committed, buf }, barFor))
  }

  function check() {
    if (result) return
    if (buf) {
      // noch Pinyin ohne Zeichen: auf die Leiste zeigen
      nudge = false
      requestAnimationFrame(() => (nudge = true))
      return
    }
    if (committed) finish(committed)
  }

  function dontKnow() {
    if (!result) finish('')
  }

  function finish(answer: string) {
    stopRepeat()
    if (s) return finishSentence(s, answer)
    result = judgeTyped(answer, w!.s, rules?.alternatives)
    const ok = result !== 'wrong'
    answerCue(ok)
    onresult(ok, { typed: answer, alt: result === 'alt' })
  }

  /** Satz: wie beim Satzbau gewertet; bei einer anderen richtigen Wortstellung mit Grund und Markierung */
  function finishSentence(s: Sentence, answer: string) {
    const res = answer ? checkBuild(s, [{ s: answer }], isAddress) : false
    result = res === false ? 'wrong' : res === 'exact' ? 'right' : 'alt'
    answerCue(res !== false)
    if (res !== 'alt' && res !== 'anrede') return onresult(res !== false, { typed: answer })
    const split = splitIntoWords(answer, parts)
    const marks = split ? differingParts(s, split, res, isAddress).course : undefined
    const note = res === 'alt' && isTimeOrder(s, answer, (h) => nameHanzi.has(h)) ? 'zeit' : res
    onresult(true, { typed: answer, note, marks })
  }

  // Löschtaste halten: nach einer kurzen Pause wiederholt sie
  let repeat: ReturnType<typeof setTimeout> | undefined
  function startRepeat(e: PointerEvent) {
    e.preventDefault()
    erase()
    stopRepeat()
    const again = (ms: number) => {
      repeat = setTimeout(() => {
        if (!buf && !committed) return stopRepeat()
        erase()
        again(70)
      }, ms)
    }
    again(450)
  }
  function stopRepeat() {
    clearTimeout(repeat)
    repeat = undefined
  }
  onDestroy(stopRepeat)

  function onkeydown(e: KeyboardEvent) {
    if (result || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (/^[a-z]$/.test(k)) press(k)
    else if (k === 'ü') press('v')
    else if (k === "'") press("'")
    else if (k === 'Backspace') erase()
    else if (k === 'Enter') {
      if (e.repeat) return
      check()
    } else if (k === ' ') space()
    else if (/^[1-9]$/.test(k) && cands[Number(k) - 1]) pick(cands[Number(k) - 1])
    else return
    e.preventDefault()
  }

  /** Tasten nehmen beim Antippen mit der Maus keinen Fokus (sonst löste Enter die zuletzt geklickte Taste aus) */
  const noFocus = (e: MouseEvent) => e.preventDefault()
</script>

<svelte:window {onkeydown} />

<div class="ex thumb typing">
  <p class="ex-label">{s ? 'Tippe den Satz auf Chinesisch' : audioPrompt ? 'Was hörst du? Tippe das Wort' : 'Tippe das Wort auf Chinesisch'}</p>
  <div class="prompt">
    {#if s}
      <p class="de-big">{s.de}</p>
    {:else if ex.kind === 'type' && ex.prompt === 'audio'}
      <SpeakButton size="lg" label="Noch einmal anhören" onclick={() => playKey(ex.key)} active={audio.playing === ex.key} disabled={!mayListen(ex.key)} />
    {:else if w}
      <p class="de-big">{w.m}</p>
    {/if}
  </div>

  <div class="typed-area">
    <div class="typed" class:good={!!result && result !== 'wrong'} class:bad={result === 'wrong'} aria-label="Deine Antwort" aria-live="polite">
      {#if committed}<span class="t-hz" lang="zh-Hans">{committed}</span>{/if}
      {#if buf}<span class="t-py">{buf}</span>{/if}
      {#if !result}<span class="caret" aria-hidden="true"></span>{/if}
      {#if !committed && !buf && !result}<span class="placeholder">Pinyin tippen, dann Zeichen wählen</span>{/if}
      {#if endMark && (committed || result)}<span class="t-hz t-mark" lang="zh-Hans" aria-hidden="true">{endMark}</span>{/if}
    </div>
    <button class="idk" style:visibility={result ? 'hidden' : undefined} onclick={dontKnow}>Weiß ich nicht</button>
  </div>
  <!-- hält den Platz unter der Tastatur frei -->
  <div class="ime-space" style:height="{kbHeight}px" aria-hidden="true"></div>
</div>

<div class="ime" bind:clientHeight={kbHeight}>
  <div class="ime-inner">
    <div class="cands" class:nudge role="toolbar" aria-label="Zeichen zur Wahl" onanimationend={() => (nudge = false)}>
      {#each cands as c, i (`${c.text}:${c.end}`)}
        <button class="cand" lang="zh-Hans" disabled={!!result} onmousedown={noFocus} onclick={() => pick(c)}>
          {#if i < 9}<sup aria-hidden="true">{i + 1}</sup>{/if}{c.text}
        </button>
      {:else}
        <span class="hint">{hint}</span>
      {/each}
    </div>
    <div class="kb" role="group" aria-label="Tastatur">
      {#each ROWS as row, r (row)}
        <div class="row" class:mid={r === 1}>
          {#each row as k (k)}
            <button class="k" disabled={!!result} aria-label={k === 'v' ? 'v (für ü)' : k} onmousedown={noFocus} onclick={() => press(k)}>
              {k}{#if k === 'v'}<small aria-hidden="true">ü</small>{/if}
            </button>
          {/each}
          {#if r === 2}
            <button
              class="k fn"
              aria-label="Löschen"
              disabled={!!result}
              onpointerdown={startRepeat}
              onpointerup={stopRepeat}
              onpointerleave={stopRepeat}
              onpointercancel={stopRepeat}
              oncontextmenu={(e) => e.preventDefault()}
              onclick={(e) => {
                // nur Tastatur (Enter/Leertaste auf der fokussierten Taste); Finger und Maus löschen schon beim Drücken
                if (e.detail === 0) erase()
              }}><Icon name="backspace" size={22} stroke={1.8} /></button
            >
          {/if}
        </div>
      {/each}
      <div class="row">
        <button class="k fn" aria-label="Silben trennen" disabled={!!result} onmousedown={noFocus} onclick={() => press("'")}>'</button>
        <button class="k space" aria-label="Leertaste: ersten Vorschlag nehmen" disabled={!!result} onmousedown={noFocus} onclick={space}
          >Leertaste</button
        >
        <button class="k go" aria-disabled={!canCheck} disabled={!!result} onmousedown={noFocus} onclick={check}>Prüfen</button>
      </div>
    </div>
  </div>
</div>

<style>
  /* Am Handy steht die Antwort direkt über der Leiste, die Aufgabe oben */
  .typed-area {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
  }
  @media (max-width: 699px) {
    .typed-area {
      margin-top: auto;
    }
  }
  .ime-space {
    flex: none;
  }
  .typed {
    min-height: 64px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 4px;
    padding: 6px 2px 8px;
    border-bottom: 2px solid var(--line);
    transition: border-color 0.15s;
  }
  .typed.good {
    border-color: var(--good);
  }
  .typed.bad {
    border-color: var(--bad);
    animation: answer-shake 0.3s ease-in-out;
  }
  .t-hz {
    font-family: var(--font-zh);
    font-size: 2.3rem;
    line-height: 1.15;
  }
  .t-mark {
    color: var(--muted);
  }
  .t-py {
    font-size: 1.3rem;
    color: var(--accent);
    text-decoration: underline;
    text-underline-offset: 4px;
    text-decoration-thickness: 1px;
  }
  .caret {
    width: 2px;
    height: 1.6rem;
    background: var(--accent);
    animation: caret 1s steps(1) infinite;
  }
  @keyframes caret {
    50% {
      opacity: 0;
    }
  }
  .placeholder {
    color: var(--muted);
    font-size: 0.95rem;
    margin-left: 4px;
  }
  .idk {
    align-self: center;
    border: none;
    background: none;
    color: var(--muted);
    font: inherit;
    font-size: 0.95rem;
    padding: 6px 12px;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
    touch-action: manipulation;
  }

  /* Leiste und Tastatur: unten fest, über die ganze Breite; Tasten in einer Spalte von höchstens 560 px */
  .ime {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 5;
    background: var(--surface-2);
    border-top: 1px solid var(--line);
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .ime-inner {
    max-width: 560px;
    margin: 0 auto;
  }
  .cands {
    height: 50px;
    display: flex;
    align-items: stretch;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 0 6px;
    border-bottom: 1px solid var(--line);
  }
  .cands::-webkit-scrollbar {
    display: none;
  }
  .cands.nudge {
    animation: nudge 0.45s ease-out;
  }
  @keyframes nudge {
    0%,
    100% {
      box-shadow: inset 0 0 0 0 transparent;
    }
    30% {
      box-shadow: inset 0 0 0 2px var(--accent);
    }
  }
  .cand {
    flex: none;
    position: relative;
    min-width: 44px;
    padding: 0 12px;
    border: none;
    background: none;
    color: var(--ink);
    font-family: var(--font-zh);
    font-size: 1.55rem;
    cursor: pointer;
    touch-action: manipulation;
  }
  .cand + .cand::before {
    content: '';
    position: absolute;
    left: 0;
    top: 14px;
    bottom: 14px;
    width: 1px;
    background: var(--line);
  }
  .cand:active:not(:disabled) {
    background: var(--surface);
  }
  .cand:disabled {
    color: var(--ink);
  }
  .cand sup {
    position: absolute;
    top: 5px;
    left: 5px;
    font-family: var(--font);
    font-size: 10px;
    color: var(--muted);
  }
  /* Ziffern nur am Rechner (1–9 wählt) */
  @media (pointer: coarse) {
    .cand sup {
      display: none;
    }
  }
  .hint {
    align-self: center;
    padding: 0 10px;
    font-size: 0.9rem;
    color: var(--muted);
  }
  .kb {
    display: grid;
    gap: 8px;
    padding: 8px 4px calc(8px + var(--safe-bottom));
  }
  .row {
    display: flex;
    justify-content: center;
    gap: 5px;
  }
  .row.mid {
    padding: 0 5%;
  }
  .k {
    flex: 1;
    min-width: 0;
    height: 44px;
    position: relative;
    padding: 0;
    border: none;
    border-radius: 7px;
    background: var(--surface);
    color: var(--ink);
    box-shadow: 0 1px 0 var(--line);
    font: 400 1.3rem/1 var(--font);
    cursor: pointer;
    touch-action: manipulation;
  }
  .k:active:not(:disabled) {
    background: var(--line);
  }
  .k:disabled {
    color: var(--ink);
    cursor: default;
  }
  .k small {
    position: absolute;
    top: 3px;
    right: 5px;
    font-size: 0.7rem;
    color: var(--muted);
  }
  .k.fn {
    flex: 1.5;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--line);
  }
  .k.space {
    flex: 4;
    font-size: 0.95rem;
    color: var(--muted);
  }
  .k.go {
    flex: 2.5;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 700;
    font-size: 1.05rem;
  }
  .k.go[aria-disabled='true'] {
    opacity: 0.45;
  }
  /* niedrige Bildschirme (kleines iPhone im Browser): flachere Tasten */
  @media (max-height: 640px) {
    .cands {
      height: 44px;
    }
    .kb {
      gap: 6px;
      padding-top: 6px;
    }
    .k {
      height: 38px;
    }
    .typed {
      min-height: 56px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .caret {
      animation: none;
    }
    .cands.nudge,
    .typed.bad {
      animation: none;
    }
  }
</style>
