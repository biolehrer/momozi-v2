<script module lang="ts">
  /** zuletzt gezeigter Reiter (-1: keiner); der Bereich wird bei jedem Seitenwechsel neu aufgebaut (App.svelte) */
  let lastTab = -1
</script>

<script lang="ts">
  // Bereich „Töne“ (Kachel unter „Üben“), aufgebaut wie „Pinyin üben“ (views/pinyin/PinyinArea.svelte). Oben zwei
  // Reiter (PinyinNav.svelte), unten bleibt die Tab-Leiste:
  //   #/toene             Lernen: kurzer Pfad in Etappen (Töne, Tonänderungen, Schreibweise)
  //   #/toene/uebersicht  alles auf einer Seite zum Nachschlagen, dazu die freien Hörübungen
  // Eine Etappe (#/toene/etappe?id=…) läuft im Vollbild (ToneStage.svelte), ihre Runde in der Hörübung
  // (#/toene-ueben?etappe=…). Inhalte aus content/toene.json, Rechenlogik in lib/tones/tone-stages.ts. Zwischen den Reitern
  // wechselt man auch mit einem Wisch (lib/zeichen/swipe.ts, lib/zeichen/slide.ts).
  import { onDestroy } from 'svelte'
  import PinyinNav from '../../components/pinyin/PinyinNav.svelte'
  import { course } from '../../lib/course.svelte'
  import { route } from '../../lib/router.svelte'
  import { loadToneProgress } from '../../lib/tones/tone-progress.svelte'
  import { sliding } from '../../lib/zeichen/slide'
  import { tabIndex } from '../../lib/zeichen/swipe'
  import { tabDrag } from '../../lib/zeichen/tab-drag'
  import ToneOverview from './ToneOverview.svelte'
  import TonePath from './TonePath.svelte'

  const TABS = [
    { path: '/toene', label: 'Etappen' },
    { path: '/toene/uebersicht', label: 'Übersicht' },
  ]

  void loadToneProgress()
  const file = course.data?.tones ?? null

  /** ohne Folienwechsel (ältere Browser): Richtung, aus der der neue Reiter hereingleitet */
  const tab = tabIndex(route.path)
  const slide = tab >= 0 && lastTab >= 0 && tab !== lastTab && !sliding() ? (tab > lastTab ? 'left' : 'right') : null
  lastTab = tab
  onDestroy(() => {
    const next = location.hash.replace(/^#/, '').split('?')[0]
    if (next !== '/toene' && next !== '/toene/uebersicht') lastTab = -1
  })

</script>

<svelte:head><title>Töne – Momozì 2</title></svelte:head>

<div class="area tone-area" class:slide-left={slide === 'left'} class:slide-right={slide === 'right'} {@attach tabDrag()}>
  <PinyinNav tabs={TABS} label="Töne" />
  {#if route.path === '/toene/uebersicht' || !file?.units?.length}
    <ToneOverview />
  {:else}
    <TonePath units={file.units} paragraphs={file.intro} />
  {/if}
</div>

<style>
  .area {
    overflow-x: clip;
  }
  .slide-left :global(.page) {
    animation: from-right var(--dur-calm) var(--spring-calm) both;
  }
  .slide-right :global(.page) {
    animation: from-left var(--dur-calm) var(--spring-calm) both;
  }
  @keyframes from-right {
    from {
      transform: translateX(100vw);
    }
  }
  @keyframes from-left {
    from {
      transform: translateX(-100vw);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .slide-left :global(.page),
    .slide-right :global(.page) {
      animation: none;
    }
  }
</style>
