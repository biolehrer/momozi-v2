<script lang="ts">
  // Hauptnavigation – je nach Bildschirm:
  //  Handy (< 700 px): schwebende Leiste unten mit runden Ecken
  //  Tablet hochkant (≥ 700 px): schmale Icon-Leiste links
  //  Tablet quer / PC (≥ 1100 px): Seitenleiste links mit Namen
  import Icon from './Icon.svelte'
  import Logo from './Logo.svelte'
  import { mount, onMount, tick, unmount, type Component } from 'svelte'
  import { goTab, nextRoute, route, tabPage } from '../lib/router.svelte'
  import { PREVIEW } from '../lib/preview'
  import { tabOf, type Tab } from '../lib/tabs'
  import { streak } from '../lib/streak.svelte'
  import { glideWith, hoverGlide } from '../lib/glide'
  import { tabPager } from '../lib/tab-pager'
  import { still } from '../lib/motion'

  /**
   * Seiten, die die Leiste vorab unsichtbar aufbauen darf, damit sie beim Wischen schon als Abbild bereitliegen (je
   * Reiter seine Startseite; der Lernpfad fehlt, er tut beim Aufbau zu viel: Rolle, Momo, Vorladen)
   */
  let { previews = {} }: { previews?: Partial<Record<Tab, Component>> } = $props()

  const tabs = [
    { path: '/', label: 'Lernen', icon: 'flag' },
    { path: '/ueben', label: 'Üben', icon: 'cap' },
    { path: '/einstellungen', label: 'Optionen', icon: 'settings' },
  ] as const

  function isCurrent(path: string) {
    return tabOf(route.path) === path
  }

  /**
   * Reiter, über dem nach dem Wischen losgelassen wurde: Die Seite wird erst echt, wenn alles steht (lib/tab-pager.ts),
   * die Leiste zeigt ihn aber gleich als gewählt
   */
  let landing = $state<Tab | null>(null)
  const marked = (path: string) => (landing ?? tabOf(route.path)) === path
  $effect(() => {
    if (!landing) return
    if (tabOf(route.path) === landing) {
      landing = null
      return
    }
    // falls der Wechsel ausbleibt: sobald die Seiten stehen, gilt wieder, was der Router zeigt
    let frame = requestAnimationFrame(function check() {
      if (pager.active()) frame = requestAnimationFrame(check)
      else landing = null
    })
    return () => cancelAnimationFrame(frame)
  })

  /** Rail und Seitenleiste (gleiche Bedingung wie unten und in app.css): Markierung hinter dem ganzen Reiter */
  const RAIL = '(min-width: 700px), (orientation: landscape) and (min-width: 560px) and (max-height: 500px)'
  const rail = () => matchMedia(RAIL).matches
  /**
   * Gleiten die Seiten mit dem Tropfen (lib/tab-pager.ts)? Am Handy nebeneinander, an der Leiste links untereinander,
   * dort aber nur mit Touch (Tablet); mit der Maus wechselt ein Klick die Seite wie bisher mit Überblenden
   */
  const swipes = () => !rail() || navigator.maxTouchPoints > 0
  /** Markierung gleitet zum gewählten Reiter: am Handy die Pille hinter dem Symbol, sonst der ganze Reiter. Gegriffen
   * oder unterwegs wächst sie am Handy zu einem Tropfen über den ganzen Reiter, und die Leiste gibt nach (lib/glide.ts).
   * Beim Wischen über die Leiste gleiten die Seiten mit dem Tropfen mit (`swipes`) */
  const mark = glideWith(
    '[aria-current="page"]',
    (el) => (rail() ? el : el.querySelector<HTMLElement>('.icon-wrap')),
    (el) => el,
    // am Handy gibt die ganze schwebende Leiste nach, die Seitenleiste bleibt stehen
    (box) => (rail() ? null : box.closest<HTMLElement>('.tabbar')),
    (at, lift, held) => {
      if (at === null || swipes()) pager.track(at, lift, held)
    },
  )

  /** zu Reiter `i` wechseln, ohne Überblenden; erfüllt, sobald die neue Seite steht */
  async function show(i: number) {
    const changed = nextRoute()
    if (!goTab(tabs[i].path)) return
    // höchstens kurz auf die neue Seite warten (der Verlauf springt erst zurück, dann vor)
    await Promise.race([changed, new Promise((r) => setTimeout(r, 400))])
    await tick()
  }
  const pager = tabPager(
    tabs.length,
    () => tabs.findIndex((t) => isCurrent(t.path)),
    show,
    // angehoben ist der Tropfen unterwegs (lib/glide.ts), beim Landen setzt er sich
    () => !!document.querySelector('nav.tabbar .seg-glide.lifted'),
    // an der Leiste links liegen die Seiten untereinander wie ihre Reiter
    rail,
  )
  onMount(() => () => pager.stop())

  // Nach dem Start und nach jeder Lektion (dann kommt die Leiste neu): die Startseiten der anderen Reiter in ruhigen
  // Momenten einmal aufbauen und abbilden, eine nach der anderen. Nur wo die Seiten mit dem Tropfen gleiten (`swipes`).
  onMount(() => {
    let stopped = false
    const idle = (fn: () => void) =>
      'requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 300)
    const next = (k: number) => {
      if (stopped || k >= tabs.length) return
      const t = tabs[k]
      const page = previews[t.path]
      if (!page || isCurrent(t.path) || tabPage(t.path) !== t.path || !swipes()) return next(k + 1)
      idle(() => {
        if (stopped) return
        void pager
          .preload(
            k,
            (host) => {
              const c = mount(page, { target: host, context: new Map([[PREVIEW, true]]) })
              return () => void unmount(c)
            },
            // nach einer Lektion stimmen Zahlen und Stand nicht mehr: neu aufbauen
            true,
          )
          .finally(() => next(k + 1))
      })
    }
    const t = setTimeout(() => next(0), 1200)
    return () => {
      stopped = true
      clearTimeout(t)
    }
  })

  /** erst nach dem Start federt das Symbol eines neu gewählten Reiters, nicht schon beim Öffnen der App */
  let ready = $state(false)
  onMount(() => {
    const t = setTimeout(() => (ready = true), 400)
    return () => clearTimeout(t)
  })

  /**
   * Tipp auf einen Reiter: Die Seiten blenden kurz über (View Transitions, wo der Browser sie kennt; ein neuer Tipp
   * beendet einen laufenden Übergang). Ist die Startseite des Reiters schon offen, scrollt sie nach oben.
   */
  function open(tab: Tab) {
    // nach dem Wischen: Die Seiten gleiten schon, der Reiter wechselt ohne Überblenden
    if (pager.active()) {
      landing = tab
      return pager.release(tabs.findIndex((t) => t.path === tab))
    }
    // die Seiten liegen nebeneinander (Handy) oder untereinander (Tablet): Ein Tipp schiebt sie hinüber wie das Wischen
    if (!isCurrent(tab) && swipes() && !still()) {
      landing = tab
      if (pager.slide(tabs.findIndex((t) => t.path === tab))) return
      landing = null
    }
    // Abbild der Seite, die man verlässt, fürs nächste Wischen
    if (!isCurrent(tab)) pager.remember()
    if (!isCurrent(tab) && typeof document.startViewTransition === 'function' && !still()) {
      const root = document.documentElement
      root.dataset.vt = 'tab'
      const vt = document.startViewTransition(async () => {
        const changed = nextRoute()
        if (!goTab(tab)) return
        // höchstens kurz auf die neue Seite warten (der Verlauf springt erst zurück, dann vor)
        await Promise.race([changed, new Promise((r) => setTimeout(r, 400))])
        await tick()
      })
      void vt.finished.finally(() => {
        if (root.dataset.vt === 'tab') delete root.dataset.vt
      })
      return
    }
    if (!goTab(tab)) window.scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' })
  }
