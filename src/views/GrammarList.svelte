<script lang="ts">
  // „Grammatik“ (#/grammatik), Unterseite von „Üben“ (PracticeHub.svelte): alle Regeln und Kultur-Einschübe, die man im
  // Lernpfad schon hatte, nach Einheiten in der Reihenfolge des Pfads (lib/grammar.ts), jede mit Titel und Kurzfassung.
  // Gegliedert wie der Lehrplan (Syllabus.svelte): jede Einheit eine Karte mit Symbol und Farbe wie im Lernpfad, zum
  // Aufklappen, damit die Liste auch mit vielen Lektionen kurz bleibt. Anfangs ist nur die Einheit mit der zuletzt
  // dazugekommenen Regel offen; „Alles aufklappen“ öffnet alle zum Durchlesen. Sobald Regeln aus mehr als einer
  // HSK-Stufe da sind, liegt darüber eine Ebene je Stufe, ebenfalls zum Aufklappen (anfangs die neueste offen): So lässt
  // sich Grammatik aus früheren Stufen nachschlagen, ohne die Stufe zu wechseln.
  // Ein Tipp auf eine Regel öffnet die ganze Karte im Fenster (components/GrammarPopup.svelte); von dort geht es zum
  // gezielten Üben mit Sätzen aus Bausteinen (#/grammatik/ueben?id=…). Regeln, die noch nicht dran waren, stehen hier
  // nicht (nachlesen lassen sie sich im Lehrplan); im Testmodus „Alle Lektionen freischalten“ stehen alle da.
  // Oben ein Suchfeld für Zeichen, Pinyin und deutsche Stichwörter (searchRules), darunter die Stufen, die aktuelle zuerst.
  // Gegenüberstellungen (二 oder 两? 把 oder 被? …) stehen darunter in einer eigenen, eingeklappten Gruppe
  // (splitContrasts); geübt werden sie mit „Welcher Satz passt?“ und „Umformen“ (lib/lesson/contrast.ts).
  import { disclose } from '../lib/disclose'
  import { untrack } from 'svelte'
  import GrammarPopup from '../components/GrammarPopup.svelte'
  import AreaHeader from '../components/AreaHeader.svelte'
  import Icon from '../components/Icon.svelte'
  import RichText from '../components/RichText.svelte'
  import SearchField from '../components/SearchField.svelte'
  import { unitHue } from '../lib/colors'
  import { insertKind } from '../lib/content'
  import { course, zhReaderFor } from '../lib/course.svelte'
  import { initiallyOpen, pinyinKeyOf, ruleHad, rulesByLevel, rulesByUnit, searchRules, splitContrasts, unitKey, type RuleEntry, type RuleUnit } from '../lib/grammar'
  import { isIconName } from '../lib/icons'
  import { partsDoneOf } from '../lib/progress.svelte'
  import { app } from '../lib/state.svelte'
  import { count } from '../lib/syllabus'
  import { zhTextParts } from '../lib/zh-text'

  const data = course.data!
  /** alle Regeln des Pfads (nur geprüfte) und die, die man schon hatte */
  const all = rulesByUnit(data.path, data.grammar)
  const had = $derived(splitContrasts(app.settings.unlockAll ? all : rulesByUnit(data.path, data.grammar, (_, src) => ruleHad(src, partsDoneOf))))
  const units = $derived(had.units)
  /** Gegenüberstellungen, die man schon hatte: eigene Liste über den Einheiten */
  const contrasts = $derived(had.contrasts)
  const levels = $derived(rulesByLevel(units))
  const total = all.reduce((n, u) => n + u.rules.length, 0)
  const shown = $derived(units.reduce((n, u) => n + u.rules.length, 0) + contrasts.length)
  /** die erste Regel im Pfad, für den Hinweis, solange noch keine dran war */
  const first = all[0]?.rules[0]?.src.lesson
  /** mehrere HSK-Stufen: eine Ebene je Stufe über den Einheiten */
  const multi = $derived(levels.length > 1)

  /** offene Stufen und Einheiten; anfangs das Neueste */
  const start = untrack(() => initiallyOpen(levels))
  let levelOpen = $state<Record<number, boolean>>(start.level === undefined ? {} : { [start.level]: true })
  let unitOpen = $state<Record<string, boolean>>(start.unit ? { [start.unit]: true } : {})
  /** alles offen: Einheiten und (bei mehreren) Stufen */
  const everything = $derived(units.every((u) => unitOpen[unitKey(u)]) && (!multi || levels.every((l) => levelOpen[l.level])))
  /** beide Ebenen auf- oder zuklappen; danach lässt sich jede weiter einzeln umschalten */
  function toggleAll() {
    const open = !everything
    levelOpen = Object.fromEntries(levels.map((l) => [l.level, open]))
    unitOpen = Object.fromEntries(units.map((u) => [unitKey(u), open]))
  }
  /** Umfang einer Einheit oder Stufe, wie im Lehrplan */
  function facts(list: readonly RuleUnit[]): string[] {
    const rules = list.flatMap((u) => u.rules)
    const culture = rules.filter((r) => r.culture).length
    return [
      count(rules.length - culture, 'Regel', 'Regeln'),
      ...(culture ? [`${culture} Kultur`] : []),
    ]
  }

  let open = $state<string | null>(null)
  let contrastsOpen = $state(false)

  /** Suche über alle Regeln, die man schon hatte, auch die Gegenüberstellungen; das Neueste zuerst */
  let query = $state('')
  const newest = (a: RuleEntry, b: RuleEntry) => b.src.lesson.level - a.src.lesson.level || b.src.lesson.number - a.src.lesson.number
  const found = $derived(
    searchRules([...units.flatMap((u) => u.rules), ...contrasts].sort(newest), query, (id) => {
      const g = data.grammar.get(id)
      return { title: g?.title ?? '', summary: g?.summary ?? '', pinyin: titlePinyin(id) }
    }),
  )
  /** Pinyin der chinesischen Wörter im Titel (Suche mit „ba“ oder „bǐ“), einmal je Regel berechnet */
  const pinyinOf = new Map<string, string>()
  function titlePinyin(id: string): string {
    let key = pinyinOf.get(id)
    if (key === undefined) {
      const g = data.grammar.get(id)
      key = g ? pinyinKeyOf(zhTextParts(g.title, zhReaderFor(g.level))) : ''
      pinyinOf.set(id, key)
    }
    return key
  }
  /** aktuelle Stufe zuerst */
  const newestFirst = $derived([...levels].reverse())
