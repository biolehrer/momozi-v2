<script lang="ts">
  // Übersicht des Bereichs mit echtem Material (ruht, vorerst ohne Kachel unter „Üben“, #/clips; Name und Plan in lib/clips.ts). Stand:
  // Gerüst ohne Inhalte. Oben eine kurze Einführung, darunter der Beispiel-Ablauf (#/clips/beispiel) und je HSK-Stufe
  // leere Plätze, die zeigen, was eine Karte später trägt: Vorschaubild, Szene, Länge und wie viele Wörter man schon
  // kennt. Ganz unten, woher das Material kommen darf. Die Tab-Leiste bleibt sichtbar.
  import Header from '../../components/Header.svelte'
  import Icon from '../../components/Icon.svelte'
  import { CLIPS_NAME } from '../../lib/clips'
  import { go } from '../../lib/router.svelte'

  /** Plätze je Stufe im Gerüst */
  const SLOTS = [
    { level: 1, count: 2 },
    { level: 2, count: 1 },
  ]
</script>

<svelte:head><title>{CLIPS_NAME} – Momozì 2</title></svelte:head>

<Header title={CLIPS_NAME} backTo="/ueben" />

<div class="page no-dock clips">
  <section class="intro">
    <p>Kurze Clips mit echten Menschen: erst grob verstehen, dann genau hinhören, am Ende mitlesen.</p>
    <p class="muted small">Noch ohne Clips, hier siehst du den Aufbau.</p>
  </section>

  <button class="example" onclick={() => go('/clips/beispiel')}>
    <span class="thumb dark" aria-hidden="true"><Icon name="play" size={26} /></span>
    <span class="text">
      <span class="title">So läuft ein Clip</span>
      <span class="sub">Beispiel mit Platzhaltern, etwa 5 bis 7 Minuten</span>
    </span>
    <span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
  </button>

  {#each SLOTS as s (s.level)}
    <section class="level" aria-labelledby="clips-hsk{s.level}">
      <h2 class="section-title" id="clips-hsk{s.level}">HSK {s.level}</h2>
      <ul class="slots">
        {#each Array.from({ length: s.count }, (_, i) => i) as i (i)}
          <li class="slot" aria-label="Platz für einen Clip">
            <span class="thumb" aria-hidden="true"><Icon name="clip" size={24} /></span>
            <span class="text">
              <span class="title">Platz für einen Clip</span>
              <span class="meta" aria-hidden="true">
                <span>Szene</span>
                <span class="dotsep"></span>
                <span>0:30</span>
              </span>
              <span class="meta" aria-hidden="true">– von – Wörtern bekannt</span>
            </span>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
  <p class="muted small more">Höhere Stufen kommen dazu, sobald es passendes Material gibt.</p>

  <section class="sources">
    <h2>Woher die Clips kommen</h2>
    <p>Nur echtes Material, nichts von einer KI: frei lizenzierte Videos oder solche, die der Kanal selbst veröffentlicht hat. Quelle und Lizenz stehen bei jedem Clip.</p>
  </section>
</div>

<style>
  .clips {
    max-width: 560px;
  }
  .intro {
    padding: 12px 16px;
    border-radius: 16px;
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .intro p {
    margin: 0;
    line-height: 1.5;
  }
  .intro p + p {
    margin-top: 6px;
  }
  /* Beispiel-Ablauf: die eine Hauptaktion der Seite, darum als kräftige Karte im App-Rot */
  .example {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    margin-top: 16px;
    padding: 12px 14px 12px 12px;
    border: 0;
    border-radius: 18px;
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: inset 0 -5px 0 rgb(0 0 0 / 0.16);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .example:global(.pressed) {
    transform: translateY(2px);
    box-shadow: inset 0 -3px 0 rgb(0 0 0 / 0.16);
  }
  .example:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  .example .sub {
    opacity: 0.9;
  }
  .chev {
    margin-left: auto;
    display: inline-flex;
    flex-shrink: 0;
  }
  /* Vorschaubild im Format 16:9 */
  .thumb {
    flex-shrink: 0;
    width: 104px;
    aspect-ratio: 16 / 9;
    border-radius: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    color: var(--muted);
  }
  .thumb.dark {
    background: rgb(0 0 0 / 0.22);
    color: var(--accent-ink);
  }
  .text {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .title {
    font-weight: 750;
    font-size: 1.02rem;
    line-height: 1.25;
  }
  .sub,
  .meta {
    font-size: 0.86rem;
    line-height: 1.35;
  }
  .level .section-title {
    margin-top: 26px;
  }
  .slots {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  /* leerer Platz: gestrichelt, damit er nicht nach fertigem Inhalt aussieht */
  .slot {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 10px 12px;
    border-radius: 16px;
    border: 1.5px dashed var(--line);
    color: var(--muted);
  }
  .slot .thumb {
    width: 88px;
    background: transparent;
    border: 1.5px dashed var(--line);
  }
  .slot .title {
    font-weight: 650;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 6px;
  }
  .dotsep {
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.6;
  }
  .more {
    margin: 12px 4px 0;
  }
  .sources {
    margin-top: 28px;
    padding-top: 14px;
    border-top: var(--hair) solid var(--line);
  }
  .sources h2 {
    font-size: 1rem;
  }
  .sources p {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 0.92rem;
    line-height: 1.5;
  }
  @media (hover: hover) and (pointer: fine) {
    .example:hover {
      filter: brightness(1.05);
    }
  }
</style>