</script>

<!-- Finger auf der Leiste: Bühne mit den Abbildern der Seiten schon bereitlegen (lib/tab-pager.ts, `prime`) -->
<nav
  class="tabbar"
  aria-label="Hauptnavigation"
  onpointerdown={() => {
    if (swipes() && !still()) pager.prime()
  }}
>
  <div class="brand" aria-hidden="true">
    <Logo size={44} />
    <span class="name">Momozì 2</span>
  </div>
  <div class="inner" class:ready {@attach mark} {@attach hoverGlide('.tab')}>
    {#each tabs as t (t.path)}
      <button
        class="tab"
        class:current={marked(t.path)}
        data-tab={t.path}
        aria-current={marked(t.path) ? 'page' : undefined}
        onclick={() => open(t.path)}
      >
        <span class="icon-wrap">
          <Icon name={t.icon} size={24} />
          <!-- kurz vor Mitternacht, Serie läuft, heute noch nicht geübt (lib/streak.svelte.ts) -->
          {#if t.path === '/' && streak.warn && route.path !== '/'}<span class="dot" aria-label="Heute noch nicht geübt"></span>{/if}
        </span>
        <span>{t.label}</span>
      </button>
    {/each}
  </div>
</nav>

<style>
  /* Handy (< 700 px): schwebende Leiste mit runden Ecken, etwas Abstand zu den Rändern, aber über die ganze Breite,
     leicht durchscheinend; der aktuelle Tab in der Akzentfarbe (Rot) mit kleiner Pille hinter dem Symbol */
  .tabbar {
    position: fixed;
    z-index: 10;
  }
  .brand {
    display: none;
  }
  .inner {
    --unpicked: var(--muted);
    max-width: 560px;
    margin: 0 auto;
    display: flex;
  }
  .icon-wrap {
    position: relative;
    display: inline-flex;
    padding: 3px 16px;
    border-radius: 999px;
  }
  /* bis die gleitende Markierung steht (lib/glide.ts), markiert sich der Reiter selbst */
  .inner:not(:global(.glides)) .tab.current .icon-wrap {
    background: var(--accent-soft);
  }
  /* neu gewählt: das Symbol federt einmal */
  .ready .tab.current .icon-wrap :global(svg) {
    animation: tab-pop var(--dur-bouncy) var(--spring-bouncy);
  }
  @keyframes tab-pop {
    from {
      transform: scale(0.8);
    }
  }
  .icon-wrap .dot {
    position: absolute;
    top: 1px;
    right: 12px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--bad);
    border: 2px solid var(--surface);
  }
  .tab {
    flex: 1;
    border: none;
    background: transparent;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--muted);
    cursor: pointer;
    touch-action: manipulation;
    transition: color var(--dur-snappy) ease-out;
  }
  /* gewählt nur an Farbe und Markierung, gleiche Schriftstärke: So zuckt beim Wechsel nichts */
  .tab.current {
    color: var(--accent);
  }
  .tab:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  /* Handy (Gegenstück zur Rail-Bedingung unten, siehe app.css „Bildschirmgrößen“) */
  @media (max-width: 699px) and (orientation: portrait), (max-width: 559px), (max-width: 699px) and (min-height: 501px) {
    .tabbar {
      left: calc(12px + var(--safe-left));
      right: calc(12px + var(--safe-right));
      bottom: var(--tabbar-gap);
      border-radius: 24px;
      border: 1px solid var(--tabbar-line);
      background: var(--tabbar-bg);
      box-shadow: var(--tabbar-shadow);
      -webkit-backdrop-filter: blur(18px) saturate(1.5);
      backdrop-filter: blur(18px) saturate(1.5);
    }
    /* Höhe samt Rand genau --tabbar-h (Seiten und Fenster rechnen damit, app.css) */
    .inner {
      height: calc(var(--tabbar-h) - 2px);
      padding: 0 4px;
    }
    .tab {
      border-radius: 20px;
    }
    /* Ist ein kleines Fenster offen (die Lektion im Pfad), liegt die Leiste über dem abgedunkelten Grund und bleibt
       bedienbar (components/Popup.svelte) */
    :global(html:has(.backdrop.sheet)) .tabbar {
      z-index: 42;
    }
  }
  /* ---------- Rail: schmale Leiste links ---------- */
  @media (min-width: 700px), (orientation: landscape) and (min-width: 560px) and (max-height: 500px) {
    .tabbar {
      top: 0;
      bottom: 0;
      left: 0;
      width: var(--nav-w);
      background: var(--surface);
      border-right: 1px solid var(--line);
      padding: calc(var(--safe-top) + 16px) 0 calc(var(--safe-bottom) + 16px) var(--safe-left);
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .brand {
      display: flex;
      justify-content: center;
    }
    .name {
      display: none;
    }
    .inner {
      flex-direction: column;
      max-width: none;
      margin: 0;
      padding: 0 10px;
      gap: 6px;
    }
    .tab {
      flex: none;
      height: 64px;
      border-radius: 14px;
      gap: 4px;
    }
    .inner:not(:global(.glides)) .tab.current {
      background: var(--accent-soft);
    }
    .icon-wrap {
      padding: 0;
    }
    .inner:not(:global(.glides)) .tab.current .icon-wrap {
      background: none;
    }
    .icon-wrap .dot {
      top: -2px;
      right: -4px;
    }
  }

  /* ---------- Seitenleiste mit Namen ---------- */
  @media (min-width: 1100px) {
    .tabbar {
      gap: 24px;
    }
    .brand {
      justify-content: flex-start;
      align-items: center;
      gap: 12px;
      padding: 0 20px;
    }
    .name {
      display: block;
      font-size: 1.2rem;
      font-weight: 750;
    }
    .inner {
      padding: 0 12px;
      gap: 4px;
    }
    .tab {
      height: 48px;
      flex-direction: row;
      justify-content: flex-start;
      gap: 14px;
      padding: 0 14px;
      border-radius: 12px;
      font-size: 1rem;
      color: var(--ink);
    }
    .tab :global(svg) {
      color: var(--muted);
    }
    .tab.current,
    .tab.current :global(svg) {
      color: var(--accent);
    }
  }

  /* mit Maus gleitet ein heller Grund von Reiter zu Reiter (lib/glide.ts, hoverGlide); bis er steht, leuchtet der Reiter
     selbst auf */
  @media (hover: hover) and (pointer: fine) {
    .inner:not(:global(.hover-glides)) .tab:not(.current):hover {
      background: var(--surface-2);
    }
  }
</style>
