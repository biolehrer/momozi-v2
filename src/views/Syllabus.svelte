<script lang="ts">
  // Lehrplan zum Nachlesen, unten in den Optionen: was in welcher Einheit und Lektion drankommt (Ziel, Szene, neue
  // Wörter, Grammatik). Erzeugt aus den Lerninhalten (lib/syllabus.ts), zeigt also immer den aktuellen Stand und nur
  // geprüfte Inhalte. Zwei Ebenen zum Aufklappen, damit die Übersicht kurz bleibt: Zugeklappt steht jede Einheit mit
  // Symbol und Farbe wie im Lernpfad, Lernziel und Umfang da; aufgeklappt zeigt sie ihre Lektionen, jede wieder
  // zugeklappt mit Nummer und Umfang. „Alles aufklappen“ öffnet beide Ebenen zum Durchlesen. Aus der Übersicht einer
  // Einheit im Lernpfad (#/lehrplan?einheit=…) steht die Seite gleich bei dieser Einheit, aufgeklappt.
  // Ein Tipp auf einen Grammatikpunkt öffnet seine ganze Karte im Fenster (components/GrammarPopup.svelte), wie unter
  // „Üben“ → Grammatik; üben lässt er sich von dort, sobald man ihn im Lernpfad hatte.
  // Der Abschlusstest ist keine Lektion: Statt Wörtern und Grammatik stehen dort sein Aufbau (Hören und Lesen mit ihren
  // Teilen wie in der HSK-Prüfung) und der Ablauf (Zeit, Wertung), mit denselben Zahlen wie der Test selbst (lib/exam.ts).
  import { onMount } from 'svelte'
  import Facts from '../components/Facts.svelte'
  import GrammarPopup from '../components/GrammarPopup.svelte'
  import Header from '../components/Header.svelte'
  import Hanzi from '../components/Hanzi.svelte'
  import Icon from '../components/Icon.svelte'
  import Pinyin from '../components/Pinyin.svelte'
  import RichText from '../components/RichText.svelte'
  import { unitHue } from '../lib/colors'
  import { insertKind } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import {
    EXAM_ANSWER_TIME,
    EXAM_HEAR_PLAYS,
    EXAM_ITEMS,
    EXAM_PASS,
    SECTION_NAMES,
    examFacts,
    examLayout,
    examNeeded,
    examTasks,
    partNumbers,
    readTime,
    sectionsOf,
  } from '../lib/exam'
  import { count, syllabus } from '../lib/syllabus'
  import { route } from '../lib/router.svelte'
  import { isIconName } from '../lib/icons'
  import { levelBadge } from '../lib/words'
  import { disclose } from '../lib/disclose'
  import { paintVisible } from '../lib/paint-visible'

  const data = course.data!
  const levels = syllabus(data.path, data.levels, data.words, data.grammar, (k) => data.wordLevel.get(k))
  const shown = levels.filter((l) => l.units.length)
  /** Stufen ohne Lektionen */
  const later = levels.filter((l) => !l.units.length).map((l) => l.level)
  /** Abschlusstest einer Stufe: so viele Aufgaben, die Abschnitte mit ihren Teilen, Minuten nach dem Hören */
  function examInfo(level: number) {
    const layout = examLayout(level)
    if (!layout) return undefined
    return {
      total: examTasks(layout).length,
      sections: sectionsOf(layout).map((id) => {
        const parts = layout.parts.filter((p) => p.section === id)
        return { id, parts, tasks: parts.reduce((n, p) => n + p.blocks * EXAM_ITEMS, 0) }
      }),
      minutes: Math.round(readTime(layout) / 60_000),
      writing: layout.parts.some((p) => p.section === 'schreiben'),
    }
  }

  /** offene Einheiten und Lektionen (nach ID); aus dem Lernpfad ist die gewählte Einheit gleich offen */
  const unitId = route.query.get('einheit')
  let unitOpen = $state<Record<string, boolean>>(unitId ? { [unitId]: true } : {})
  let lessonOpen = $state<Record<string, boolean>>({})
  const allUnits = shown.flatMap((lv) => lv.units)
  const allLessons = allUnits.flatMap((u) => u.lessons.map((e) => e.lesson.id))
  /** alles offen: Einheiten und Lektionen */
  const everything = $derived(allUnits.every((u) => unitOpen[u.id]) && allLessons.every((id) => lessonOpen[id]))
  /** beide Ebenen auf- oder zuklappen; danach lässt sich jede Einheit und Lektion weiter einzeln umschalten */
  function toggleAll() {
    const open = !everything
    unitOpen = Object.fromEntries(allUnits.map((u) => [u.id, open]))
    lessonOpen = Object.fromEntries(allLessons.map((id) => [id, open]))
  }
  /** Grammatikpunkt, dessen Karte offen ist */
  let openRule = $state<string | null>(null)

  // aus dem Lernpfad: gleich zur Einheit, erst im nächsten Bild (nach dem Sprung nach oben beim Seitenwechsel)
  onMount(() => {
    if (!unitId) return
    const frame = requestAnimationFrame(() => document.getElementById(`syl-${unitId}`)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  })
</script>


<svelte:head><title>Lehrplan – Momozì 2</title></svelte:head>

<Header title="Lehrplan" backTo="/einstellungen" />

<div class="page no-dock">
  <details class="note" {@attach disclose}>
    <summary
      >Was in welcher Rolle und Lektion drankommt. <span class="more-link muted small"
        >Mehr<span class="more-caret" aria-hidden="true">›</span></span
      ></summary
    >
    <span class="muted small">Eine Lektion zeigt aufgeklappt Ziel, Szene, neue Wörter und Grammatik; ein Tipp auf einen Grammatikpunkt öffnet seine
    ganze Erklärung.{#if data.tones}{' '}Pinyin und Töne übst du gründlich unter „Üben“{#if data.aussprache}, einen
        Überblick gibt vorher der freiwillige Knoten „Aussprache“ vor Lektion 1{/if}. Die Lektionen erklären Tonregeln an
      ihren Beispielen.{/if}</span
    >
  </details>

  {#if !shown.length}<p class="muted">Noch keine Lektionen.</p>{/if}

  {#each shown as lv, li (lv.level)}
    <div class="level-head">
      <h2>HSK {lv.level}</h2>
      {#if li === 0}
        <button class="btn small ghost all" onclick={toggleAll}>{everything ? 'Alles zuklappen' : 'Alles aufklappen'}</button>
      {/if}
    </div>
    <p class="muted small level-facts">
      <Facts list={[
        count(lv.units.length, 'Rolle', 'Rollen'),
        count(lv.lessons, 'Lektion', 'Lektionen'),
        lv.hsk && lv.hsk < lv.words
          ? `${count(lv.hsk, 'HSK-Wort', 'HSK-Wörter')} und ${count(lv.words - lv.hsk, 'Zusatzwort', 'Zusatzwörter')}`
          : count(lv.words, 'neues Wort', 'neue Wörter'),
        count(lv.grammar, 'Grammatikpunkt', 'Grammatikpunkte'),
        ...(lv.culture ? [count(lv.culture, 'Kultur-Einschub', 'Kultur-Einschübe')] : []),
        ...(lv.contrast ? [count(lv.contrast, 'Gegenüberstellung', 'Gegenüberstellungen')] : []),
      ]} />
    </p>
    {#each lv.parts.length ? lv.parts : [undefined] as part (part?.teil ?? 0)}
    {#if part}
      <div class="part-head">
        <h3>Band {part.teil}<span class="muted small">Rollen {part.from}–{part.to}</span></h3>
        <p class="muted small"><Facts list={[count(part.lessons, 'Lektion', 'Lektionen'), count(part.words, 'neues Wort', 'neue Wörter')]} /></p>
      </div>
    {/if}
    <div class="units" {@attach paintVisible}>
      {#each part ? lv.units.filter((u) => u.teil === part.teil) : lv.units as u (u.id)}
        <details class="unit {unitHue(u.number, lv.level)}" id="syl-{u.id}" bind:open={unitOpen[u.id]} {@attach disclose}>
          <summary class="unit-head">
            <span class="unit-icon" aria-hidden="true"
              >{#if isIconName(u.icon)}<Icon name={u.icon} size={22} />{:else}{u.number}{/if}</span
            >
            <span class="grow">
              <span class="kicker">Rolle {u.number}</span>
              <span class="unit-title">{u.title}</span>
              <span class="muted small block"><Facts list={u.facts} /></span>
            </span>
            <span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
          </summary>
          {#if u.goal}<p class="unit-goal">{u.goal}</p>{/if}
          <div class="lessons">
            {#each u.lessons as entry (entry.lesson.id)}
              {@const l = entry.lesson}
              <details class="lesson" bind:open={lessonOpen[l.id]} {@attach disclose}>
                <summary>
                  <span class="num" aria-hidden="true"
                    >{#if l.kind === 'test'}<Icon name="trophy" size={16} />{:else if l.kind === 'wiederholung'}<Icon
                        name="clipboardCheck"
                        size={16}
                      />{:else}{l.number}{/if}</span
                  >
                  <span class="grow">
                    <span class="title">{#if l.kind === 'neu'}<span class="sr-only">Lektion {l.number}: </span>{/if}{l.title}</span>
                    <span class="muted small block"
                      ><Facts list={l.kind === 'test' ? ['Prüfung', ...examFacts(lv.level)] : entry.facts} /></span
                    >
                  </span>
                  <span class="chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
                </summary>
                <div class="body">
                  {#if l.goal}<p>{l.goal}</p>{/if}
                  {#if l.scene}<p class="muted small"><RichText text={l.scene} /></p>{/if}
                  {#if l.kind === 'test' && examInfo(lv.level)}
                    {@const ex = examInfo(lv.level)!}
                    <p class="label">Aufbau wie in der HSK-Prüfung</p>
                    <ul class="grammar">
                      {#each ex.sections as sec (sec.id)}
                        <li>
                          <span class="g-title">{SECTION_NAMES[sec.id]} · {count(sec.tasks, 'Aufgabe', 'Aufgaben')}</span>
                          <span class="muted small">{sec.parts.map((p) => `Teil ${partNumbers(p)}: ${p.name}`).join(', ')}</span>
                        </li>
                      {/each}
                    </ul>
                    <p class="label">Ablauf</p>
                    <p>
                      Im Hören kommt jede Aufgabe {EXAM_HEAR_PLAYS === 2 ? 'zweimal' : `${EXAM_HEAR_PLAYS}-mal`}, danach bleiben
                      {EXAM_ANSWER_TIME / 1000} Sekunden für die Antwort. {ex.writing ? 'Für Lesen und Schreiben hast du zusammen' : 'Fürs Lesen hast du'}
                      {ex.minutes} Minuten. Ob deine Antworten richtig sind, siehst du erst am Ende. Bestanden hast du ab
                      {Math.round(EXAM_PASS * 100)} Prozent, also mit {examNeeded(ex.total)} von {ex.total} Punkten.
                    </p>
                    <p>
                      Wo die Prüfung Fotos zeigt, wählst du Wörter in Zeichen. Den Test kannst du jederzeit mit anderen Aufgaben wiederholen.
                    </p>
                  {/if}
                  {#if entry.words.length}
                    <p class="label">Neue Wörter</p>
                    <table class="words">
                      <thead class="sr-only"><tr><th>Wort</th><th>Bedeutung</th></tr></thead>
                      <tbody>
                        {#each entry.words as k (k)}
                          {@const w = data.words.get(k)!}
                          {@const level = data.wordLevel.get(k)}
                          <tr>
                            <td class="word"
                              ><span class="py"><Pinyin dict s={w.s} n={w.n} /></span><span class="zh" lang="zh-Hans"><Hanzi s={w.s} n={w.n} /></span></td
                            >
                            <td class="de">{w.m}{#if level !== l.level}{' '}<span class="badge">{levelBadge(level, l.level)}</span>{/if}</td>
                          </tr>
                        {/each}
                      </tbody>
                    </table>
                  {/if}
                  {#if entry.grammar.length}
                    <p class="label">Grammatik</p>
                    <ul class="grammar">
                      {#each entry.grammar as id (id)}
                        {@const g = data.grammar.get(id)!}
                        {@const kind = insertKind(g.title)}
                        <li>
                          <button class="g-item" onclick={() => (openRule = id)}>
                            <span class="grow">
                              <span class="g-title"
                                >{#if kind.label !== 'Grammatik'}<span class="badge accent">{kind.label}</span>&nbsp;{/if}<RichText
                                  text={kind.title}
                                /></span
                              >
                              <span class="muted small"><RichText text={g.summary} /></span>
                            </span>
                            <span class="g-chev" aria-hidden="true"><Icon name="chevron" size={18} /></span>
                          </button>
                        </li>
                      {/each}
                    </ul>
                  {/if}
                </div>
              </details>
            {/each}
          </div>
        </details>
      {/each}
    </div>
    {/each}
  {/each}

  {#if openRule}<GrammarPopup id={openRule} onclose={() => (openRule = null)} />{/if}

  {#if later.length}
    <p class="muted small later">
      HSK {later[0]}{#if later.length > 1}&nbsp;bis {later[later.length - 1]}{/if}: Lektionen folgen.
    </p>
  {/if}
</div>

<style>
  /* Einleitung in einem Satz, „Mehr“ leise dahinter wie in den Optionen */
  .note {
    margin: 4px 4px 8px;
  }
  .note summary {
    display: block;
    list-style: none;
    cursor: pointer;
    margin-bottom: 4px;
  }
  .note summary::-webkit-details-marker {
    display: none;
  }
  .more-link {
    white-space: nowrap;
    text-decoration: underline;
    text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
    text-underline-offset: 3px;
  }
  .more-caret {
    display: inline-block;
    margin-left: 3px;
    transition: transform var(--dur-snappy, 0.25s) var(--spring-snappy, ease);
  }
  .note[open] > summary .more-caret {
    transform: rotate(90deg);
  }
  /* Teil einer Stufe (ab HSK 5): Überschrift über seinen Einheiten */
  .part-head {
    margin: 16px 4px 8px;
  }
  .part-head h3 {
    margin: 0;
    font-size: 1.0625rem;
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .part-head h3 .muted {
    font-weight: 600;
  }
  .part-head p {
    margin: 2px 0 0;
  }
  .level-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 18px 4px 0;
  }
  /* „Alles aufklappen“ unauffällig neben der Stufe */
  .all {
    min-height: 40px;
    margin-right: -10px;
    padding: 0 10px;
    color: var(--muted);
    font-size: 0.875rem;
  }
  .level-facts {
    margin: 2px 4px 12px;
  }
  .units {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  /* Einheit: eigene Karte, Symbol in ihrer Farbe wie im Lernpfad (.hue-N setzt --u und --u-soft) */
  .unit {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    overflow: hidden;
    /* beim Sprung zur Einheit nicht unter der Kopfzeile verschwinden */
    scroll-margin-top: calc(var(--safe-top) + var(--header-h) + 8px);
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
    padding: 14px 14px 14px 14px;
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
  /* Lernziel der Einheit, aufgeklappt unter ihrem Kopf, eingerückt wie der Titel */
  .unit-goal {
    margin: -4px 0 0;
    padding: 0 16px 14px 70px;
    font-size: 0.9375rem;
    line-height: 1.45;
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
    transition: transform var(--dur-snappy) var(--spring-snappy);
  }
  details[open]:not([data-closing]) > summary > .chev {
    transform: rotate(90deg);
  }
  /* Lektionen der Einheit: Zeilen mit Trennlinie, Nummer im Kreis */
  .lessons {
    border-top: var(--hair) solid var(--line);
  }
  .lesson + .lesson {
    border-top: var(--hair) solid var(--line);
  }
  .lesson summary {
    min-height: 56px;
    padding: 9px 14px 9px 22px;
  }
  .num {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    color: var(--muted);
    font-size: 0.85rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .lesson[open] .num {
    background: var(--u-soft);
    color: var(--u);
  }
  .title {
    display: block;
    font-weight: 600;
  }
  /* Inhalt einer Lektion: eingerückt unter ihren Titel */
  .body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 16px 16px 64px;
  }
  .body p {
    margin: 0;
  }
  .body .label {
    margin-top: 8px;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .words {
    border-collapse: collapse;
    width: 100%;
  }
  .words td {
    padding: 5px 0;
    vertical-align: top;
  }
  /* Pinyin über den Zeichen (wie überall in der App), so schmal wie nötig; die Bedeutung bekommt den Rest und bricht um */
  .words .word {
    width: 1%;
    padding-right: 16px;
    white-space: nowrap;
  }
  .words .zh,
  .words .py {
    display: block;
  }
  .words .zh {
    font-size: 1.3rem;
    line-height: 1.25;
  }
  .words .py {
    color: var(--muted);
    font-size: 0.8rem;
  }
  /* Bedeutung auf Höhe der Zeichen (unter dem Pinyin) */
  .words .de {
    padding-top: 21px;
    overflow-wrap: anywhere;
  }
  .grammar {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .grammar li {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .g-title {
    display: block;
    font-weight: 600;
  }
  /* Grammatikpunkt zum Antippen: ganze Zeile, etwas größer als der Text, damit er sich gut treffen lässt */
  .g-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: calc(100% + 16px);
    margin: 0 -8px;
    padding: 6px 8px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .g-item:global(.pressed) {
    background: var(--press-tint);
  }
  .g-item:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .g-item .muted {
    display: block;
    margin-top: 2px;
  }
  .g-chev {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--muted);
  }
  /* Grammatikpunkte: der Abstand steckt schon im Rand der Knöpfe */
  .grammar:has(.g-item) {
    gap: 2px;
  }
  @media (hover: hover) and (pointer: fine) {
    .g-item:hover,
    summary:hover {
      background: var(--surface-2);
    }
  }
  .later {
    margin: 20px 4px 0;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
