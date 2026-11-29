# Momozì 2

Endlich eine Chinesisch-Lernapp für Deutschsprachige, die nicht mit Abofallen und schlechter Qualität um sich wirft.

Chinesisch lernen für deutsche Muttersprachler: Lernpfad mit Lektionen, Sätzen, Grammatik und Hören. Erklärungen und Übersetzungen direkt Deutsch ↔ Chinesisch. Der Funktionsumfang von [Momozì](https://github.com/biolehrer/momozi) (Schriftzeichen schreiben und abfragen) zieht später als eigener Bereich „Zeichen“ ein.

Bewusst schlicht: ein Lernpfad aus Lektionen in kurzen Teilen, XP je Teil und HSK-Stufe, Tagesserie. Keine weitere Spielmechanik, kein Konto, kein Sync – der Lernstand bleibt im Browser (IndexedDB).

## Technik

Wie Momozì: Svelte 5, TypeScript, Vite, installierbare Offline-PWA (Workbox), Deployment per GitHub Actions auf GitHub Pages bei jedem Push auf `main`.

```sh
npm install
npm run dev            # Entwicklungsserver
npm run check          # Typprüfung
npm test               # Tests (Vitest)
npm run check:content  # Inhaltsprüfung
npm run check:privacy  # Datenschutzprüfung
npm run verify         # alle Prüfungen und Build – wie im CI
npm run build          # fertige App in dist/
npm run import-words   # Wortdaten aus Momozì übernehmen (siehe unten)
```

## Prüfungen

Jeder Pull Request durchläuft `npm run verify` im CI (`.github/workflows/pruefungen.yml`); veröffentlicht wird nur, was die Prüfungen besteht. Die Inhaltsprüfung (`scripts/check-content.ts`, Regeln in `scripts/content/rules.ts`, `scripts/content/course-rules.ts` und `scripts/content/tone-rules.ts`) kontrolliert die Wortdaten (Pinyin passt zu den Zeichen, Bedeutungen vollständig, keine Doppelten, Prüfvermerke gesetzt) und die Lerninhalte (gesprochenes Pinyin, nur bekannte Wörter, alles genau einmal eingeführt, Prüfvermerke). Jede Datei unter `public/data/` und `content/` braucht eine Prüfung. Weil das Repo öffentlich ist, sucht die Datenschutzprüfung (`scripts/check-privacy.ts`, Regeln in `scripts/privacy/rules.ts`) in allen Dateien nach Mustern, die nicht hineingehören: E-Mail-Adressen, Links zu privaten Seiten, Pfade auf persönlichen Rechnern, Zugangsschlüssel. Für Claude Code laufen dieselben Prüfungen als Hooks (`.claude/settings.json`), Arbeitsregeln stehen in `CLAUDE.md`.

## Wortdaten

`scripts/import-momozi.mjs` übernimmt die Wortdaten aus Momozì, ohne dort etwas zu ändern. Momozì bleibt die Quelle für die Bedeutungen; Korrekturen dort fließen mit einem neuen Lauf nach (`--ref <Commit>` für einen bestimmten Stand, `--from ../momozi` für einen lokalen Klon).

| Datei | Inhalt | Geprüft |
| --- | --- | --- |
| `public/data/words/hsk1..6.json` | HSK-3.0-Wortschatz mit deutschen Bedeutungen, von Hand überarbeitet und nach Gebrauch geordnet | ja |
| `public/data/dict.json` | HanDeDict, unverändert übernommen | **nein** – in der App immer als „ungeprüft“ gekennzeichnet |
| `public/data/sources.json` | Momozì-Commit und Datum der Übernahme | – |

Die Wörter haben dieselbe Form wie in Momozì (`s`, `n`, `m`, `x`, `h`, `a`, siehe `src/lib/types.ts`).

## Lerninhalte

Der Lernpfad folgt den HSK-Stufen: Einheiten mit Lektionen, jede mit neuen Wörtern, Grammatik und Sätzen, dazu Übung und Wiederholung. Die Inhalte liegen als JSON unter `content/` (`hsk<N>/lessons.json`, `sentences.json`, `grammar.json`, dazu `extra-words.json`), Wörter nur aus den geprüften HSK-Listen oder geprüften Zusatzwörtern. Sätze verwenden nur Wörter, die bis dahin eingeführt sind, und tragen ihr gesprochenes Pinyin mit allen Tonänderungen. Die Übungen (Wörter, Paare, Grammatik, Satz bauen, Übersetzen, Hören, Lücken) erzeugt die App aus diesen Daten. Die Töne werden im Tab „Zeichen“ unter „Töne“ erklärt und mit einer Hörübung geübt (`content/toene.json`); die Lektionen erklären nur die konkreten Regeln an ihren Wörtern. Datenmodell, Prüfregeln, Ablauf einer Lektion und der Plan für das Zeichenschreiben: `docs/lerninhalte.md`.

## Audio

Audio liegt nicht in diesem Repository. Die Aussprache kommt aus einer eigenen Audiodatenbank mit einer einheitlichen KI-Stimme, damit Wörter und Sätze gleich klingen: Wörter und ganze Sätze, jeweils als eigene Datei. Die App erwartet unter `VITE_AUDIO_BASE` (Standard `https://biolehrer.github.io/momozi-audio/`) eine `index.json` (Format in `docs/lerninhalte.md`, Typ `AudioIndex` in `src/lib/audio.svelte.ts`) und die Dateien daneben.

Bis die Datenbank online ist, nutzt der Prototyp vorläufig die Wort-Aufnahmen der Momozì-Seite (`VITE_PROVISIONAL_AUDIO_BASE`, leer schaltet das ab) und setzt Sätze daraus zusammen; die App kennzeichnet das. Offline: Der Service Worker speichert abgespielte Dateien, `src/lib/offline.svelte.ts` lädt die Aussprache der nächsten Lektionen im Hintergrund vor (Logik aus Momozì).

## Sprechen (Versuch)

Unter Optionen → Versuche: Vorlage hören, nachsprechen, beide Aufnahmen nacheinander anhören. Bei ein- und zweisilbigen Wörtern misst die App die Tonhöhe direkt auf dem Gerät (YIN mit Pfadsuche, `src/lib/speech/pitch.ts`) und prüft die Form der Tonkurve mit festen Regeln (`src/lib/speech/tone-check.ts`) – ohne KI, ohne Netz, die Aufnahmen bleiben im Arbeitsspeicher. Wie treffsicher das ist, misst `scripts/speech/eval-tones.ts` an Aufnahmen mit bekanntem Ton (braucht ffmpeg).

Bei Einsilbern vergleicht die App zusätzlich grob den Laut (`src/lib/speech/sound.ts`): Klangmerkmale (MFCC) der Aufnahme werden per DTW mit Vorlagen aller Einsilber verglichen, mit Stimmlagen-Ausgleich (VTLN) für tiefere und höhere Stimmen. Abgelehnt wird nur, wenn eine Silbe mit deutlich anderem Anlaut oder Auslaut (`src/lib/speech/syllable.ts`) klar näher liegt als die verlangte; feine Unterschiede (z. B. b/p, an/ang) prüft sie nicht. Die Vorlagen in `public/data/speech/silben.json` erzeugt `scripts/speech/build-sound-templates.ts` aus den Einsilbern der Audiodatenbank, `scripts/speech/eval-sounds.ts` misst Fehlablehnungen und durchgelassene falsche Silben an Aufnahmen einer echten Sprecherin (beide brauchen ffmpeg).

## Lizenz

Code: MIT (`LICENSE`). Daten: siehe `LICENSES.md` – die Wortdaten stehen wegen HanDeDict unter CC BY-SA.
