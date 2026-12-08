// Höchstens so oft hören (Meisterprüfung, lib/path/mastery.ts): Solange eine Grenze gesetzt ist, spielt die Aufnahme der
// Aufgabe (`target`: Wortschlüssel oder "s:<Satz-ID>", wie audio.playing) nur `max`-mal, das automatische Abspielen
// eingerechnet; danach bleibt ihr Lautsprecher grau. Andere Aufnahmen (Klang beim Antippen eines Bausteins) zählen
// nicht. Die Lektion setzt die Grenze für jede Aufgabe neu und hebt sie für die Rückmeldung auf (setListenLimit).

export const listenLimit = $state({
  /** Aufnahme der Aufgabe, die gezählt wird (null: keine Grenze) */
  target: null as string | null,
  max: 0,
  played: 0,
})

/** Grenze für die Aufnahme `target` setzen (null: aufheben); der Zähler beginnt neu */
export function setListenLimit(target: string | null, max = 0) {
  listenLimit.target = max > 0 ? target : null
  listenLimit.max = max
  listenLimit.played = 0
}

/** Darf die Aufnahme `id` jetzt spielen? */
export function mayListen(id: string): boolean {
  return listenLimit.target !== id || listenLimit.played < listenLimit.max
}

/** Abspielen von `id` zählen; false, wenn die Grenze erreicht ist (dann spielt sie nicht) */
export function countListen(id: string): boolean {
  if (listenLimit.target !== id) return true
  if (listenLimit.played >= listenLimit.max) return false
  listenLimit.played++
  return true
}