</script>

{#snippet ruleButton(r: RuleEntry, from = false)}
  {@const g = data.grammar.get(r.id)!}
  <button class="list-item rule {from ? unitHue(r.src.lesson.unitNumber, r.src.lesson.level) : ''}" onclick={() => (open = r.id)}>
    <span class="grow">
      <span class="r-title">{#if r.culture}<span class="badge">Kultur</span>&nbsp;{/if}<RichText text={insertKind(g.title).title} /></span>
      <span class="r-sum"><RichText text={g.summary} /></span>
      {#if from}<span class="r-from">HSK {r.src.lesson.level} · Lektion {r.src.lesson.number}</span>{/if}
    </span>
    <span class="r-chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
  </button>
{/snippet}

<!-- Angaben wie „4 Grammatikpunkte · 1 Kultur-Einschub“: Umbruch nur zwischen zwei Angaben -->
{#snippet factLine(list: readonly string[])}{#each list as f, i (i)}{#if i}{' '}{/if}<span class="fact">{i ? '· ' : ''}{f}</span>{/each}{/snippet}

{#snippet unitCards(list: readonly RuleUnit[])}
  <div class="units">
    {#each list as u (unitKey(u))}
      <details class="unit {unitHue(u.number, u.level)}" bind:open={unitOpen[unitKey(u)]} {@attach disclose}>
        <summary class="unit-head">
          <span class="unit-icon" aria-hidden="true">{#if u.icon && isIconName(u.icon)}<Icon name={u.icon} size={22} />{:else}{u.number}{/if}</span>
          <span class="grow">
            <span class="kicker">Rolle {u.number}</span>
            <span class="unit-title">{u.title}</span>
            <span class="muted small block">{@render factLine(facts([u]))}</span>
          </span>
          <span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
        </summary>
        <div class="rules">
          {#each u.rules as r (r.id)}{@render ruleButton(r)}{/each}
        </div>
      </details>
    {/each}
  </div>
{/snippet}

<svelte:head><title>Grammatik – Momozì 2</title></svelte:head>

<AreaHeader title="Grammatik" />

<div class="page reading no-dock">
  {#if shown}
    <p class="intro muted">Die Regeln aus deinen Lektionen. Tippe eine an, um sie zu lesen und zu üben.</p>
    <div class="find"><SearchField placeholder="Suchen: Zeichen oder Stichwort" bind:value={query} aria-label="Grammatik durchsuchen" /></div>
    {#if query.trim()}
      <div class="rules c-list found">
        {#each found as r (r.id)}{@render ruleButton(r, true)}{:else}<p class="muted small none">Keine Regel gefunden.</p>{/each}
      </div>
    {:else}
      {#if units.length > 1}
        <div class="tools">
          <button class="btn small ghost all" onclick={toggleAll}>{everything ? 'Alles zuklappen' : 'Alles aufklappen'}</button>
        </div>
      {/if}
      {#if multi}
        <div class="levels">
          {#each newestFirst as lv (lv.level)}
            <details class="level" bind:open={levelOpen[lv.level]} {@attach disclose}>
              <summary class="level-head">
                <span class="grow">
                  <span class="level-title">HSK {lv.level}</span>
                  <span class="muted small block"
                    >{@render factLine([count(lv.units.length, 'Rolle', 'Rollen'), ...facts(lv.units)])}</span
                  >
                </span>
                <span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
              </summary>
              {@render unitCards(lv.units)}
            </details>
          {/each}
        </div>
      {:else}
        {@render unitCards(units)}
      {/if}
      {#if contrasts.length}
        <details class="level contrasts" bind:open={contrastsOpen} {@attach disclose}>
          <summary class="level-head">
            <span class="grow">
              <span class="level-title">Gegenüberstellungen</span>
              <span class="muted small block">{count(contrasts.length, 'Paar', 'Paare')} ähnlicher Sätze, geübt mit „Welcher Satz passt?“ und „Umformen“</span>
            </span>
            <span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
          </summary>
          <div class="rules c-list">
            {#each contrasts as r (r.id)}{@render ruleButton(r, true)}{/each}
          </div>
        </details>
      {/if}
    {/if}
    {#if shown < total}
      <p class="muted small later">Weitere Regeln kommen mit den nächsten Lektionen.</p>
    {/if}
  {:else}
    <div class="card empty">
      <p>Hier sammeln sich die Grammatikregeln aus deinen Lektionen, zum Nachlesen und zum gezielten Üben.</p>
      {#if first}<p class="muted small">Die erste kommt in Lektion {first.number}: {first.title}</p>{/if}
    </div>
  {/if}
</div>

{#if open}<GrammarPopup id={open} onclose={() => (open = null)} />{/if}

<style>
  .intro {
    margin: 4px 4px 4px;
  }
  .r-from {
    display: block;
    margin-top: 2px;
    color: var(--muted);
    font-size: 0.8rem;
  }
  /* „Alles aufklappen“ unauffällig rechts über den Einheiten, wie im Lehrplan */
  .tools {
    display: flex;
    justify-content: flex-end;
    margin: -4px 4px -12px;
  }
  .all {
    min-height: 40px;
    margin-right: -10px;
    padding: 0 10px;
    color: var(--muted);
    font-size: 0.875rem;
  }
  .levels,
  .units {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .levels {
    gap: 6px;
  }
  .find {
    margin: 16px 0 12px;
  }
  /* Treffer: Erklärung nur angerissen (zwei Zeilen), die ganze steht beim Antippen */
  .found :global(.r-sum) {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .none {
    margin: 8px 10px;
  }
  .contrasts {
    margin-top: 6px;
  }
  .found,
  .contrasts .c-list {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    overflow: hidden;
  }
  /* Stufe: schlichte Zeile wie die Überschrift „HSK 1“ im Lehrplan, aufgeklappt mit ihren Einheiten darunter */
  .level-head {
    padding: 10px 4px;
    border-radius: 10px;
  }
  .level-title {
    display: block;
    font-size: 1.25rem;
    font-weight: 700;
    line-height: 1.3;
  }
  .level[open] {
    padding-bottom: 12px;
  }
  /* Einheit: eigene Karte, Symbol in ihrer Farbe wie im Lernpfad (.hue-N setzt --u und --u-soft) */
  .unit {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    overflow: hidden;
  }
  summary {
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    list-style: none;
    -webkit-tap-highlight-color: transparent;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:global(.pressed) {
    background: var(--press-tint);
  }
  summary:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .unit-head {
    padding: 14px;
  }
  .unit-icon {
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--u-soft);
    color: var(--u);
    font-weight: 700;
  }
  .kicker {
    display: block;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--u);
  }
  .unit-title {
    display: block;
    font-size: 1.05rem;
    font-weight: 700;
    line-height: 1.3;
  }
  .unit-head .muted {
    margin-top: 2px;
  }
  .fact {
    white-space: nowrap;
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
    transition: transform 0.15s ease;
  }
  details[open]:not([data-closing]) > summary > .chev {
    transform: rotate(90deg);
  }
  /* Regeln der Einheit: Zeilen mit Trennlinie unter ihrem Kopf */
  .rules {
    border-top: var(--hair) solid var(--line);
  }
  .rule {
    align-items: center;
  }
  .r-title {
    display: block;
    font-weight: 600;
    line-height: 1.35;
  }
  .r-sum {
    display: block;
    margin-top: 2px;
    font-size: 0.875rem;
    line-height: 1.4;
    color: var(--muted);
  }
  .r-chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
  }
  @media (hover: hover) and (pointer: fine) {
    summary:hover {
      background: var(--surface-2);
    }
  }
  .later {
    margin: 20px 4px 0;
  }
  .empty {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 8px;
  }
  .empty p {
    margin: 0;
  }
</style>
