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
  import { sliding, switchTab } from '../../lib/zeichen/slide'
  import { EDGE, swipeTarget, tabIndex } from '../../lib/zeichen/swipe'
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

  let area = $state<HTMLElement | null>(null)
  let start: { x: number; y: number; t: number } | null = null

  /** Nur Wische auf dem Bereich selbst; in Fenstern nicht */
  function ownGesture(t: EventTarget | null): boolean {
    if (!(t instanceof Element) || !area?.contains(t)) return true
    return !!t.closest('input, textarea, select, [role="menu"], [role="dialog"], [data-backdrop], .table-scroll')
  }

  function onTouchStart(e: TouchEvent) {
    const p = e.touches[0]
    const inside = p.clientX > EDGE && p.clientX < innerWidth - EDGE
    start =
      e.touches.length === 1 && tabIndex(route.path) >= 0 && inside && !ownGesture(e.target)
        ? { x: p.clientX, y: p.clientY, t: e.timeStamp }
        : null
  }

  function onTouchEnd(e: TouchEvent) {
    if (!start) return
    const p = e.changedTouches[0]
    const to = swipeTarget(route.path, p.clientX - start.x, p.clientY - start.y, e.timeStamp - start.t)
    start = null
    if (to) switchTab(to, route.path)
  }
</script>

<svelte:head><title>Töne – Momozì 2</title></svelte:head>

<svelte:window ontouchstart={onTouchStart} ontouchend={onTouchEnd} ontouchcancel={() => (start = null)} />

<div class="area tone-area" class:slide-left={slide === 'left'} class:slide-right={slide === 'right'} bind:this={area}>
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
    animation: from-right 0.45s both;
  }
  .slide-right :global(.page) {
    animation: from-left 0.45s both;
  }
  @keyframes from-right {
    0% {
      transform: translateX(100vw);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
    }
    70% {
      transform: translateX(-8px);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: none;
    }
  }
  @keyframes from-left {
    0% {
      transform: translateX(-100vw);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
    }
    70% {
      transform: translateX(8px);
      animation-timing-function: ease-in-out;
    }
    100% {
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .slide-left :global(.page),
    .slide-right :global(.page) {
      animation: none;
    }
  }
</style>
