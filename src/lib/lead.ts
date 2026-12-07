/**
 * Erster Satz eines Absatzes und der Rest, für Einführungen, die nur kurz zu sehen sind und „Mehr dazu“ den Rest
 * zeigen (components/StagePath.svelte). Ein Satz endet mit . ! oder ?, dem ein Leerzeichen und ein Großbuchstabe folgen;
 * Abkürzungen aus einem Buchstaben („z. B.“) und Zahlen („3. Ton“) beenden keinen Satz.
 */
export function splitLead(text: string): { lead: string; rest: string } {
  const re = /[.!?](?=\s+[A-ZÄÖÜ])/g
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const before = text.slice(0, m.index)
    if (m[0] === '.' && /(?:^|[\s(])(?:\p{L}|\d+)$/u.test(before)) continue
    return { lead: text.slice(0, m.index + 1), rest: text.slice(m.index + 1).trim() }
  }
  return { lead: text, rest: '' }
}
