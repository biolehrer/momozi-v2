<script lang="ts">
  // Strichfolge auf der Karte „Neues Wort“: je Zeichen ein kleines Kästchen mit Hilfslinien wie unter „Zeichen üben“.
  // Beim Erscheinen baut sich das Wort einmal auf, Zeichen nach Zeichen, zusammen etwa 1,5 s (lib/stroke-pace.ts), danach
  // steht es still. Ein Tipp auf ein Kästchen spielt dieses Zeichen ruhig noch einmal ab. Mit „Töne farbig“ in der Farbe
  // seines Tons wie das große Zeichen darüber. Bei „Bewegung reduzieren“ steht das Wort gleich fertig da.
  // Hanzi Writer lädt erst hier (eigener Teil des Codes), die Strichdaten wie unter „Zeichen üben“ (lib/zeichen/strokes.ts,
  // offline aus dem Zwischenspeicher). Fehlen sie, steht das Zeichen als Schrift im Kästchen.
  // Zerlegung (parts, aus content/hskN/word-parts.json): Unter jedem Teil steht kurz, was er im Wort bedeutet (你 du,
  // 好 gut); ein Teil aus mehreren Zeichen (出租 vermieten) hält seine Kästchen zusammen. Reine Funktion in Klammern
  // steht kursiv. Ohne Zerlegung nur die Kästchen.
  import type HanziWriter from 'hanzi-writer'
  import { onDestroy, onMount, untrack } from 'svelte'
  import { app } from '../../lib/state.svelte'
  import type { WordPart } from '../../lib/content'
  import { REPLAY, charBudget, strokePace, type StrokePace } from '../../lib/stroke-pace'
  import { coloredChars } from '../../lib/tone-colors'
  import { loadStrokes } from '../../lib/zeichen/strokes'

  let { s, n, parts }: { s: string; n: string; parts?: readonly WordPart[] } = $props()

  /** Kantenlänge eines Kästchens (px) */
  const SIZE = 76
  /** Schriftzeichen des Wortes (ohne Satzzeichen); für ein anderes Wort legt WordIntro die Strichfolge neu an ({#key}) */
  const chars = untrack(() => [...s].filter((ch) => /\p{Script=Han}/u.test(ch)))
  /** Kästchen in Gruppen: je Teil der Zerlegung mit seiner Bedeutung, sonst jedes Zeichen für sich */
  const groups = $derived.by(() => {
    if (parts && parts.map(([zh]) => zh).join('') === chars.join('')) {
      let at = 0
      return parts.map(([zh, de]) => {
        const idx = [...zh].map((_, k) => at + k)
        at += idx.length
        return { idx, de }
      })
    }
    return chars.map((_, i) => ({ idx: [i], de: '' }))
  })
  const tones = $derived(app.settings.toneColors ? coloredChars(s, n)?.filter((c) => /\p{Script=Han}/u.test(c.ch)) : null)

  const hosts: HTMLDivElement[] = $state([])
  /** Zeichen ohne Strichdaten (oder Hanzi Writer nicht geladen): als Schrift */
  let failed = $state<boolean[]>(chars.map(() => false))
  let writers: (HanziWriter | null)[] = chars.map(() => null)
  let strokes: number[] = chars.map(() => 0)
  let Writer: typeof HanziWriter | null = null
  let destroyed = false
  /** läuft der erste Aufbau noch? Dann wartet ein Tipp nicht, sondern spielt sein Zeichen gleich */
  let run = 0

  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const colorOf = (i: number) => {
    const tone = tones?.[i]?.tone
    return (tone && cssVar(`--tone${tone}`)) || cssVar('--ink')
  }

  /** Zeichen `i` (neu) anlegen, mit dem Tempo `pace`; ohne Tempo gleich fertig */
  function create(i: number, data: unknown, pace?: StrokePace): HanziWriter | null {
    const host = hosts[i]
    if (!Writer || !host || destroyed) return null
    writers[i]?.cancelQuiz()
    host.replaceChildren()
    const w = Writer.create(host, chars[i], {
      width: SIZE,
      height: SIZE,
      padding: 5,
      showOutline: true,
      showCharacter: !pace,
      strokeColor: colorOf(i),
      outlineColor: cssVar('--outline') || cssVar('--line'),
      strokeAnimationSpeed: pace?.speed ?? 1,
      delayBetweenStrokes: pace?.delay ?? 0,
      strokeFadeDuration: 0,
      renderer: 'svg',
      charDataLoader: (_c, onLoad) => onLoad(data as Parameters<typeof onLoad>[0]),
    })
    writers[i] = w
    return w
  }

  const loaded = chars.map((ch) => loadStrokes(ch))

  onMount(() => {
    void (async () => {
      try {
        Writer = (await import('hanzi-writer')).default
      } catch {
        failed = chars.map(() => true)
        return
      }
      const datas = await Promise.all(
        loaded.map((p, i) =>
          p.then(
            (d) => {
              strokes[i] = Array.isArray((d as { strokes?: unknown[] }).strokes) ? (d as { strokes: unknown[] }).strokes.length : 0
              return d
            },
            () => {
              failed[i] = true
              return null
            },
          ),
        ),
      )
      if (destroyed) return
      const animate = !still()
      // erst alle Kästchen anlegen (leer mit Umriss bzw. gleich fertig), dann nacheinander aufbauen
      const budget = charBudget(chars.length)
      datas.forEach((d, i) => d && create(i, d, animate ? strokePace(strokes[i], budget) : undefined))
      if (!animate) return
      const mine = ++run
      for (let i = 0; i < chars.length; i++) {
        if (destroyed || mine !== run) return
        const w = writers[i]
        if (w) await w.animateCharacter()
      }
    })()
  })

  onDestroy(() => {
    destroyed = true
    run++
    for (const w of writers) w?.cancelQuiz()
  })

  /** Antippen: dieses Zeichen ruhig noch einmal (bricht den ersten Aufbau ab, die übrigen stehen dann fertig da) */
  async function replay(i: number) {
    if (failed[i]) return
    run++
    const datas = await Promise.all(loaded.map((p) => p.catch(() => null)))
    datas.forEach((d, k) => d && k !== i && writers[k] && create(k, d))
    const d = datas[i]
    if (!d) return
    if (still()) return void create(i, d)
    await create(i, d, REPLAY)?.animateCharacter()
  }

  // Farben folgen „Töne farbig“ und dem Farbschema
  $effect(() => {
    void tones
    void app.settings.theme
    writers.forEach((w, i) => w?.updateColor('strokeColor', colorOf(i)))
  })
