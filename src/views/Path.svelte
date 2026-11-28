<script lang="ts">
  // Lernpfad: eine einfache Folge von Lektionen je HSK-Stufe, XP pro Lektion, Tagesserie. Bewusst keine weitere
  // Spielmechanik. Das Datenmodell für Lektionen, Sätze und Grammatik wird noch gemeinsam festgelegt – bis dahin
  // zeigt die Seite nur die Stufen mit ihrem Wortschatz.
  import { onMount } from 'svelte'
  import Header from '../components/Header.svelte'
  import Icon from '../components/Icon.svelte'
  import { db } from '../lib/db'
  import { app } from '../lib/state.svelte'
  import { streak } from '../lib/streak.svelte'

  let xpByLevel = $state<Record<number, number>>({})

  onMount(async () => {
    const out: Record<number, number> = {}
    for (const l of await (await db()).getAll('lessons')) out[l.level] = (out[l.level] ?? 0) + l.xp
    xpByLevel = out
  })
</script>

<Header title="Lernpfad" />

<div class="page no-dock stack">
  <div class="card row">
    <Icon name="flame" />
    <div class="spacer">
      <div><strong>{streak.days}</strong> {streak.days === 1 ? 'Tag' : 'Tage'} in Folge</div>
      <div class="muted small">{streak.today ? 'Heute schon gelernt' : 'Heute noch nicht gelernt'}</div>
    </div>
  </div>

  <div class="notice">Die Lektionen sind noch in Planung. Hier entsteht der Lernpfad von HSK 1 bis HSK 6.</div>

  <div class="list">
    {#each app.wordLists as l (l.id)}
      <div class="list-item">
        <span class="grow">
          <span>{l.name}</span>
          <span class="muted small block">{l.count} Wörter · {xpByLevel[l.level] ?? 0} XP</span>
        </span>
      </div>
    {/each}
  </div>
</div>

<style>
  .grow {
    flex: 1;
  }
</style>
