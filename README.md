# Momozì 2

Endlich eine Chinesisch-Lernapp für Deutschsprachige, die nicht mit Abofallen und schlechter Qualität um sich wirft.

Chinesisch lernen für deutsche Muttersprachler: Lernpfad mit Lektionen, Sätzen, Grammatik und Hören. Erklärungen und Übersetzungen direkt Deutsch ↔ Chinesisch. Unter „Zeichen üben“ im Tab „Üben“ steckt der Funktionsumfang von [Momozì](https://github.com/biolehrer/momozi): Schriftzeichen mit Strichfolge schreiben, Pinyin, Töne und Bedeutung abfragen (FSRS), Wörter suchen, eigene Decks anlegen und als Link mit Freunden teilen.

Bewusst schlicht: ein Lernpfad aus Lektionen in kurzen Teilen, XP je Teil und HSK-Stufe, Tagesserie. Keine weitere Spielmechanik, kein Konto – der Lernstand bleibt im Browser (IndexedDB). Unter Optionen lässt er sich als Datei teilen und auf einem anderen Gerät einlesen; beide Stände werden Eintrag für Eintrag zusammengeführt (`src/lib/sync/`: Format und Prüfung in `lernstand.ts`, Regeln in `merge.ts`).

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

Die Schriftgröße lässt sich in den Optionen in fünf Stufen einstellen (`src/lib/text-size.ts`, Regler mit Vorschau in `src/components/TextSizeSetting.svelte`). Die App setzt dafür die Schrift des Wurzelelements; alles in rem und em wächst mit, Flächen und Abstände in px bleiben. Neue Stile geben Schriftgrößen deshalb in rem an, px nur für Symbole und Zeichen in festen Flächen. Wo es bei großer Schrift eng wird (Kopfzeilen, Knöpfe nebeneinander), hilft `min(…rem, …px)` oder das Merkmal `data-large-text` am Wurzelelement (Stufen über dem Standard).

## Prüfungen

Jeder Pull Request durchläuft `npm run verify` im CI (`.github/workflows/pruefungen.yml`); veröffentlicht wird nur, was die Prüfungen besteht. Die Inhaltsprüfung (`scripts/check-content.ts`, Regeln in `scripts/content/rules.ts`, `scripts/content/course-rules.ts`, `scripts/content/tone-rules.ts` und `scripts/content/pinyin-rules.ts`) kontrolliert die Wortdaten (Pinyin passt zu den Zeichen, Bedeutungen vollständig, keine Doppelten, Prüfvermerke gesetzt) und die Lerninhalte (gesprochenes Pinyin, nur bekannte Wörter, alles genau einmal eingeführt, Prüfvermerke). Jede Datei unter `public/data/` und `content/` braucht eine Prüfung. Weil das Repo öffentlich ist, sucht die Datenschutzprüfung (`scripts/check-privacy.ts`, Regeln in `scripts/privacy/rules.ts`) in allen Dateien nach Mustern, die nicht hineingehören: E-Mail-Adressen, Links zu privaten Seiten, Pfade auf persönlichen Rechnern, Zugangsschlüssel. Für Claude Code laufen dieselben Prüfungen als Hooks (`.claude/settings.json`), Arbeitsregeln stehen in `CLAUDE.md`.

## Wortdaten

`scripts/import-momozi.mjs` übernimmt die Wortdaten aus Momozì, ohne dort etwas zu ändern. Momozì bleibt die Quelle für die Bedeutungen; Korrekturen dort fließen mit einem neuen Lauf nach (`--ref <Commit>` für einen bestimmten Stand, `--from ../momozi` für einen lokalen Klon).

| Datei | Inhalt | Geprüft |
| --- | --- | --- |
| `public/data/words/hsk1..6.json` | HSK-3.0-Wortschatz mit deutschen Bedeutungen, von Hand überarbeitet und nach Gebrauch geordnet | ja |
| `public/data/dict.json` | HanDeDict, unverändert übernommen | **nein** – in der App immer als „ungeprüft“ gekennzeichnet |
| `public/data/sources.json` | Momozì-Commit und Datum der Übernahme | – |

Die Wörter haben dieselbe Form wie in Momozì (`s`, `n`, `m`, `x`, `h`, `a`, siehe `src/lib/types.ts`).

Jedes Wort steht mit seiner Lesung nur einmal da, in der niedrigsten Stufe und mit allen Bedeutungen. Die offizielle Prüfungsliste führt dagegen einige Wörter in einer höheren Stufe mit einer neuen Bedeutung noch einmal auf oder zählt ein Wort mit zwei Bedeutungen doppelt. Deshalb sind HSK 2 und HSK 3 hier etwas kürzer als die offiziellen 200 und 500 neuen Wörter, ohne dass ein Wort fehlt (Abgleich vom 1.12.2026):

- HSK 2 (198): 点 diǎn steht schon in HSK 1 (dort auch „bestellen“, „Punkt“); 花 huā zählt die Liste zweimal, als „Blume“ und als „ausgeben“.
- HSK 3 (497): 会 huì (HSK 1, „Versammlung“), 站 zhàn (HSK 2, „stehen“) und 过去 guòqù (HSK 2, „Vergangenheit“) stehen schon in früheren Stufen.

Beim Bau der Lektionen einer Stufe kommt die neue Bedeutung eines solchen Worts dort als neue Bedeutung dran, nicht als neues Wort. HSK 4–6 (997, 1.591, 1.792 Wörter) sind noch nicht so abgeglichen.

## Lerninhalte

Der Lernpfad folgt den HSK-Stufen: Einheiten mit Lektionen, jede mit neuen Wörtern, Grammatik und Sätzen, dazu Übung und Wiederholung. Jede Einheit ist eine quer liegende Handrolle mit einer Tuschlandschaft, am Ende wartet ihr Siegel (`src/views/Path.svelte`, Rechnung in `src/lib/roll.ts`). Die Inhalte liegen als JSON unter `content/` (`hsk<N>/lessons.json`, `sentences.json`, `grammar.json`, dazu `extra-words.json`), Wörter nur aus den geprüften HSK-Listen oder geprüften Zusatzwörtern. Sätze verwenden nur Wörter, die bis dahin eingeführt sind, und tragen ihr gesprochenes Pinyin mit allen Tonänderungen. Die Übungen (Wörter, Paare, Grammatik, Satz bauen, Übersetzen, Hören, Lücken) erzeugt die App aus diesen Daten. Die Lernkartei (`src/lib/memory.ts`) merkt sich, welche Wörter und Sätze schwerfallen und in welcher Übungsform (Hören, Lesen, ins Chinesische, Bauen, Nachsprechen); Wiederholungen fragen sie dann genau so ab. Ab dem Ende von Einheit 1 kommt bei Wörtern, die schon sitzen, ab und zu „Zeichen tippen“ (ab Einheit 3 auch mal ein kurzer Satz statt Bausteinen): Pinyin ohne Töne auf einer Tastatur der App tippen und die Zeichen aus einer Leiste wählen, wie auf einer chinesischen Handytastatur, nur fair: Die Leiste zeigt nur Zeichen aus den HSK-Listen, Gelerntes zuerst und gemischt, und beim Hören nichts, was genau gleich klingt (`src/lib/lesson/ime.ts`, `src/lib/lesson/typing.ts`, Anzeige `src/components/lesson/TypeWord.svelte`). Die Töne lernt man im Tab „Üben“ unter „Töne“ in einem kurzen Pfad aus Etappen mit großen Tonkurven und je einer Runde zum Üben, daneben steht eine Übersicht zum Nachschlagen (`content/toene.json`, `src/lib/tone-stages.ts`); die Lektionen erklären nur die konkreten Regeln an ihren Wörtern. Daneben steht „Pinyin“: ein kurzer Pfad durch Anlaute, Auslaute und Schreibregeln mit Hörübungen (`content/pinyin.json`) und die große Silbentabelle zum Anhören (`src/lib/pinyin-table.ts`). Unter „Grammatik“ lassen sich die Regeln, die man im Lernpfad schon hatte, nachlesen und gezielt üben, indem man ihre Sätze aus Bausteinen baut (`src/lib/grammar.ts`); im Lehrplan öffnet ein Tipp auf einen Grammatikpunkt dieselbe Karte. Ein Bereich mit echtem Material statt KI-Stimmen (kurze Clips mit echten Sprechern: erst grob verstehen, dann in Abschnitten genau hinhören, am Ende mitlesen) ruht vorerst, weil es frei nutzbares natürliches Material kaum unterhalb von HSK 5 gibt. Das Gerüst mit einem Beispiel-Ablauf ohne Inhalte bleibt im Code (`src/lib/clips.ts`, `src/views/clips/`, nur über `#/clips` erreichbar, ohne Kachel); vorgesehen ist später, Videos zu verlinken statt einzubetten. Momo, das Maskottchen der App (ein kleiner Roter Panda), erklärt Neues, wenn es zum ersten Mal drankommt, jeden Hinweis einmal (Texte in `content/momo.json`, Logik in `src/lib/momo/`; ein Tipp schließt den Hinweis, einen Schalter zum Ausschalten gibt es nicht). Datenmodell, Prüfregeln, Ablauf einer Lektion und das Zeichenschreiben: `docs/lerninhalte.md`.

## Audio

Audio liegt nicht in diesem Repository. Die Aussprache kommt aus einer eigenen Audiodatenbank mit einer einheitlichen KI-Stimme, damit Wörter und Sätze gleich klingen: Wörter und ganze Sätze, jeweils als eigene Datei. Die App erwartet unter `VITE_AUDIO_BASE` (Standard `https://biolehrer.github.io/momozi-audio/`) eine `index.json` (Format in `docs/lerninhalte.md`, Typ `AudioIndex` in `src/lib/audio.svelte.ts`) und die Dateien daneben. Wörter, Lernsätze und die Silben der Silbentabelle gibt es nach und nach auch in einer Männerstimme mit eigenem Index (`variants` in `index.json`); die Stimme wählt man unter Optionen → Aussprache oder im Zahnrad der Lektionen und der Runden unter „Zeichen üben“ (`src/lib/audio-voice.ts`). Was es noch nicht in der Männerstimme gibt, spricht die Frauenstimme; Gespräche und Podcasts behalten die Stimmen ihrer Rollen.

Bis die Datenbank online ist, nutzt der Prototyp vorläufig die Wort-Aufnahmen der Momozì-Seite (`VITE_PROVISIONAL_AUDIO_BASE`, leer schaltet das ab) und setzt Sätze daraus zusammen; die App kennzeichnet das. Offline: Der Service Worker speichert abgespielte Dateien, `src/lib/offline.svelte.ts` lädt die Aussprache der nächsten Lektionen im Hintergrund vor (Logik aus Momozì). Unter Optionen → Speicher verwalten (Seite `src/views/Storage.svelte`, `#/speicher`) zeigt die App, wie viel sie je Zwischenspeicher belegt und wofür, lädt auf Wunsch alles einer HSK-Stufe für unterwegs (Ton der Wörter, Sätze und Gespräche, Strichfolgen der Zeichen) oder den Ton der Silbentabelle und leert die Zwischenspeicher; Lernstand und App bleiben dabei. Die Größe vor dem Laden schätzt sie aus den Dauern in `index.json` (`src/lib/storage.ts`).

## Sprechen

In Lektionen, beim Wiederholen und in Trainings kommen ab und zu Sprechübungen für einzelne Wörter (`src/lib/lesson/speak.ts`, Anzeige `src/components/lesson/SpeakWord.svelte`): ohne Wertung (was nicht klappt, merkt sich die Lernkartei nur still, damit die Wiederholung es wieder nachsprechen lässt), mit „Gerade nicht“ (blendet sie 20 Minuten aus), ohne Schalter zum dauerhaften Ausschalten; nach dem zweiten Fehlversuch geht es mit „Trotzdem weiter“ weiter. Einen eigenen Bereich zum Sprechen gibt es bewusst nicht, weil die Prüfung ohne KI nur ungefähr klappt. Bei den Test-Schaltern in den Optionen („Sprechprüfung testen“) gibt es eine Versuchsseite: Vorlage hören, nachsprechen, beide Aufnahmen nacheinander anhören, Urteile bewerten. Bei ein- und zweisilbigen Wörtern prüft die App direkt auf dem Gerät, ohne KI und ohne Netz; die Aufnahmen bleiben im Arbeitsspeicher, „Aufnahme sichern“ auf der Versuchsseite speichert eine auf Wunsch als WAV-Datei. Die ganze Prüfung eines Worts steckt in `src/lib/speech/word-check.ts` (Wort und Aufnahme rein, Urteil raus; `lessonOk` ist das Urteil für Lektionen, gemessen mit `scripts/speech/eval-lesson.ts`), die Rückmeldungen in Worten in `src/lib/speech/feedback.ts`.

- **Ton:** Tonhöhe per YIN mit Pfadsuche (`src/lib/speech/pitch.ts`); die Pfadsuche läuft zweimal und hält sich im zweiten Durchgang an die Stimmlage der Aufnahme, damit tiefe Stimmen nicht auf Obertöne springen. Form der Tonkurve mit festen Regeln (`src/lib/speech/tone-check.ts`), im Zweisilber mit kleineren Schwellen (`WORD_SCALE`), weil Töne im Wort kürzer und flacher sind. Bei Zweisilbern ohne Lücke zwischen den Silben versucht `word-check.ts` weitere Silbengrenzen. Treffsicherheit misst `scripts/speech/eval-tones.ts` an Aufnahmen mit bekanntem Ton (auch mit zusammengedrücktem Tonumfang, `--compress`).
- **Grober Laut (Einsilber):** Klangmerkmale (MFCC) der Aufnahme werden per DTW mit Vorlagen aller Einsilber verglichen, mit Stimmlagen-Ausgleich (VTLN) für tiefere und höhere Stimmen (`src/lib/speech/sound.ts`). Abgelehnt wird nur, wenn eine Silbe mit deutlich anderem Anlaut oder Auslaut (`src/lib/speech/syllable.ts`) klar näher liegt als die verlangte; eine zweite Stufe mit stärker gewichtetem Anfang erkennt Verschlusslaute vor dem Vokal oder statt m/n (bai statt ai oder mai). Feine Unterschiede (z. B. an/ang, zh/z) prüft sie nicht. Die Vorlagen in `public/data/speech/silben.json` erzeugt `scripts/speech/build-sound-templates.ts` aus den Einsilbern der Audiodatenbank.
- **Behauchung am Wortanfang:** Bei p, t, k, q, c, ch misst `src/lib/speech/onset.ts` das stimmlose Stück vor dem Vokal; ist es zu kurz, klang es wie b, d, g, j, z, zh. Bei q und ch zählt dazu, wie lange nach dem lautesten Zischen (über 3 kHz) noch Hauch kommt: j und zh haben auch ein langes Zischen, aber die Stimme setzt gleich danach ein.
- **Silbenzahl:** Bei Einsilbern meldet `word-check.ts` (`extraSyllables`), wenn die Aufnahme eindeutig nach zwei Silben klingt (zwei Pegelgipfel mit tiefer stimmloser Lücke dazwischen). Im Zweifel bleibt sie still; eine verschluckte Silbe im Zweisilber lässt sich so nicht erkennen.
- **Neutraler Ton:** nur ein Hinweis, wenn die zweite Silbe deutlich länger ist als die erste.

Fehlablehnungen und durchgelassene Fehler bei Laut und Behauchung misst `scripts/speech/eval-sounds.ts` an Aufnahmen einer echten Sprecherin (beide Messskripte brauchen ffmpeg).

## Lizenz

Code: MIT (`LICENSE`). Daten: siehe `LICENSES.md` – die Wortdaten stehen wegen HanDeDict unter CC BY-SA.

## Abgleich-Dienst

`sync-worker/` ist ein kleiner Cloudflare Worker für den automatischen Abgleich des Lernstands zwischen den Geräten eines Nutzers: je Sync-Kette ein Fach (Durable Object) mit Version und verschlüsseltem Block; den Schlüssel kennen nur die Geräte. Ohne Zugangswort (Geheimnis `SYNC_PASSWORD`) weist er jede Anfrage ab. Eingespielt wird er von `.github/workflows/sync-dienst.yml` mit den Repository-Secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` und `SYNC_PASSWORD`. Die Logik steht ohne Cloudflare-Eigenheiten in `sync-worker/src/handle.ts` und wird mit den übrigen Tests geprüft.

In der App: Optionen → Backup & Sync (`src/views/BackupSync.svelte`, auch über das Sync-Symbol oben rechts). Ein Gerät startet die Sync-Kette und erstellt einen Kopplungscode (20 Zeichen), jedes weitere scannt ihn unter „Gerät hinzufügen“ als QR-Code in der App (`src/components/QrScanner.svelte`: BarcodeDetector, sonst das nachgeladene jsQR; der QR-Code enthält einen Link mit dem Code im Hash, `src/lib/sync/pairlink.ts`) oder tippt ihn notfalls ab; das Zugangswort fragt die App dabei in einem Fenster ab. Aus dem Code entstehen Fach-Kennung und Schlüssel (`src/lib/sync/crypto.ts`, AES-GCM); der Lernstand geht gepackt und verschlüsselt hinaus. Abgeglichen wird beim Start, beim Zurückkehren in die App, alle fünf Minuten und nach einer Runde, nie mitten in einer Übung (`src/lib/sync/auto.svelte.ts`). Ein Abgleich liest den Stand beim Dienst, führt ihn mit dem eigenen zusammen (dieselben Regeln wie beim Einlesen einer Datei) und schreibt nur auf die zuletzt gelesene Version zurück (`src/lib/sync/engine.ts`). Eine andere Dienst-Adresse lässt sich beim Bauen mit `VITE_SYNC_URL` setzen, leer schaltet den Abgleich ab.
