# Hinweise für Claude

Momozì 2 ist eine Chinesisch-Lernapp für deutsche Muttersprachler (Überblick und Technik: README.md).

## Sprache und Inhalte

- Mit dem Nutzer auf Deutsch kommunizieren.
- Erklärungen und Übersetzungen entstehen direkt Deutsch ↔ Chinesisch, nicht über Englisch als Zwischensprache.
- Korrektheit geht vor Tempo. Zeichen, Pinyin, Töne, Grammatik und deutsche Übersetzungen werden geprüft, bevor sie in die App kommen; Inhalte ohne Prüfvermerk erscheinen nicht.
- Die Lernsätze handeln von festen Figuren, und jede Lektion spielt in einer Alltagsszene. Profile und Szenenplan: `docs/figuren-und-szenen.md`; neue Sätze müssen dazu passen.
- Das Wörterbuch `public/data/dict.json` (HanDeDict) ist ungeprüft und bleibt in der App so gekennzeichnet. Was daraus in geprüfte Inhalte übernommen wird, muss vorher gegengeprüft sein.
- Die HSK-Wortlisten kommen per `npm run import-words` aus Momozì und werden hier nicht von Hand geändert. Das Repo biolehrer/momozi wird nur gelesen. Wo Wörter einer Wortgruppe gleich übersetzt sind, schärft `content/hskN/word-meanings.json` die Bedeutung (docs/lerninhalte.md).

## Prüfungen

- `npm run verify` führt alles aus: Typprüfung, Tests, Inhaltsprüfung, Datenschutzprüfung, Build. Einzeln: `npm run check`, `npm test` (eine Datei: `npx vitest run <datei>`), `npm run check:content`, `npm run check:privacy`.
- Dieselben Prüfungen laufen als Hook, bevor Claude eine Antwort abschließt (`.claude/hooks/`), und im CI bei jedem Pull Request. Der Hook blockiert nur, wenn sich seit der letzten grünen Prüfung etwas geändert hat.
- Prüfungen werden nicht abgeschwächt, übersprungen oder gelöscht, um grün zu werden. Ausnahmen in `scripts/content/reading-exceptions.json` nur mit Quelle.
- Der Lernstand der Nutzer bleibt bei Updates erhalten: Änderungen am Aufbau der Datenbank nur mit neuer `DB_VERSION` und Migration im `upgrade`-Zweig von `src/lib/db.ts`; IDs von Lektionen, Knoten, Wörtern und Sätzen werden nicht umbenannt.
- Neue Lernlogik bekommt Tests (`*.test.ts` neben der Datei). Rechenlogik ohne Svelte-Zustand schreiben, damit sie sich testen lässt (Beispiel: `computeStreak`).
- Eine neue Inhaltsart (Lektionen, Grammatik, Sätze) bekommt im selben Pull Request ihre Prüfung in `scripts/check-content.ts`. Die Regeln dafür liegen in `scripts/content/rules.ts` bereit: Pinyin passt zu den Zeichen, Wortzerlegung, nur bereits gelernte Wörter, Audio vorhanden, Prüfvermerk. Dateien ohne Prüfung lässt die Inhaltsprüfung nicht durch.
- Das Datenmodell für Lerninhalte (Lektionen, Sätze, Grammatik, Zusatzwörter, Audio-Index) steht in `docs/lerninhalte.md`, die Typen in `src/lib/content.ts`, die Prüfregeln in `scripts/content/course-rules.ts`.

## Oberfläche und Bewegung

Neue Oberflächen nutzen die vorhandenen Bausteine, damit sich alles gleich bewegt. Eigene Animationen nur, wo keiner passt, und dann mit den Federn aus `src/lib/motion.ts`.

