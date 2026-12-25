# Quellen und Lizenzen

Momozì 2 ist frei zum Lernen, Lehren und Weiterentwickeln, aber nicht zum Verkaufen. Es besteht aus eigenem Code, eigenen Lerninhalten und Daten bzw. Bibliotheken anderer Projekte.

## Lizenzen von Momozì 2

- **Code:** [PolyForm Noncommercial License 1.0.0](LICENSE). Nutzen, weitergeben und verändern ist für jeden nicht-kommerziellen Zweck erlaubt, ausdrücklich auch für Schulen, Hochschulen und andere Bildungseinrichtungen. Verkaufen oder in kommerzielle Produkte einbauen ist nicht erlaubt.
- **Eigene Lerninhalte** (`content/`) **und Momo** (Figur und App-Symbol): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Teilen und bearbeiten ist erlaubt: mit Namensnennung („Momozì 2“ mit Link zu diesem Repository), nicht kommerziell und unter derselben Lizenz.
- **Daten anderer Projekte** behalten ihre eigenen Lizenzen (Tabelle unten). Die Wortlisten und alles, was deren Bedeutungen übernimmt, stehen wegen HanDeDict unter CC BY-SA und dürfen nach deren Bedingungen auch kommerziell genutzt werden.

Stände dieses Repositorys bis einschließlich Commit `9b0ac34` standen unter der MIT-Lizenz; für sie gilt diese weiter. Wer Momozì 2 kommerziell nutzen möchte, kann über die Issues anfragen.

## Daten

| Was | Wo | Quelle | Lizenz |
| --- | --- | --- | --- |
| Chinesisch-deutsches Wörterbuch | `public/data/dict.json` | [HanDeDict](https://github.com/gugray/HanDeDict) (Gábor L. Ugray, ursprünglich mit Unterstützung der Chinesisch-Deutschen Gesellschaft e. V. Hamburg), gekürzt in Momozì | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.de) |
| HSK-Wortlisten mit deutschen Bedeutungen | `public/data/words/*.json` | aus [Momozì](https://github.com/biolehrer/momozi) übernommen: Wortliste [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (MIT), Lesungen ursprünglich aus [CC-CEDICT](https://cc-cedict.org/) (CC BY-SA 4.0), abgeglichen mit der offiziellen HSK-Wortliste 2025/2026; Bedeutungen aus HanDeDict, von Hand überarbeitet | CC BY-SA (wegen HanDeDict) |
| App-Symbol | `public/icons/` | Momo, eigene Zeichnung (`src/lib/momo/figure.ts`); das kleine Siegel 墨 aus den Strichdaten von [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) (Arphic) | Momo [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de), Siegelzeichen [Arphic Public License](https://github.com/chanind/hanzi-writer-data/blob/master/ARPHICPL.TXT) |
| Strichfolgen unter „Zeichen üben“ | beim Bauen aus dem Paket hanzi-writer-data nach `strokes/` kopiert (`vite.config.ts`), Lizenztext dort als `ARPHICPL.TXT` | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) über [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data), gewonnen aus Schriften von Arphic Technology | [Arphic Public License](https://github.com/chanind/hanzi-writer-data/blob/master/ARPHICPL.TXT) |
| Zerlegung der Zeichen in Bausteine (nur für die Inhaltsprüfung, nicht in der App) | `scripts/content/data/zerlegung.json` | Auszug aus [Make Me a Hanzi](https://github.com/skishore/makemeahanzi), Einzelheiten in `zerlegung.LICENSE.md` daneben | [LGPL 3.0 oder später](https://www.gnu.org/licenses/lgpl-3.0.html) |
| Lerninhalte (Lektionen, Sätze, Grammatik, Zusatzwörter, Töne) | `content/` | für Momozì 2 geschrieben und geprüft; Wörter aus den HSK-Listen oben | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de); übernommene Wortbedeutungen CC BY-SA wie die Wortlisten |
| Aussprache | eigene Audiodatenbank, nicht in diesem Repository | Angaben zu Modell, Stimme und Lizenz in deren `index.json`, in der App unter „Quellen & Lizenzen“ | siehe dort |
| Lautvorlagen für die Sprechübung | `public/data/speech/silben.json` | Klangmerkmale (keine Tonaufnahmen), berechnet aus den Einsilbern der eigenen Audiodatenbank (Stimme zf_001 von [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh)) | Apache 2.0 (Kokoro) |
| Vorläufige Aussprache (Prototyp) | Wort-Aufnahmen der [Momozì-Seite](https://biolehrer.github.io/momozi/), zur Laufzeit geladen, nicht in diesem Repository | Quellen je Datei in Momozìs `audio/CREDITS.txt`, in der App unter „Quellen & Lizenzen“ | siehe dort |

## Bibliotheken

| Paket | Zweck | Lizenz |
| --- | --- | --- |
| [idb](https://github.com/jakearchibald/idb) | IndexedDB-Hilfsfunktionen | ISC |
| [Hanzi Writer](https://github.com/chanind/hanzi-writer) | Strichfolge zeigen und Zeichen schreiben unter „Zeichen üben“ | MIT |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | Wiederholungsplan (FSRS) unter „Zeichen üben“ | MIT |
| [uqr](https://github.com/unjs/uqr) | QR-Codes zum Koppeln der Geräte | MIT |
| [jsQR](https://github.com/cozmo/jsQR) | QR-Codes scannen, wo der Browser es nicht selbst kann | Apache 2.0 |
| [Workbox](https://github.com/GoogleChrome/workbox) | Service Worker für den Offline-Modus | MIT |
| [vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa) | erzeugt den Service Worker (nur beim Bauen) | MIT |
| [Svelte](https://svelte.dev) | Oberfläche | MIT |
| [Vite](https://vite.dev) | Bauwerkzeug | MIT |

Momozì 2 ist ein privates, nicht-kommerzielles Projekt ohne Verbindung zu den Herausgebern der HSK-Prüfung (Chinese Testing International) oder zu anderen Lern-Apps.