</script>

{#snippet tile(i: number)}
  {@const ch = chars[i]}
  <button class="tile" aria-label="Strichfolge von {ch} abspielen" title="Strichfolge abspielen" onclick={() => replay(i)}>
    <svg class="grid" viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none">
      <rect x="0.5" y="0.5" width="99" height="99" rx="6" class="frame" />
      <line x1="2" y1="2" x2="98" y2="98" />
      <line x1="98" y1="2" x2="2" y2="98" />
      <line x1="50" y1="0.5" x2="50" y2="99.5" />
      <line x1="0.5" y1="50" x2="99.5" y2="50" />
    </svg>
    {#if failed[i]}
      <span class="plain" lang="zh-Hans">{ch}</span>
    {:else}
      <div class="host" bind:this={hosts[i]} aria-hidden="true"></div>
    {/if}
  </button>
{/snippet}

{#if chars.length}
  <div class="strokes" role="group" aria-label={groups.some((g) => g.de) ? 'Strichfolge und Zerlegung' : 'Strichfolge'}>
    {#each groups as g, gi (gi)}
      <div class="part">
        <div class="tiles">
          {#each g.idx as i (i)}{@render tile(i)}{/each}
        </div>
        {#if g.de}<span class="part-de" class:fn={g.de.startsWith('(')}>{g.de}</span>{/if}
      </div>
    {/each}
  </div>
{/if}

<style>
  .strokes {
    display: flex;
    gap: 10px 16px;
    justify-content: center;
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .part {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .tiles {
    display: flex;
    gap: 4px;
  }
  /* Bedeutung des Teils: höchstens so breit wie seine Kästchen, sonst umbrechen */
  .part-de {
    width: 0;
    min-width: 100%;
    font-size: 0.8rem;
    line-height: 1.25;
    text-align: center;
    color: var(--muted);
    text-wrap: balance;
  }
  .part-de.fn {
    font-style: italic;
  }
  .tile {
    position: relative;
    width: 76px;
    height: 76px;
    padding: 0;
    border: 0;
    border-radius: 10px;
    background: var(--surface);
    box-shadow: 0 1px 0 var(--line);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .tile:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .grid {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: var(--grid);
    stroke-width: 0.45;
    stroke-dasharray: 2 2;
    vector-effect: non-scaling-stroke;
    opacity: 0.7;
  }
  .grid .frame {
    stroke: var(--line);
    stroke-dasharray: none;
    stroke-width: 0.8;
  }
  .host {
    position: absolute;
    inset: 0;
  }
  .plain {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-zh);
    font-size: 3.2rem;
    line-height: 1;
    color: var(--ink);
  }
</style>