- Fenster, Nachfragen und Auswahllisten immer über `components/Popup.svelte`: Es morpht aus dem Knopf, der es öffnet (Form, Ecken, Farbe; `lib/morph.ts`, nur transform und opacity), läuft beim Schließen in ihn zurück und lässt sich mit dem Finger in jede Richtung wegziehen; am Handy sitzt jedes Fenster unten, nur Nachfragen aus einer Listenzeile stehen mittig über dem Inhalt. Nachfragen, bevor Lernstand oder Einstellungen verloren gehen, sind ein solches Fenster (deutlich bei Unwiderruflichem, ruhig bei Harmlosem), keine zweite Zeile und kein zweiter Tipp. Ausnahme: „… verlassen?“ am X einer Übung hängt wie das Zahnrad-Fenster (`components/QuickMenu.svelte`) direkt unter dem X (`components/ExitMenu.svelte`).
- Kommen und Gehen in Svelte mit `enter`/`leave` (Federn `CALM`, `SNAPPY`, `BOUNCY`), in CSS mit `--spring-*`, in Web Animations mit `cssEase`. Bei „Bewegung reduzieren“ greift `still()`.
- Tipp-Feedback gilt für alle Knöpfe von selbst (`lib/press.ts`). Markierung in Reitern, Umschaltern und der Menüleiste: `glide.ts` (ein Tropfen aus `liquid.ts`, lässt sich tippen, ziehen und wischen; Regler-Knöpfe nutzen denselben Tropfen). Seitenwechsel: `page-motion.ts` mit dem Router. Federn am Seitenrand: `edge-bounce.ts` (feste Leisten mit `data-edge-hold`). Feste Flächen über Übungen: `hold-page.ts`.

## Erfahrungswissen aus Momozì

Die Übergabe aus dem Vorgängerprojekt liegt in den privaten Projektdateien: `/mnt/project-files/wissen/uebergabe-momozi.md` (nur in den Threads des Claude-Projekts erreichbar, nicht im Repo, weil sie Persönliches enthält). Sie ist zum Nachschlagen da: Tricks, Stolperfallen, verworfene Ansätze und Gründe früherer Entscheidungen. Sie ist kein Regelwerk. Wo sie diesen Hinweisen oder neueren Entscheidungen widerspricht, gelten diese, und nichts wird umgebaut, nur weil es in Momozì so war. Lies den Kopf der Datei und den passenden Abschnitt, wenn du

- an Wortdaten, Pinyin, Bedeutungen oder Inhaltsprüfungen arbeitest: Abschnitt 3,
- an Audio arbeitest (KI-Stimme, Spracherkennung, Abspielen, iOS): Abschnitt 4,
- Code mit Svelte-Zustand, IndexedDB, PWA, Safari/iOS, Hanzi Writer, CSS oder Suche schreibst: Abschnitt 5,
- eine Funktion entwirfst oder aus Momozì übernimmst: Abschnitte 2 und 6 (was dort warum entschieden oder verworfen wurde),
- etwas mit dem Nutzer klärst: Abschnitt 1 (wie er arbeitet; nicht alle Vorlieben gelten hier),
- ein Thema aus den offenen Punkten berührst: Abschnitt 7.

Abschnitt 8 zeigt, wo was im Repo biolehrer/momozi liegt.

## Pull Requests

- Das Repo ist öffentlich (die App läuft über GitHub Pages). Persönliche Angaben zum Nutzer oder zu anderen Personen, Angaben zu seinen Geräten und Links zu privaten Seiten kommen nicht hinein, auch nicht in Commits, Pull Requests oder Kommentare. Dafür gibt es die privaten Projektdateien. Die Datenschutzprüfung findet nur typische Muster (E-Mail-Adressen, private Links, Rechnerpfade, Schlüssel), nicht alles Persönliche.
- Jede Änderung läuft über einen Pull Request.
- Rein technische Pull Requests (Code, Werkzeuge, Prüfungen ergänzen, Abhängigkeiten) darf Claude selbst mergen, sobald alle Prüfungen im CI grün sind. Ein Merge auf `main` veröffentlicht die App.
- Der Nutzer gibt frei: Lerninhalte und sprachliche Fragen, Richtungs- und Gestaltungsentscheidungen, Pull Requests, die Prüfungen lockern oder Ausnahmen eintragen, alles in Bereichen ohne automatische Prüfung sowie Freigaben, die Netzwerk, Geräte oder Konten betreffen.
