<p align="center"><img src="public/icons/icon-192.png" width="96" alt="App-Symbol: Momo, ein Roter Panda"></p>

<h1 align="center">Momozì 2</h1>

<p align="center"><b>Endlich eine Chinesisch-Lernapp für Deutschsprachige, die nicht mit Abofallen und schlechter Qualität um sich wirft.</b></p>

<p align="center">
  <a href="https://biolehrer.github.io/momozi-v2/"><img src="https://img.shields.io/badge/App_%C3%B6ffnen-biolehrer.github.io%2Fmomozi--v2-c792df?style=for-the-badge" alt="App öffnen: biolehrer.github.io/momozi-v2"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HSK-1%E2%80%934-e8705a" alt="HSK 1–4">
  <img src="https://img.shields.io/badge/Web--App-offline_%C2%B7_ohne_Konto-555" alt="Web-App: offline, ohne Konto">
  <img src="https://img.shields.io/badge/Lizenz-frei%2C_nicht_kommerziell-4c9a6a" alt="Lizenz: frei, nicht kommerziell">
</p>

![Vier Bildschirme der App: der Lernpfad mit Momo, das neue Wort 你好 nǐhǎo, eine Übung mit der Rückmeldung „Richtig!“ und die Auswahl der Stufen HSK 1 bis 4](docs/bilder/screenshots.png)

