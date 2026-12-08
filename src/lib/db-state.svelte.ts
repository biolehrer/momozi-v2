// Worauf die Datenbank (lib/db.ts) gerade wartet, für die Oberfläche (App.svelte): `blocked`, solange ein anderes
// Fenster mit älterer App die Datenbank offen hält und diese Version deshalb nicht starten kann; `outdated`, wenn ein
// anderes Fenster eine neuere App geöffnet hat und dieses Fenster seine Verbindung dafür geschlossen hat (es muss neu
// laden, sonst lässt sich nichts mehr speichern).
export const dbState = $state({ wait: null as 'blocked' | 'outdated' | null })
