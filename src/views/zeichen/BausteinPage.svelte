<script lang="ts">
  // Ein Baustein (#/zeichen/baustein?p=…), von der Seite „Bausteine“: groß an seiner Stelle im Kästchen, Strichfolge
  // zum Abspielen, Bedeutung, Grundform (氵 aus 水), Stelle im Zeichen und Merksatz (content/bausteine.json), darunter
  // alle Zeichen, die man mit ihm schreibt, je mit dem Wort, in dem man es schreiben lernt; ein Tipp öffnet das Wort.
  import type HanziWriter from 'hanzi-writer'
  import Header from '../../components/Header.svelte'
  import Icon from '../../components/Icon.svelte'
  import RichText from '../../components/RichText.svelte'
  import Pinyin from '../../components/Pinyin.svelte'
  import BausteinGlyph from '../../components/zeichen/BausteinGlyph.svelte'
  import { course, zhReaderFor } from '../../lib/course.svelte'
  import { displayPinyin } from '../../lib/pinyin/pinyin'
  import { go, route } from '../../lib/router.svelte'
  import { app } from '../../lib/state.svelte'
  import { noMeaning, PLACE_TEXT, writeWordOf } from '../../lib/zeichen/bausteine'
  import { shortMeaning } from '../../lib/zeichen/meaning'
  import { reachedBausteine } from '../../lib/zeichen/state.svelte'
  import { loadStrokes } from '../../lib/zeichen/strokes'

  const part = route.query.get('p') ?? ''
  const card = $derived(reachedBausteine().find((c) => c.part === part))
  const info = $derived(card?.info)
  const reader = $derived(card ? zhReaderFor(card.level) : undefined)
  const pinyin = $derived(app.settings.pinyin !== 'aus')

  /** je Zeichen das Wort, in dem man es schreiben lernt */
  const wordOf = $derived(writeWordOf(course.data?.path ?? []))
  const charWords = $derived(
    (card?.chars ?? []).map((ch) => {
      const key = wordOf.get(ch)
      const w = key ? course.data?.words.get(key) : undefined
      return { ch, key, word: w }
    }),
  )

  // Strichfolge: Hanzi Writer im Kästchen, über dem gezeichneten Baustein
  let host = $state<HTMLDivElement | null>(null)
  let writer: HanziWriter | null = null
  let playing = $state(false)
  /** einmal abgespielt: Hanzi Writer zeigt die Striche, vom gezeichneten Baustein bleibt das Kästchen */
  let shown = $state(false)

  async function play() {
    if (!host || playing) return
    playing = true
    try {
      if (!writer) {
        const Writer = (await import('hanzi-writer')).default
        const data = await loadStrokes(part)
        const size = Math.round(host.clientWidth)
        const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
        writer = Writer.create(host, part, {
          width: size,
          height: size,
          padding: 0,
          showOutline: true,
          showCharacter: false,
          strokeColor: css('--ink'),
          outlineColor: css('--outline'),
          strokeAnimationSpeed: 1,
          delayBetweenStrokes: 250,
          renderer: 'svg',
          charDataLoader: (_c, onLoad) => onLoad(data as Parameters<typeof onLoad>[0]),
        })
      }
      shown = true
      await writer.animateCharacter()
    } catch {
      // ohne Strichdaten bleibt der gezeichnete Baustein stehen
    } finally {
      playing = false
    }
  }
</script>

<Header title={card ? `Baustein „${card.de}“` : 'Baustein'} backTo="/zeichen/bausteine" />

<div class="page">
  {#if card}
    <div class="head">
      <div class="box">
        <span class="still" class:played={shown}><BausteinGlyph {part} place label="Baustein {card.de}" /></span>
        <div class="writer" bind:this={host}></div>
      </div>
      <div class="about">
        <p class="de">{card.de}</p>
        {#if info?.full && info.fullPinyin}
          <p>
            Grundform <span class="zh full" lang="zh-Hans">{info.full}</span>
            <span class="muted">{displayPinyin(info.fullPinyin)}</span>
          </p>
        {/if}
        {#if info?.place}<p class="muted">{PLACE_TEXT[info.place]}</p>{/if}
        <button class="btn small play" onclick={play} disabled={playing}>
          <Icon name="play" size={16} /> Strichfolge
        </button>
      </div>
    </div>

    {#if info?.note}<p class="note"><RichText text={info.note} {reader} {pinyin} /></p>{/if}

    <p class="section-title">Zeichen mit diesem Baustein</p>
    <div class="chars">
      {#each charWords as c (c.ch)}
        <button
          class="char"
          disabled={!c.key}
          onclick={() => c.key && go(`/zeichen/wort?k=${encodeURIComponent(c.key)}&baustein=${encodeURIComponent(part)}`)}
        >
          <span class="zh big" lang="zh-Hans">{c.ch}</span>
          {#if c.word}
            <span class="word"><span class="zh" lang="zh-Hans">{c.word.s}</span> <span class="muted"><Pinyin s={c.word.s} n={c.word.n} /></span></span>
            <span class="muted small meaning">{shortMeaning(c.word.m, 1, 24)}</span>
          {/if}
          {#if noMeaning(card, c.ch)}<span class="small no-meaning">hier ohne diese Bedeutung</span>{/if}
        </button>
      {/each}
    </div>
  {:else}
    <p class="muted">Diesen Baustein gibt es hier noch nicht.</p>
  {/if}
</div>

<style>
  .head {
    display: flex;
    gap: 18px;
    align-items: center;
    margin-top: 8px;
  }
  .box {
    position: relative;
    flex: none;
    width: min(42vw, 180px);
    aspect-ratio: 1;
    color: var(--ink);
  }
  .still {
    position: absolute;
    inset: 0;
    font-size: min(42vw, 180px);
    line-height: 1;
  }
  .played :global(g) {
    display: none;
  }
  .writer {
    position: absolute;
    inset: 0;
  }
  .about {
    min-width: 0;
  }
  .about p {
    margin: 0 0 6px;
  }
  .de {
    font-size: 1.5rem;
    font-weight: 700;
  }
  .full {
    font-family: var(--font-zh);
    font-size: 1.3em;
  }
  .play {
    margin-top: 6px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .note {
    margin: 18px 4px 0;
    line-height: 1.6;
  }
  .chars {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
    gap: 10px;
  }
  .char {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 10px 6px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    color: inherit;
    cursor: pointer;
  }
  .char:disabled {
    cursor: default;
  }
  .char:global(.pressed):not(:disabled) {
    background: var(--press-tint);
  }
  .zh {
    font-family: var(--font-zh);
  }
  .big {
    font-size: 2.4rem;
    line-height: 1.1;
  }
  .word {
    font-size: 0.9rem;
    text-align: center;
  }
  .meaning {
    text-align: center;
  }
  /* der Baustein trägt in diesem Zeichen nichts zur Bedeutung bei (noMeaning) */
  .no-meaning {
    color: var(--muted);
    font-style: italic;
    text-align: center;
  }
</style>
