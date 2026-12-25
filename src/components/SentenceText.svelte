<script lang="ts">
  // Ein Satz mit Pinyin über jedem Zeichen, Töne wie gesprochen (lib/sentence.ts). Silben, die anders klingen als im
  // Wörterbuch (你好 ní hǎo), stehen in Bernstein; Antippen des Wortes zeigt dann die Grundform (lib/pinyin/tone-tip.svelte.ts),
  // mit ontap nur ein Tipp genau auf die Silbe.
  // Antippen eines Wortes spielt nur dieses Wort; beim Abspielen des ganzen Satzes ist das gesprochene Wort markiert
  // (grauer Marker mit Unterstrich; Hervorhebungen färben die Zeichen nie um, die Farben gehören den Tönen).
  // pinyin: über allen Wörtern, über keinem oder je Wort (Pinyin-Stufe, lib/pinyin/pinyin-mode.ts). Steht über einem Wort kein
  // Pinyin, zeigt Antippen es kurz (lib/peek.svelte.ts); reveal deckt es über allen Wörtern auf (Geschichte, Gespräch).
  // Mit „Töne farbig“ steht jedes Zeichen in der Farbe seines Tons (lib/tones/tone-colors.ts), das Pinyin bleibt grau; auch
  // eine bewertete Lücke behält sie und zeigt die Bewertung als Marker mit Unterstrich. Aufgedecktes Pinyin steht in der
  // Akzentfarbe. Hat kein Wort Pinyin, entfällt die Pinyin-Zeile, und aufgedecktes Pinyin erscheint als kleines Schild
  // über dem Zeichen, damit der Satz nicht springt (row hält die Zeile trotzdem frei).
  // gap: dieses Wort ist eine Lücke (Lückenübung); fill füllt sie (nach der Antwort).
  // hole: in diesem Wort fehlt ein Zeichen (das `char`-te, ab 0; Abschlusstest, Zeichen schreiben): leeres Kästchen,
  // sein Pinyin steht immer darüber, denn es ist der einzige Hinweis.
  // marks: diese Wörter markiert (Textmarker), etwa was bei „Auch richtig“ anders steht als in der eigenen Antwort.
  // revealed: über diesen Wörtern steht das Pinyin wie kurz aufgedeckt, aber bleibend (Geschichte: aufgedeckte Wörter).
  // ontap: jedes Wort ist ein Knopf, Antippen ruft ontap auf statt Pinyin zu zeigen und abzuspielen (Geschichte:
  // Worthilfen). Außen ein span (als Flexbox), damit der Satz auch in einem Knopf stehen darf (Geschichte nach den
  // Fragen: Antippen zeigt die Übersetzung); dann tappable={false}, sonst stünden Knöpfe im Knopf. Umbrochen wird
  // zwischen Gruppen (wrapGroups): Satzzeichen beginnen keine Zeile.
  import { onDestroy } from 'svelte'
  import type { Sentence } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { audio, hasWordAudio, playKey } from '../lib/audio/audio.svelte'
  import { tapSounds } from '../lib/audio/hearing.svelte'
  import { Peek } from '../lib/peek.svelte'
  import { numSyllableToMarked } from '../lib/pinyin/pinyin'
  import { marked, wordSyllables } from '../lib/pinyin/tone-shift'
  import { showToneTip, tipLines } from '../lib/pinyin/tone-tip.svelte'
  import { showsPinyin, type PinyinShow } from '../lib/pinyin/pinyin-mode'
  import { sentenceParts, wrapGroups } from '../lib/sentence'
  import { app } from '../lib/state.svelte'
  import { syllableColors, toneClass } from '../lib/tones/tone-colors'

  let {
    s,
    pinyin = true,
    reveal = false,
    size = 'md',
    tappable = true,
    gap = -1,
    fill = null,
    fillState = null,
    marks = [],
    revealed = [],
    hole,
    flow = false,
    row = false,
    hi = false,
    ontap,
  }: {
    s: Pick<Sentence, 'id' | 'zh' | 'words' | 'spoken'>
    pinyin?: PinyinShow
    reveal?: boolean
    size?: 'sm' | 'md' | 'lg'
    tappable?: boolean
    gap?: number
    fill?: string | null
    fillState?: 'good' | 'bad' | null
    marks?: readonly number[]
    revealed?: readonly number[]
    hole?: { word: number; char: number }
    /** im Fließtext eines Absatzes: ohne eigenen Kasten, die Wortgruppen fließen im Absatz weiter (views/Story.svelte) */
    flow?: boolean
    /** Pinyin-Zeile auch ohne Pinyin in diesem Satz freihalten (Fließtext: alle Zeilen gleich hoch) */
    row?: boolean
    /** der ganze Satz markiert (im Fließtext: „Wo steht das?“ oder beim Nachlesen aufgeklappt) */
    hi?: boolean
    ontap?: (index: number, key: string) => void
  } = $props()

  const parts = $derived(sentenceParts(s, (k) => course.data?.words.get(k)))
  const groups = $derived(wrapGroups(parts))
  const playingThis = $derived(audio.playing === `s:${s.id}`)
  const fillWord = $derived(fill ? course.data?.words.get(fill) : undefined)
  /** Schlüssel des Wortes an Stelle `index` (die gefüllte Lücke zeigt das gewählte Wort) */
  const keyAt = (index: number, key: string) => (index === gap && fill ? fill : key)
  /** Pinyin-Zeile: sobald über einem Wort Pinyin steht (sonst entfällt sie) */
  const rows = $derived(row || !!hole || reveal || parts.some((p) => p.kind === 'word' && showsPinyin(pinyin, keyAt(p.index, p.key))))
  const peek = new Peek()
  onDestroy(() => peek.clear())

  // Aufnahmen laden im Hintergrund: neu zeichnen, sobald der Index da ist
  const hasAudio = (key: string) => audio.ready && hasWordAudio(key) && tapSounds()
  const canTap = (key: string, shifted: boolean) => !!ontap || (tappable && (hasAudio(key) || !showsPinyin(pinyin, key) || shifted))
  /** Tipp genau auf eine hervorgehobene Silbe: zeigt nur die Grundform, auch wo Antippen sonst etwas anderes tut
   *  (Geschichte: Worthilfe) */
  const onShift = (e: MouseEvent) => !!(e.target as Element).closest?.('.py.shift')
  function tap(e: MouseEvent, index: number, key: string, lines: ReturnType<typeof tipLines>) {
    // die Grundform erst, wenn das Pinyin schon dasteht (sonst deckt das erste Antippen es nur auf)
    const visible = showsPinyin(pinyin, key) || reveal || revealed.includes(index) || peek.has(String(index))
    if (!ontap && !showsPinyin(pinyin, key)) peek.show(String(index))
    if (!ontap && hasAudio(key)) playKey(key)
    if (!visible) return
    const py = (e.currentTarget as Element).querySelector('.py.shift')
    showToneTip(py && py.getBoundingClientRect().width ? py : (e.currentTarget as Element), lines)
  }
