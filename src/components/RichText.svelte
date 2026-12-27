<script lang="ts">
  // Deutscher Text mit eingestreuten chinesischen Wörtern: die chinesischen Stellen in der Pinselschrift der App.
  // Mit `pinyin` und `reader` steht Pinyin über jedem Zeichen (Ruby, wie überall in der App über den Zeichen); woher es
  // kommt, steht in lib/zh-text.ts. Ein Wort bleibt dann auf einer Zeile. Pinyin in Klammern hinter einer Stelle steht dann schon über den Zeichen und
  // entfällt. Stellen ohne eindeutiges Pinyin bleiben ohne (die Inhaltsprüfung meldet sie).
  // Pinyin wie gesprochen; Silben, die anders klingen als im Wörterbuch, in Bernstein, Antippen des Wortes zeigt die
  // Grundform (lib/pinyin/tone-tip.svelte.ts).
  // Mit „Töne farbig“ steht jedes Zeichen in der Farbe seines Tons (lib/tones/tone-colors.ts), auch ohne Pinyin-Anzeige; das
  // Pinyin bleibt grau.
  // `pinyin` je Wort (Pinyin-Stufe ab HSK 3, lib/pinyin/pinyin-mode.ts): Pinyin nur über den Wörtern, die es zeigen; ein
  // Wort, dessen Schlüssel sich nicht bestimmen lässt, zeigt es. Pinyin in Klammern entfällt nur, wenn die Stelle davor
  // ganz mit Pinyin dasteht.
  // `overhang`: Pinyin je Wort als eine Zeile über den Zeichen, die die Zeichen nicht verbreitert und an den Seiten
  // überstehen darf (Beispielsatz auf der Karte „Neues Wort“: alle Zeichen gleich breit). Steht in Sätzen, in denen nur
  // einzelne Wörter Pinyin zeigen; über jedem Wort würden sich die Silben nebeneinander berühren.
  // `mark`: diese Zeichenfolge ist, wo sie als eigenes Wort dasteht, rot unterstrichen (das Wort im Beispielsatz zu einem
  // Wort); die Zerlegung des Satzes bleibt dabei dieselbe.
  import { numSyllableToMarked } from '../lib/pinyin/pinyin'
  import { marked } from '../lib/pinyin/tone-shift'
  import { showToneTip, tipLines } from '../lib/pinyin/tone-tip.svelte'
  import { app } from '../lib/state.svelte'
  import { syllableColors, toneClass } from '../lib/tones/tone-colors'
  import { isHanChar, wordKeyOf, zhTextParts, type ZhChar, type ZhReader } from '../lib/zh-text'
  import { showsPinyin, type PinyinShow } from '../lib/pinyin/pinyin-mode'

  let {
    text,
    reader,
    pinyin = false,
    mark,
    overhang = false,
  }: { text: string; reader?: ZhReader; pinyin?: PinyinShow; mark?: string; overhang?: boolean } = $props()

  /** Silben braucht es für das Pinyin über den Zeichen und für die Tonfarben, die Zerlegung auch für `mark` */
  const parts = $derived(zhTextParts(text, pinyin || app.settings.toneColors || mark ? reader : undefined))
  const colored = $derived(app.settings.toneColors)
  /** dieses Wort unterstreichen? (Satzzeichen hängen am Wort davor) */
  const isMark = (w: readonly ZhChar[]): boolean => !!mark && w.filter((c) => isHanChar(c.ch)).map((c) => c.ch).join('') === mark
  /** Pinyin über diesem Wort? */
  const shows = (w: readonly ZhChar[]): boolean => {
    if (typeof pinyin !== 'function') return pinyin
    const key = reader ? wordKeyOf(w, reader) : undefined
    return !key || showsPinyin(pinyin, key)
  }
  /**
   * overhang: Stehen zwei Wörter mit Pinyin nebeneinander, bekommt das zweite so viel Abstand, dass sich ihre Silben
   * nicht berühren; sonst bleibt alles dicht. Neu gemessen, wenn sich die Größe ändert (Schriftgröße, Zeilenumbruch).
   */
  function spread(el: HTMLElement) {
    const fit = () => {
      const words = [...el.querySelectorAll<HTMLElement>(':scope > .w')]
      for (const w of words) w.style.marginLeft = ''
      const over = (w: HTMLElement) => {
        const py = w.querySelector<HTMLElement>(':scope > .wpy')
        return py ? Math.max(0, (py.offsetWidth - w.offsetWidth) / 2) : -1
      }
      for (let i = 1; i < words.length; i++) {
        const a = over(words[i - 1])
        const b = over(words[i])
        if (a >= 0 && b >= 0 && a + b > 0) words[i].style.marginLeft = `${a + b + 3}px`
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    void document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }
  /** Pinyin in Klammern an Stelle i: entfällt, wenn die Stelle davor schon ganz mit Pinyin dasteht */
  const readingShown = (i: number): boolean => {
    const before = parts[i - 1]
    return !pinyin || before?.kind !== 'zh' || !before.words || !before.words.every(shows)
  }
</script>

{#each parts as p, i (i)}{#if p.kind === 'de'}{p.text}{:else if p.kind === 'reading'}{#if readingShown(i)}{p.text}{/if}{:else if p.kind === 'zh'}<span
      class="zh-inline"
      class:oh={overhang}
      lang="zh-Hans"
      {@attach overhang ? spread : undefined}
      >{#if p.words}{#each p.words as w, j (j)}{@const tones = colored ? syllableColors(w.map((c) => c.syl)) : []}{@const py = shows(w)}{@const lines = py ? tipLines(w) : []}{@const mk = isMark(w)}{#if j}<wbr />{/if}{#snippet chars()}{#if overhang && py && w.some((c) => c.syl)}<span class="wpy" aria-hidden="true"
                >{#each w as c, k (k)}{#if c.syl}<span class:shift={marked(c)}>{numSyllableToMarked(c.syl)}</span>{/if}{/each}</span
              >{#each w as c, k (k)}<span class={toneClass(tones[k])} class:mk={mk && isHanChar(c.ch)}>{c.ch}</span>{/each}{:else}{#each w as c, k (k)}{#if c.syl && py}<ruby
                  ><span class={toneClass(tones[k])} class:mk={mk && isHanChar(c.ch)}>{c.ch}</span><rt class:shift={marked(c)}>{numSyllableToMarked(c.syl)}</rt></ruby
                >{:else}<span class={toneClass(tones[k])} class:mk={mk && isHanChar(c.ch)}>{c.ch}</span>{/if}{/each}{/if}{/snippet}{#if lines.length}<span
            class="w tip"
            role="button"
            tabindex="0"
            onclick={(e) => showToneTip(e.currentTarget, lines)}
            onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && showToneTip(e.currentTarget, lines)}>{@render chars()}</span
          >{:else}<span class="w">{@render chars()}</span>{/if}{/each}{:else}{p.text}{/if}</span
    >{/if}{/each}

<style>
  .zh-inline {
    font-family: var(--font-zh);
    font-size: 1.15em;
    /* Eigene Zeilenhöhe unter der des Absatzes: Zeilen mit chinesischen Stellen werden nicht höher als die übrigen */
    line-height: 1.2;
  }
  /* ein Wort bricht mit Pinyin nicht über zwei Zeilen; zwischen den Wörtern darf die Zeile umbrechen (wbr) */
  .w {
    white-space: nowrap;
  }
  /* overhang: Pinyin je Wort über den Zeichen, ohne sie zu verbreitern (steht über, wo es länger ist) */
  .oh {
    line-height: 2.1;
  }
  .oh .w {
    position: relative;
  }
  .wpy {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 0.15em);
    transform: translateX(-50%);
    font-family: var(--font);
    font-size: max(0.52em, 0.75rem);
    line-height: 1;
    color: var(--muted);
    white-space: nowrap;
  }
  .wpy .shift {
    color: var(--shift);
    font-weight: 600;
  }
  ruby {
    ruby-align: center;
  }
  rt.shift {
    color: var(--shift);
    font-weight: 600;
  }
  /* je Zeichen unterstrichen, damit ein Satzzeichen am Wort nicht mit unterstrichen ist */
  .mk {
    position: relative;
  }
  .mk::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -2px;
    height: 2px;
    border-radius: 1px;
    background: var(--accent);
  }
  .w.tip {
    cursor: pointer;
  }
  rt {
    font-family: var(--font);
    /* lesbar auch in kleinem Text (Gebrauchszeile unter einem neuen Wort): mindestens 12 px bei normaler Schriftgröße */
    font-size: max(0.52em, 0.75rem);
    color: var(--muted);
    letter-spacing: 0;
    /* kleiner Abstand, damit die Silben benachbarter Zeichen nicht zusammenlaufen */
    padding: 0 0.12em;
  }
</style>