Momozì 2 führt deutsche Muttersprachler Schritt für Schritt durch die HSK-Stufen: Wörter, Grammatik, Sätze, Hören und Sprechen, alles direkt Deutsch ↔ Chinesisch erklärt und geprüft, bevor es in die App kommt. Sie läuft als installierbare Web-App auch offline, ohne Konto und ohne Werbung. Sie ist der Nachfolger von [Momozì](https://github.com/biolehrer/momozi), dessen Zeichentraining unter „Zeichen üben“ weiterlebt.

**Stand:** HSK 1 bis 4 sind fertig: 48 Einheiten mit 210 Lektionen und am Ende jeder Stufe ein Abschlusstest im Format der HSK-Prüfung. HSK 5 und 6 folgen.

## Was die App kann

- **Lernpfad:** je Einheit eine Handrolle mit Lektionen in kurzen Teilen, dazu Training, Geschichte, Gespräch (Rollenspiel), Podcast und Test; am Ende der Stufe ein Abschlusstest im Format der HSK-Prüfung. Die Übungen (Wörter, Paare, Lücken, Satz bauen, Übersetzen, Hören, Zeichen tippen, Nachsprechen) erzeugt die App aus den Lerninhalten.
- **Wiederholung:** Die Lernkartei merkt sich, welche Wörter und Sätze in welcher Übungsform schwerfallen, und fragt sie genau so wieder ab.
- **Üben:** Zeichen mit Strichfolge schreiben und mit FSRS wiederholen, eigene Decks (auch als Link teilbar), Wortsuche; kurze Pfade durch Pinyin und Töne mit Silbentabelle; Grammatik nachschlagen und üben.
- **Sprechen:** Ton und grober Laut werden direkt auf dem Gerät geprüft, ohne KI und ohne Netz.
- **Aussprache:** eine einheitliche KI-Stimme, wahlweise Frau oder Mann, aus einer eigenen Audiodatenbank.
- **Lernstand:** bleibt im Browser und bei Updates erhalten; auf Wunsch als Datei oder über einen kleinen, Ende-zu-Ende-verschlüsselten Dienst zwischen eigenen Geräten abgeglichen.
- **Momo,** ein kleiner Roter Panda, erklärt Neues, wenn es zum ersten Mal drankommt.

## Installieren

Die App läuft im Browser: **[biolehrer.github.io/momozi-v2](https://biolehrer.github.io/momozi-v2/)**. Auf den Startbildschirm gelegt, startet sie wie eine normale App und funktioniert auch offline.

- **iPhone und iPad:** in Safari öffnen → Teilen-Symbol → „Zum Home-Bildschirm“.
- **Android:** in Chrome öffnen → Menü (⋮) → „App installieren“ oder „Zum Startbildschirm hinzufügen“.
- **Computer:** in Chrome oder Edge öffnen → Installieren-Symbol rechts in der Adressleiste.

Ein Konto braucht es nicht. Der Lernstand bleibt im Browser; unter Optionen → Backup & Sync lässt er sich als Datei sichern oder zwischen eigenen Geräten abgleichen.

---

## Für Entwickler

### Entwickeln

Svelte 5, TypeScript und Vite; Offline-PWA mit Workbox. Jeder Push auf `main` wird geprüft und auf GitHub Pages veröffentlicht (`.github/workflows/deploy.yml`).

```sh
npm install
npm run dev            # Entwicklungsserver
npm run dev:teststufe  # dazu eine kleine Teststufe HSK 3 (scripts/teststufe/), nur hier, nie im Build
npm run verify         # alle Prüfungen und Build, wie im CI
npm run check          # Typprüfung
npm test               # Tests (Vitest)
npm run check:content  # Inhaltsprüfung
npm run check:privacy  # Datenschutzprüfung
npm run import-words   # Wortlisten aus Momozì übernehmen
```

| Ordner | Inhalt |
| --- | --- |
| `src/views/`, `src/components/` | Seiten und Bausteine der Oberfläche |
| `src/lib/` | Lern- und Rechenlogik, möglichst ohne Svelte-Zustand, mit Tests daneben (`*.test.ts`); nach Bereichen in Ordnern wie `lesson/`, `path/` (Lernpfad), `tones/`, `pinyin/`, `zeichen/`, `audio/`, `speech/` und `sync/` |
| `content/` | Lerninhalte als JSON: Lektionen, Sätze, Grammatik, Texte, Töne, Pinyin, Momos Hinweise |
| `public/data/` | Wortlisten, Wörterbuch, Lautvorlagen der Sprechübung |
| `scripts/` | Inhalts- und Datenschutzprüfung, Import der Wortlisten, Messskripte für Sprechen und Töne |
| `sync-worker/` | Abgleich-Dienst (Cloudflare Worker) |
| `docs/` | Format der Lerninhalte, Figuren und Szenen |

Der Lernstand liegt in IndexedDB (`src/lib/db.ts`) und bleibt bei Updates erhalten: Ändert sich der Aufbau der Datenbank, steigt `DB_VERSION`, und ein neuer Schritt im `upgrade`-Zweig überführt die vorhandenen Daten. Er hängt an den IDs von Lektionen, Knoten, Wörtern und Sätzen; die bleiben darum stabil.

Schriftgrößen in neuen Stilen in `rem`, damit sie mit der einstellbaren Schriftgröße wachsen (`src/lib/text-size.ts`); `px` nur für Symbole und Zeichen in festen Flächen. Wo es bei großer Schrift eng wird, helfen `min(…rem, …px)` oder `:root[data-large-text]`.

### Prüfungen

Jeder Pull Request durchläuft `npm run verify` (`.github/workflows/pruefungen.yml`); veröffentlicht wird nur, was besteht.

- **Inhaltsprüfung** (`scripts/check-content.ts`, Regeln in `scripts/content/`): Pinyin passt zu den Zeichen, Sätze nutzen nur schon eingeführte Wörter, alles wird genau einmal eingeführt, Aufnahmen sind vorhanden, Prüfvermerke gesetzt. Jede Datei unter `content/` und `public/data/` braucht eine Prüfung.
- **Datenschutzprüfung** (`scripts/check-privacy.ts`): Das Repo ist öffentlich, darum sucht sie in allen Dateien nach E-Mail-Adressen, privaten Links, Rechnerpfaden und Schlüsseln.
- Für Claude Code laufen dieselben Prüfungen als Hooks (`.claude/`); die Arbeitsregeln stehen in `CLAUDE.md`.

### Lerninhalte und Wortdaten

Format, Regeln und Ablauf einer Lektion beschreibt [`docs/lerninhalte.md`](docs/lerninhalte.md), die festen Figuren und die Szene jeder Lektion [`docs/figuren-und-szenen.md`](docs/figuren-und-szenen.md).

Die Wortlisten übernimmt `scripts/import-momozi.mjs` aus Momozì, ohne dort etwas zu ändern. Momozì bleibt die Quelle der Bedeutungen; Korrekturen dort fließen mit einem neuen Lauf nach (`--ref <Commit>` für einen bestimmten Stand, `--from ../momozi` für einen lokalen Klon).

| Datei | Inhalt | Geprüft |
| --- | --- | --- |
| `public/data/words/hsk1..6.json` | HSK-3.0-Wortschatz mit deutschen Bedeutungen, nach Gebrauch geordnet (Form wie in Momozì, `src/lib/types.ts`) | ja |
| `public/data/dict.json` | HanDeDict, unverändert | **nein**, in der App immer als „ungeprüft“ gekennzeichnet |
| `public/data/sources.json` | Momozì-Stand der Übernahme | – |

Jedes Wort steht mit seiner Lesung nur einmal da, in der niedrigsten Stufe und mit allen Bedeutungen. Darum haben HSK 2 (198) und HSK 3 (497) etwas weniger neue Wörter als die offizielle Liste, ohne dass eines fehlt: 点 diǎn steht schon in HSK 1, 花 huā zählt die Liste zweimal; 会 huì, 站 zhàn und 过去 guòqù stehen in früheren Stufen. Kommt ein solches Wort in einer höheren Stufe mit neuer Bedeutung dran, ist es dort eine neue Bedeutung, kein neues Wort. HSK 4–6 sind noch nicht so abgeglichen.

### Audio

Die Aussprache liegt nicht in diesem Repo, sondern in der Audiodatenbank [momozi-audio](https://github.com/biolehrer/momozi-audio): eine `index.json` und je Wort und Satz eine Datei, die Männerstimme mit eigenem Index (`variants`). Die Adresse setzt `VITE_AUDIO_BASE`; das Format steht in `docs/lerninhalte.md`, der Typ `AudioIndex` in `src/lib/audio/audio.svelte.ts`. Sätze ohne eigene Aufnahme setzt die App aus Wort-Aufnahmen zusammen.

Der Service Worker behält abgespielte Dateien, `src/lib/offline.svelte.ts` lädt die nächsten Lektionen im Hintergrund vor, und unter Optionen → Speicher lässt sich eine ganze Stufe für unterwegs laden oder der Speicher leeren.

### Sprechen

Sprechübungen für ein- und zweisilbige Wörter prüft `src/lib/speech/word-check.ts` auf dem Gerät: Tonhöhe per YIN mit Pfadsuche, Form der Tonkurve nach festen Regeln, grober Laut per MFCC und DTW gegen Vorlagen aus der Audiodatenbank (`public/data/speech/silben.json`), Behauchung am Wortanfang. Grundsatz: lieber durchlassen als frustrieren, abgelehnt wird nur eindeutig Falsches. Die Verfahren sind in den Dateien unter `src/lib/speech/` beschrieben; wie treffsicher sie sind, messen die Skripte unter `scripts/speech/` an echten Aufnahmen (brauchen ffmpeg, laufen nicht im CI).

### Abgleich-Dienst

`sync-worker/` gleicht den Lernstand zwischen den Geräten eines Nutzers ab: je Sync-Kette ein Durable Object mit Version und verschlüsseltem Block. Den Schlüssel kennen nur die Geräte (AES-GCM, aus dem Kopplungscode abgeleitet), und ohne Zugangswort weist der Dienst jede Anfrage ab. Eingespielt wird er von `.github/workflows/sync-dienst.yml` mit den Secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` und `SYNC_PASSWORD`; die Logik steckt testbar in `sync-worker/src/handle.ts`. In der App: Optionen → Backup & Sync (`src/lib/sync/`). `VITE_SYNC_URL` setzt eine andere Adresse, leer schaltet den Abgleich ab.

## Lizenz

Frei zum Lernen, Lehren und Weiterentwickeln, aber nicht zum Verkaufen: Der Code steht unter der [PolyForm Noncommercial License 1.0.0](LICENSE), die eigenen Lerninhalte und Momo unter [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Daten anderer Projekte behalten ihre Lizenzen; die Wortdaten stehen wegen HanDeDict unter CC BY-SA. Einzelheiten: [`LICENSES.md`](LICENSES.md).