</script>

{#snippet charsOf(chars: { ch: string; syl: string; base?: string }[], colored: boolean, holeAt = -1)}
  {@const tones = colored ? syllableColors(chars.map((c) => c.syl)) : []}
  {#each chars as c, j (j)}{#if j === holeAt}<span class="ch hole" aria-label="fehlendes Zeichen"
        ><span class="py">{numSyllableToMarked(c.syl)}</span><span class="hz">&#x3000;</span></span
      >{:else}<span class="ch"
        ><span class="py" class:shift={marked(c)}>{c.syl ? numSyllableToMarked(c.syl) : ' '}</span><span class="hz {toneClass(tones[j]) ?? ''}">{c.ch}</span></span
      >{/if}{/each}
{/snippet}

<span class="sentence {size}" class:pinyin={rows} class:flow class:hi lang="zh-Hans">
  {#each groups as g, gi (gi)}<span class="group">{#each g as p, i (i)}
    {#if p.kind === 'punct'}
      <span class="punct">{#each [...p.text] as c, j (j)}<span class="ch"><span class="py" aria-hidden="true">&nbsp;</span><span class="hz">{c}</span></span>{/each}</span>
    {:else if p.index === gap && !fillWord}
      <span class="word gap" aria-label="Lücke">
        {#each p.chars as _c, j (j)}<span class="ch"><span class="py">&nbsp;</span><span class="hz">&#x3000;</span></span>{/each}
      </span>
    {:else}
      {@const chars =
        p.index === gap && fillWord ? wordSyllables(fillWord.s, fillWord.n).map((x, j) => ({ ch: [...fillWord.s][j] ?? '', ...x })) : p.chars}
      {@const key = keyAt(p.index, p.key)}
      {@const own = showsPinyin(pinyin, key)}
      {@const peeked = !own && (reveal || revealed.includes(p.index) || peek.has(String(p.index)))}
      {@const colored = app.settings.toneColors}
      {@const cls = [
        'word',
        p.index === gap && 'filled',
        p.index === gap && fillState,
        marks.includes(p.index) && 'mark',
        playingThis && audio.activeWord === p.index && 'active',
        audio.playing === key && 'speaking',
        !own && !peeked && 'no-py',
        peeked && 'peek',
      ]}
      {@const lines = tipLines(chars)}
      {#if canTap(key, lines.length > 0)}
        <button class={cls} onclick={(e) => (ontap && !onShift(e) ? ontap(p.index, key) : tap(e, p.index, key, lines))}>{@render charsOf(chars, colored, hole?.word === p.index ? hole.char : -1)}</button>
      {:else}
        <span class={cls}>{@render charsOf(chars, colored, hole?.word === p.index ? hole.char : -1)}</span>
      {/if}
    {/if}
  {/each}</span>{/each}
</span>

<style>
  /* Gleichmäßig gesetzt: Jedes Zeichen (auch ein Satzzeichen) steht in einem Kästchen derselben Breite (--cell mal der
     Zeichengröße), das Pinyin mittig darüber. Zwischen Wörtern bleibt nur ein schmaler Zwischenraum (Innenabstand von
     .word). Pinyin und Kästchen sind je Größe so bemessen, dass in HSK 1 fast jede Silbe in ihr Kästchen passt (am
     knappsten zhōng, chuáng). Ist eine Silbe doch breiter (Chángchéng, shāngchǎng ab HSK 2), wird ihr Kästchen um so viel
     breiter: lieber ein etwas weiterer Abstand als zwei Silben, die ineinanderlaufen. */
  .sentence {
    --hz: 1.9rem;
    --cell: 1.2;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: center;
    row-gap: 6px;
    line-height: 1.1;
  }
  .sentence.sm {
    --hz: 1.45rem;
    --cell: 1.25;
  }
  .sentence.lg {
    --hz: 2.5rem;
    --cell: 1.15;
  }
  .group {
    display: inline-flex;
    align-items: flex-end;
  }
  /* Fließtext: Der Satz bildet keinen eigenen Kasten, seine Wortgruppen stehen im Absatz neben denen der Nachbarsätze */
  .sentence.flow {
    display: contents;
  }
  .sentence.hi .group {
    background: var(--accent-soft);
  }
  .word,
  .punct {
    display: inline-flex;
    padding: 2px 1.5px;
    border-radius: 8px;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
  }
  button.word {
    cursor: pointer;
    touch-action: manipulation;
  }
  .ch {
    flex: none;
    min-width: calc(var(--hz) * var(--cell));
    display: inline-flex;
    flex-direction: column;
    align-items: center;
  }
  .py {
    font-size: 0.8rem;
    color: var(--muted);
    min-height: 1.1em;
    padding: 0 0.08em;
    white-space: nowrap;
    font-family: var(--font);
  }
  .sentence:not(.pinyin) .py {
    display: none;
  }
  .word .py.shift {
    color: var(--shift);
    font-weight: 600;
  }
  /* Wort ohne Pinyin: Platz bleibt, damit die Zeichen in einer Höhe stehen und Aufdecken nichts verschiebt */
  .word.no-py .py {
    visibility: hidden;
  }
  /* fehlendes Zeichen: gestricheltes Kästchen, das Pinyin darüber bleibt sichtbar */
  .ch.hole .hz {
    outline: 2px dashed var(--accent);
    outline-offset: -3px;
    border-radius: 6px;
  }
  .word.no-py .ch.hole .py {
    visibility: visible;
  }
  .word.peek .py {
    color: var(--accent);
  }
  /* ohne Pinyin-Zeile: aufgedecktes Pinyin als kleines Schild über dem Zeichen */
  .sentence:not(.pinyin) .word.peek .ch {
    position: relative;
  }
  .sentence:not(.pinyin) .word.peek .py {
    display: block;
    position: absolute;
    bottom: calc(100% + 2px);
    left: 50%;
    transform: translateX(-50%);
    padding: 1px 5px;
    border-radius: 6px;
    background: var(--surface);
    box-shadow: var(--shadow-card);
    z-index: 1;
  }
  .hz {
    font-family: var(--font-zh);
    font-size: var(--hz);
  }
  .sm .py {
    font-size: 0.66rem;
  }
  .lg .py {
    font-size: 0.95rem;
  }
  /* Hervorhebungen färben die Zeichen nie um: Die Farben der Zeichen gehören den Tönen („Töne farbig“: 1 rot, 2 grün,
     4 lila, wie Einheitenfarben und richtig/falsch). Markiert wird mit Textmarker und Unterstrich. */
  .word {
    position: relative;
  }
  .word.mark {
    background: var(--mark);
  }
  /* gerade gesprochen (Satz läuft oder Wort angetippt): grauer Marker mit Unterstrich, wandert mit der Aufnahme */
  .word.active,
  .word.speaking {
    background: color-mix(in srgb, var(--ink) 8%, transparent);
  }
  .word.active::after,
  .word.speaking::after {
    content: '';
    position: absolute;
    left: 4px;
    right: 4px;
    bottom: 0;
    height: 3px;
    border-radius: 2px;
    background: var(--muted);
  }
  .gap .hz {
    border-bottom: 3px solid var(--accent);
  }
  .gap {
    padding-bottom: 4px;
  }
  /* gefüllte Lücke: nach der Antwort grüner oder roter Marker mit Unterstrich, die Zeichen behalten ihre Farbe */
  .word.filled {
    border-bottom: 3px solid var(--line);
    border-radius: 8px 8px 0 0;
  }
  .word.filled.good {
    background: var(--good-soft);
    border-color: var(--good);
  }
  .word.filled.bad {
    background: var(--bad-soft);
    border-color: var(--bad);
  }
  /* Tastatur-Auswahl nur als dünner Rahmen, Mauszeiger nur als feine Linie: Eine Fläche steht allein für Markiertes
     und das gesprochene Wort, damit ein Stil nur eine Bedeutung hat */
  button.word:focus {
    outline: none;
  }
  button.word:focus-visible {
    outline: 1.5px solid var(--accent);
  }
  @media (hover: hover) and (pointer: fine) {
    button.word:hover {
      box-shadow: inset 0 -2px 0 var(--line);
    }
  }
</style>
