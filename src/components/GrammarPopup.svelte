<script lang="ts">
  // Grammatikkarte zum Nachschlagen im Fenster, unter „Üben“ → Grammatik (views/GrammarList.svelte) und im Lehrplan
  // (views/Syllabus.svelte): die ganze Erklärung wie in der Lektion (GrammarText.svelte) mit demselben Beispiel
  // (cardExample in lib/grammar.ts), in der Farbe der Einheit, aus der die Regel stammt, und mit ihrer Lektion unter dem
  // Titel. Unten „Diese Regel üben“ (#/grammatik/ueben?id=…: Sätze mit der Regel aus Bausteinen bauen), sobald man die
  // Regel im Lernpfad hatte (ruleHad; im Testmodus „Alle Lektionen freischalten“ immer), sonst ein Satz, ab wann das geht.
  // Eine Kultur-Karte zum Lesen (isReadingCard) hat nichts zum Üben und deshalb unten nichts.
  import GrammarText from './GrammarText.svelte'
  import Popup from './Popup.svelte'
  import { unitHue } from '../lib/colors'
  import { insertKind, isReadingCard } from '../lib/content'
  import { course } from '../lib/course.svelte'
  import { lessonLabel } from '../lib/kultur'
  import { cardExample, ruleHad, ruleSources } from '../lib/grammar'
  import { partsDoneOf } from '../lib/progress.svelte'
  import { go } from '../lib/router.svelte'
  import { app } from '../lib/state.svelte'

  let { id, onclose }: { id: string; onclose: () => void } = $props()

  const data = course.data!
  const point = $derived(data.grammar.get(id))
  const src = $derived(ruleSources(data.path).get(id))
  const kind = $derived(insertKind(point?.title ?? ''))
  const example = $derived(src ? cardExample(id, src, (g) => data.grammar.get(g)?.examples, (s) => data.sentences.has(s)) : undefined)
  const from = $derived(src ? lessonLabel(src.lesson.number, src.lesson.title, kind.title) : undefined)
  const canPractice = $derived(!!src && (app.settings.unlockAll || ruleHad(src, partsDoneOf)))
  const reading = $derived(!!point && isReadingCard(point))
  /** Pinyin über den chinesischen Stellen wie auf der Karte in der Lektion: außer bei „Aus“ */
  const pinyin = $derived(app.settings.pinyin !== 'aus')

  function practice() {
    // erst die Adresse, dann schließen: Danach ist `id` nicht mehr gesetzt
    const to = `/grammatik/ueben?id=${encodeURIComponent(id)}`
    onclose()
    go(to)
  }
</script>

{#snippet practice_footer()}
  {#if canPractice}
    <button class="btn primary block" onclick={practice}>{kind.label === 'Kultur' ? 'Sätze dazu üben' : kind.label === 'Gegenüberstellung' ? 'Gegenüberstellung üben' : 'Diese Regel üben'}</button>
  {:else}
    <p class="muted small later">Üben kannst du sie unter „Üben“ → Grammatik, sobald sie im Lernpfad drankam.</p>
  {/if}
{/snippet}

{#if point}
  <div class="tint {unitHue(src?.lesson.unitNumber ?? 1, src?.lesson.level ?? 1)}" style:display="contents">
    <!-- Gegenüberstellung: quer breiter, damit jeder Satz der Seiten in einer Zeile steht -->
    <Popup title={kind.label} {onclose} footer={reading ? undefined : practice_footer} wide={!!point.contrast}>
      <GrammarText {id} {example} {pinyin} kicker={false} {from} />
    </Popup>
  </div>
{/if}

<style>
  .later {
    margin: 0;
    line-height: 1.4;
  }
</style>
