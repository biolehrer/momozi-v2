# Lerninhalte und Lernpfad

Wie Lektionen, Sätze, Grammatik, Texte und Aussprache in Momozì 2 aufgebaut sind, welche Regeln für sie gelten und wie die App daraus Übungen macht. Die Typen stehen in `src/lib/content.ts`, die Prüfregeln in `scripts/content/`. Wie die Oberfläche im Einzelnen aussieht und sich bewegt, beschreiben die Kommentare in den genannten Dateien; hier steht, was man zum Schreiben und Prüfen von Inhalten wissen muss.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `content/hsk<N>/lessons.json` | Einheiten, Lektionen und weitere Knoten einer HSK-Stufe in Pfad-Reihenfolge |
| `content/hsk<N>/sentences.json` | alle Sätze der Stufe |
| `content/hsk<N>/grammar.json` | Grammatikpunkte und Kultur-Einschübe, auf Deutsch erklärt |
| `content/hsk<N>/grammar-practice.json` | weitere Übungssätze je Grammatikpunkt für „Üben“ → Grammatik |
| `content/hsk<N>/stories.json` | Geschichten: kurze erzählte Lesetexte mit Aufgaben |
| `content/hsk<N>/conversations.json` | Gespräche: Rollenspiele in Alltagssituationen mit Aufgaben |
| `content/hsk<N>/podcasts.json` | Podcasts: kurze Hörtexte für zwei Stimmen mit Aufgaben |
| `content/hsk<N>/exam.json` | Aufgaben für den Abschlusstest im Format der HSK-Prüfung |
| `content/hsk<N>/word-parts.json` | Zerlegung mehrsilbiger Wörter für die Karte „Neues Wort“ (你好 → 你 du + 好 gut) |
| `content/hsk<N>/word-usage.json` | Gebrauch von Wörtern und Gruppen mit gleicher deutscher Bedeutung (对不起/不好意思) |
| `content/hsk<N>/word-examples.json` | ein kurzer Beispielsatz je Wort für die Karte „Neues Wort“, dazu Sätze zu weiteren Bedeutungen |
| `content/hsk<N>/word-meanings.json` | Geschärfte Bedeutungen für Wörter einer Gruppe, die sonst gleich übersetzt wären |
| `content/hsk<N>/recap.json` | Abschluss jeder Einheit: Zeichen der Einheit und „Das kannst du jetzt“ |
| `content/hsk<N>/bausteine.json` | Bausteine der Zeichen, die eine Einheit schreiben lässt (ab HSK 2) |
| `content/hsk<N>/ergaenzen.json` | Übung „Zeichen ergänzen“: welcher Baustein wo fehlt und welche Striche er hat (ab HSK 2) |
| `content/hsk<N>/erschliessen.json` | Übung „Wörter erschließen“: neue Wörter aus bekannten Zeichen und die falschen Bedeutungen zur Wahl (ab HSK 3) |
| `content/extra-words.json` | Wörter außerhalb der HSK-Listen (Namen, Länder, Sprachen, Alltagswörter) |
| `content/toene.json` | Bereich „Töne“ unter „Üben“ |
| `content/pinyin.json` | Bereich „Pinyin“ unter „Üben“ |
| `content/aussprache.json` | Erklärkarte des freiwilligen Knotens „Aussprache“ vor Lektion 1 |
| `content/momo.json` | Momos Hinweise |

IDs beginnen mit ihrer Stufe (`h3-u01`, `h3-l01`, `h3-l01-s01`, `h3-g01`, `h3-st01`, auch Zeilen, Fragen und Aufgabensätze); die Inhaltsprüfung verlangt das für alle Dateien der Stufe außer den Gruppennamen in `word-usage.json`. Eine Stufe ohne Einheiten, wie HSK 3, bis seine erste Rolle fertig ist, zeigt die App nicht: In der Auswahl der Stufen steht sie nur unter „Lektionen folgen“. Ausprobieren lässt sich eine dritte Stufe mit `npm run dev:teststufe` (kleine Teststufe in `scripts/teststufe/hsk3/`, IDs mit `p3-`).

Wörter werden überall mit ihrem Wortschlüssel angegeben: `Zeichen|Zahlen-Pinyin` in der Grundform der Wortliste, klein, ü als v, neutraler Ton 5 (`你好|ni3 hao3`, `女儿|nv3 er2`, `保罗|bao3 luo2`). Die Wörter selbst kommen aus den geprüften HSK-Listen (`public/data/words/`) oder aus `extra-words.json`.

## Prüfvermerk und Freigabe

Jede Inhaltsart trägt einen Prüfvermerk `reviewed: { by, date }`: Wer hat Zeichen, Pinyin, Töne, Grammatik und Übersetzung geprüft, und wann. Ohne gültigen Vermerk erscheint nichts in der App.

Ein Vermerk von Claude (`"by": "Claude"`) gilt als Freigabe: Dahinter stehen die automatischen Prüfungen, die Durchsicht vor dem Merge und die Prüfungen je HSK-Stufe. Sprachliche Fragen, die eine Muttersprachlerin klären soll, werden gesammelt und nach und nach beantwortet; was sich daraus ändert, bekommt einen neuen Vermerk. Prüft eine Person, trägt `by` ihre Rolle (etwa „Kursleitung“), keine Namen, weil das Repo öffentlich ist.

## lessons.json

```json
{ "level": 1, "units": [ { "id": "h1-u01", "title": "Begrüßen und vorstellen", "icon": "card", "lessons": [
  {
    "id": "h1-l05",
    "title": "Wie heißt du?",
    "goal": "Du kannst nach Namen und Herkunft fragen …",
    "scene": "Nach dem Unterricht stellt Xinyi Lena ihren Freund Haoran vor.",
    "kind": "neu",
    "words": ["叫|jiao4", "什么|shen2 me5", "名字|ming2 zi5"],
    "extra": ["丽娜|li4 na4", "保罗|bao3 luo2"],
    "grammar": ["h1-g10"],
    "sentences": ["h1-l05-s01", "h1-l05-s02"],
    "practice": ["h1-l05-s09"],
    "review": ["h1-l04-s04"],
    "write": ["叫|jiao4"],
    "drills": [ { "s": "h1-l05-s01", "gap": 2, "wrong": ["吗|ma5", "呢|ne5"] } ],
    "parts": [
      { "words": ["叫|jiao4", "什么|shen2 me5"], "extra": ["丽娜|li4 na4"], "grammar": ["h1-g10"], "sentences": ["h1-l05-s01", "h1-l05-s02"] },
      { "words": ["名字|ming2 zi5"], "extra": ["保罗|bao3 luo2"], "practice": ["h1-l05-s09"], "review": ["h1-l04-s04"] }
    ],
    "reviewed": { "by": "Claude", "date": "2026-11-28" }
  }
] } ] }
```

- Die Reihenfolge in der Datei ist die Reihenfolge im Pfad; Lektionsnummern leitet die App ab.
- Einheit: `icon` (optional) ist ihr Symbol in der Siegel-Sammlung und im Lehrplan, ein Name aus `src/lib/icons.ts` (neue Zeichnungen im Stil der übrigen). `goal` (optional, höchstens 160 Zeichen) sagt grob, was man in der Einheit lernt („Du lernst …“), ohne Lektionstitel oder Wörter aufzuzählen; es steht in der Übersicht der Einheit und im Lehrplan.
- `teil` der Einheit (ab HSK 5, 1 oder 2): Eine große Stufe ist in zwei Teile gegliedert, die sich wie zwei eng gekoppelte Stufen anfühlen, technisch aber eine Stufe bleiben (eine Wortliste, IDs `h5-…`). Entweder tragen alle Einheiten der Stufe ihren Teil oder keine, die von Teil 1 stehen zuerst. Der Test (`kind: "test"`) am Ende von Teil 1 ist der Zwischentest (Abschnitt „Abschlusstest“), der am Ende von Teil 2 der Abschlusstest.
- `goal` der Lektion (Pflicht, ein Satz, höchstens 130 Zeichen): was man danach kann („Du kannst …“, bei Tests „Du zeigst …“). Es steht im Fenster unter der Station im Pfad und im Lehrplan.
- `scene` (optional, höchstens 100 Zeichen): die Alltagsszene, in der die Sätze der Lektion spielen, sichtbar im Lehrplan. Figuren und ausführliche Szenen als Vorlage für neue Sätze: `docs/figuren-und-szenen.md`.
- Der Lehrplan (Optionen → Lehrplan, `src/lib/syllabus.ts`) entsteht aus denselben Daten und zeigt nur geprüfte Lektionen.
- `kind`: `neu` (neue Wörter, Grammatik und Sätze), `wiederholung` (der Test am Ende jeder Einheit, Titel „Test: <Einheit>“) oder `test` (Abschlusstest der Stufe). Ein Test einer Einheit hat keine neuen Inhalte, nur `review`; die Wörter holt die App aus den Lektionen der Einheit. Der Abschlusstest hat weder `review` noch `parts` noch `drills`, seine Aufgaben stehen in `exam.json`. Dazu kommen die Knoten `training`, `geschichte`, `gespraech` und `podcast` (Abschnitt „Training, Geschichte, Gespräch und Podcast“).
- `words`: neue Wörter aus der HSK-Stufe der Lektion. `extra`: neue Wörter aus anderen Stufen (vorgezogen) oder aus `extra-words.json`, mit Grenzen (Abschnitt „Zusatzwortschatz“). Beide gelten ab dieser Lektion als bekannt.
- `sentences`: Lernsätze, die man gleich selbst aus Bausteinen übersetzt, ohne sie vorher fertig zu sehen, und danach übt. `practice`: Übungssätze, die nur geübt werden. `review`: früher eingeführte Sätze, die wiederkommen.
- `variants` (optional): Abwandlungen von Lern- und Übungssätzen dieser Lektion (Sätze mit `of`, Abschnitt „Abwandlungen“). Sie stehen nicht zugleich unter `sentences`, `practice` oder `review` und gelten nicht als eingeführte Sätze.
- `fresh` (optional): bunte Sätze (ohne `of`, Abschnitt „Bunte Sätze“). Auch sie stehen nirgends sonst und gelten nicht als eingeführte Sätze.
- `write` (optional): Wörter, deren Zeichen der Zeichen-Knoten zu dieser Lektion schreiben lässt (Abschnitt „Zeichen schreiben“). Der Test einer Einheit nennt alle Wörter aus `write` ihrer Lektionen und keine weiteren.
- `drills` (optional): Lückenübungen. `gap` ist der Index in `words` des Satzes, `wrong` sind Wörter, die an dieser Stelle sicher falsch sind, auch ohne die deutsche Vorgabe: Ein Ablenker, der eine andere richtige Frage oder Aussage ergibt (我要什么水？), wäre nicht falsch. Ablenker für Lücken gibt es nur von Hand, weil automatisch gewählte oft auch richtig wären (你是老师＿？ geht mit 吗 und mit 吧).
- `parts` (optional): Gliederung in Teile, kurze Übungseinheiten von etwa 5 bis 7 Minuten. Jeder Teil hat dieselben Listen wie die Lektion (`words`, `extra`, `grammar`, `sentences`, `practice`, `review`, `variants`, jede optional), und alle Teile hintereinander ergeben genau jede Liste der Lektion in derselben Reihenfolge; die Listen der Lektion bleiben also vollständig stehen. `drills`, `write`, `goal`, `scene` und `title` bleiben an der Lektion; eine Lücke gehört zum Teil, der ihren Satz enthält. Ohne `parts` ist die ganze Lektion ein Teil (`partsOf` in `src/lib/content.ts`). Tests einer Einheit gliedern nur `review`. Grenzen je Teil: Abschnitt „Übungsteile“.
- `reviewed`: Prüfvermerk. Er deckt die Lektion und die Sätze, die sie einführt. Der Pfad endet vor der ersten Lektion ohne gültigen Vermerk.

## Training, Geschichte, Gespräch und Podcast

Zwischen den Lektionen stehen in `lessons.json` weitere Knoten. Sie haben nur `id`, `kind`, `title`, `goal` und `reviewed`, keine eigenen Listen:

```json
{ "id": "h1-tr01", "kind": "training", "title": "Training", "goal": "Du übst Wörter und Sätze der ersten Lektionen.", "reviewed": { "by": "Claude", "date": "2026-11-29" } },
{ "id": "h1-st01", "kind": "geschichte", "title": "Wer ist Herr Wang?", "goal": "Du liest eine kurze Geschichte und verstehst sie.", "reviewed": { "by": "Claude", "date": "2026-11-29" } },
{ "id": "h1-cv01", "kind": "gespraech", "title": "Im Teehaus", "goal": "Du verstehst, wie man etwas zu trinken bestellt.", "reviewed": { "by": "Claude", "date": "2026-11-29" } }
```

- `training`: eine längere Übung zum Stoff seit dem letzten Training oder Test, etwa anderthalbmal so lang wie ein Teil. Die App stellt sie aus vorhandenen Wörtern, Sätzen und Aufnahmen zusammen: jeder Grammatikpunkt des Abschnitts mit mindestens einem Lernsatz zum Bauen, neue Wörter bevorzugt. Ein Training steht deshalb nur hinter mindestens einer neuen Lektion.
- `geschichte`: ein kurzer erzählter Text zum Lesen, mit Aufgaben. Es spricht nur der Erzähler, ohne Rollen; Dialoge gehören ins Gespräch. `id` ist die ID der Geschichte in `stories.json` derselben Stufe.
- `gespraech`: ein Rollenspiel in einer Alltagssituation (nach dem Weg fragen, bestellen, einkaufen, Taxi fahren) mit Aufgaben. `id` ist die ID in `conversations.json`.
- `podcast`: ein Hörtext für zwei Stimmen mit Aufgaben. `id` ist die ID in `podcasts.json`. Solange nicht jede Zeile eine eigene Aufnahme hat, liest man ihn als Text (`unvoiced`, gesetzt von `markUnvoicedPodcasts` in `src/lib/content.ts`); er zählt dann wie jeder andere Knoten. So stehen neue Texte schon vor der Vertonung im Pfad, und mit den Aufnahmen wird er ohne Änderung an den Daten zum Hörtext.
- Knoten-IDs teilen sich den Namensraum mit den Lektions-IDs, jede gibt es nur einmal; jeder Text steht genau einmal im Pfad.

### Knoten, die der Pfad selbst einfügt

- **Zeichen schreiben** (`zeichen`, `zeichenNodes` in `src/lib/content.ts`): hinter jedem Training einer mit den Lektionen seit dem vorigen Training, und einer vor dem Test der Einheit mit den Lektionen nach dem letzten Training. Hat die Einheit das Feld `zeichen` (ab HSK 2), stehen sie stattdessen genau dort: `"zeichen": [{ "id": "h2-tr01-zeichen", "after": "h2-l04" }, …]`, je einer direkt hinter dem Eintrag `after` (Lektion oder Knoten der Einheit, vor dem Test); die Wörter der Einheit verteilen sich dann gleichmäßig auf diese Knoten, jeder nimmt nur Wörter aus Lektionen vor ihm (`fixedZeichen`). Die ids bleiben fest, weil der Lernstand an ihnen hängt. Ein Knoten lässt die Wörter aus `write` seiner Lektionen schreiben, reihum aus jeder Lektion, höchstens 5 Wörter mit zusammen 8 Zeichen (`zeichenWords`); die Inhaltsprüfung verlangt, dass jedes Wort aus `write` darin Platz findet (`scripts/content/zeichen-rules.ts`). Damit zwei Übungen nicht direkt aufeinanderfolgen, steht der Knoten eines Trainings erst nach der nächsten Lektion. Die Runde läuft unter „Zeichen üben“ (Abschnitt „Zeichen schreiben“) und zählt im Pfad wie ein Training. Der Schalter „Zeichen schreiben im Lernpfad“ (Einstellung `zeichenInPath`) nimmt diese Knoten heraus (`withoutWriting`), für alle, die vor allem sprechen und hören lernen wollen.
- **Aussprache** (`aussprache`, id `h1-aussprache`, `withAussprache`): freiwillig ganz vorn in HSK 1, nur wenn `content/aussprache.json` einen Prüfvermerk hat. Er öffnet eine Erklärkarte (Abschnitt „aussprache.json“), geübt wird darin nichts. Der Knoten ist `optional`: immer offen, sperrt nichts, bringt keine XP und zählt weder zur Stufe noch zur Einheit.

### Im Pfad

- Ein Knoten erscheint, wenn er einen gültigen Prüfvermerk hat und vor dem Ende des Pfads steht (der Pfad endet vor der ersten Lektion ohne Vermerk). Geschichte, Gespräch und Podcast brauchen zusätzlich einen geprüften Text.
- Ein Knoten zählt wie eine Lektion mit einem Teil. Dran ist der erste offene Schritt hinter dem zuletzt geschafften (`frontIndex`); was davor offen blieb, etwa ein später hinzugekommenes Training, bleibt frei und hält nichts auf. Gesperrtes bleibt auch über seine Adresse gesperrt (`src/lib/path/access.ts`).
- Reihenfolge: `pathSteps` in `src/lib/content.ts`, Zustand: `stepStates` und `momoIndex` in `src/lib/progress.ts`. Die Darstellung als Handrolle je Einheit rechnet `src/lib/path/roll.ts` (Stationen, Landschaft, Weg), die Bewegung nach der Rückkehr `src/lib/path/path-return.ts`, das Siegel 好 am bestandenen Test `src/lib/path/stamp.ts`, die Symbole der Knotenarten `src/lib/icons.ts`. Das Siegel am Ende jeder Rolle kommt aus `recap.json`.
- Übersicht einer Einheit: `unitOverview` in `src/lib/syllabus.ts`. Meisterprüfung je Rolle (freiwillig, bis zu 40 schwere Aufgaben, drei Fehler erlaubt): `src/lib/path/mastery.ts` und `planMastery` in `src/lib/lesson/plan.ts`. Vorspringen mit Einstufungstest: `src/lib/path/placement.ts`.

### Texte: stories.json, conversations.json, podcasts.json

Die drei Dateien haben denselben Aufbau, nur heißt die Liste `stories`, `conversations` bzw. `podcasts`. Eine Geschichte hat keine Sprecher:

```json
{ "level": 1, "stories": [ {
  "id": "h1-st01",
  "title": "Wer ist Herr Wang?",
  "scene": "Lenas erster Tag im Chinesischkurs.",
  "speakers": {},
  "lines": [
    { "id": "h1-st01-01", "zh": "丽娜是德国学生。她的老师姓王。", "words": ["丽娜|li4 na4", "是|shi4", "德国|de2 guo2", "学生|xue2 sheng1", "她|ta1", "的|de5", "老师|lao3 shi1", "姓|xing4", "王|wang2"], "spoken": "li4 na4/shi4/de2 guo2/xue2 sheng1 . ta1/de5/lao3 shi1/xing4/wang2 .", "de": "Lena ist eine deutsche Studentin. Ihr Lehrer heißt Wang." }
  ],
  "questions": [
    { "q": "Wie heißt Lenas Lehrer?", "options": ["Wang", "Lena", "Paul"], "answer": 0, "at": "h1-st01-01" },
    { "type": "gap", "line": "h1-st01-01", "gap": 7, "wrong": ["很|hen3", "吗|ma5"] },
    { "type": "pairs", "words": ["德国|de2 guo2", "学生|xue2 sheng1", "老师|lao3 shi1"] }
  ],
  "reviewed": { "by": "Claude", "date": "2026-11-29" }
} ] }
```

Im Gespräch spricht jede Zeile jemand aus `speakers`, und `role` sagt, wessen Rolle die Lernenden übernehmen:

```json
{ "level": 1, "conversations": [ {
  "id": "h1-cv01",
  "title": "Im Teehaus",
  "scene": "Xinyi und Lena sitzen im Teehaus und bestellen.",
  "speakers": { "xinyi": { "name": "欣怡", "de": "Xinyi", "voice": "f" }, "lena": { "name": "丽娜", "de": "Lena", "voice": "f" } },
  "role": "lena",
  "lines": [
    { "id": "h1-cv01-01", "who": "xinyi", "zh": "你想喝什么？", "words": ["你|ni3", "想|xiang3", "喝|he1", "什么|shen2 me5"], "spoken": "ni2/xiang3/he1/shen2 me5 ?", "de": "Was möchtest du trinken?" },
    { "id": "h1-cv01-02", "who": "lena", "zh": "我想喝一杯茶。", "words": ["我|wo3", "想|xiang3", "喝|he1", "一|yi1", "杯|bei1", "茶|cha2"], "spoken": "wo2/xiang3/he1/yi4/bei1/cha2 .", "de": "Ich möchte eine Tasse Tee trinken." }
  ],
  "questions": [ { "q": "Was möchte Lena trinken?", "options": ["Tee", "Wasser", "Kaffee"], "answer": 0 } ],
  "reviewed": { "by": "Claude", "date": "2026-11-29" }
} ] }
```

- `id`: Geschichten `h<N>-st<NN>`, Gespräche `h<N>-cv<NN>`, Podcasts `h<N>-pc<NN>`, Zeilen `<id des Texts>-<NN>`. Zeilen-IDs sind über alle Texte und Sätze eindeutig.
- `title`, `scene`: wie bei Lektionen (`scene` höchstens 100 Zeichen).
- `speakers`: Schlüssel (Kleinbuchstaben) → `name` (chinesischer Name, nur Schriftzeichen, die an der Stelle des Knotens schon gelernt sind), `de` (deutscher Name oder Rolle, etwa „Verkäuferin“), `voice` (`f` oder `m`). Ein Gespräch hat mindestens zwei Sprecher, eine Geschichte keinen (`{}`). Für die vier festen Figuren (`lena`, `xinyi`, `haoran`, `paul`) zeigt die App im Gespräch klein ihren Kopf (`src/lib/momo/people.ts`), andere Sprecher wie der Passant bleiben ohne.
- `role` (nur im Gespräch, optional): Schlüssel des Sprechers, dessen Rolle die Lernenden übernehmen; seine Zeilen stehen rechts. Er steht in `speakers` und spricht mindestens eine Zeile.
- `lines`: Zeilen in der Form von Sätzen (`zh`, `words`, `spoken`, `de`, optional `lit` und `note`, kein `alt`) und mit derselben Prüfung: Zerlegung, gesprochenes Pinyin, nur Wörter, die an der Stelle des Knotens im Pfad bekannt sind. `who` ist der Schlüssel des Sprechers: Im Gespräch und im Podcast hat jede Zeile einen, in der Geschichte keine. Zeilen stehen nicht in `sentences.json`, damit sie nicht in Satzbau, Lernkartei oder Satzaufnahme landen, und gelten nicht als eingeführte Sätze.
- `para` (nur in der Geschichte, optional, `true`): Mit dieser Zeile beginnt ein neuer Absatz. Die erste Zeile beginnt den ersten von selbst. Ab HSK 3 hat eine Geschichte zwei oder drei Absätze; ein Absatz ist ein Schritt der Begebenheit (Ausgangslage, Wendung, Reaktion), keine bloße Optik. Eine Geschichte mit Absätzen liest man als Fließtext: Die Sätze eines Absatzes laufen in der Zeile weiter, jeder Absatz beginnt eingerückt (`textBlocks` in `src/lib/story.ts`). Ohne Absätze steht wie bisher jeder Satz für sich.
- `form` (nur in der Geschichte, ab HSK 3, optional): Alltagstext statt Erzählung. `aushang`: ein Zettel in der Wohnanlage oder am Schwarzen Brett, mit Überschrift und Unterschrift. `nachricht`: eine Chat-Nachricht, jeder Absatz eine Sprechblase, darüber der Absender `sender` (`name` in Zeichen, die an der Stelle schon gelernt sind, `de` auf Deutsch). `artikel` (gedacht ab HSK 4): ein Zeitungsartikel, Schlagzeile (`look: title`), Absätze mit Einzug, Autorzeile (`look: sign`). Eine Anzeige oder Hinweise sind ein `aushang`. Ein Alltagstext hat seinen eigenen Umfang (Tabelle unten), sonst gelten die Regeln der Geschichte.
- `look` (nur im Aushang, optional): `title` für die Überschrift (nur am Anfang, steht in der Mitte), `sign` für Unterschrift und Datum (nur am Ende, rechts). Solche Zeilen gehören zu keinem Absatz und tragen kein `para`.

```json
{ "id": "h3-st05", "title": "Kein Wasser am Samstag", "scene": "Ein Zettel hängt im Aufzug.", "speakers": {}, "form": "aushang",
  "lines": [ { "id": "h3-st05-01", "zh": "通知", "look": "title", … }, { "id": "h3-st05-02", "zh": "这个星期六……", … }, { "id": "h3-st05-05", "zh": "服务中心", "look": "sign", … } ], … }
```
- `choice` (nur im Gespräch, nur an Zeilen der Rolle `role`): Antworten zur Wahl im Rollenspiel, zusammen mit der Zeile selbst genau drei.
  - `also` (optional, höchstens eine): eine Antwort, die ebenso passt, in der Form einer Zeile ohne `who` (`id`, `zh`, `words`, `spoken`, `de`, optional `lit` und `note`). Die ID ist `<Zeilen-ID>b`; unter ihr steht die Aufnahme. Das Gespräch geht danach genau so weiter, also muss jede Zeile danach und jede Frage zu beiden Antworten passen.
  - `wrong` (mindestens eine): Antworten, die nicht passen, mit `zh`, `words`, `spoken`, `de` und `why` (ein, zwei Sätze, warum sie hier nicht passt).

```json
{ "id": "h1-cv02-04", "who": "lena", "zh": "两个。", "words": ["两|liang3", "个|ge4"], "spoken": "liang3/ge5 .", "de": "Zwei.",
  "choice": {
    "also": [ { "id": "h1-cv02-04b", "zh": "我要两个。", "words": ["我|wo3", "要|yao4", "两|liang3", "个|ge4"], "spoken": "wo3/yao4/liang3/ge5 .", "de": "Ich nehme zwei." } ],
    "wrong": [ { "zh": "我两岁。", "words": ["我|wo3", "两|liang3", "岁|sui4"], "spoken": "wo2/liang3/sui4 .", "de": "Ich bin zwei Jahre alt.", "why": "So sagst du dein Alter. Haoran fragt aber mit 几个, wie viele Baozi du möchtest." } ]
  } }
```

- `questions`: die Aufgaben nach dem Text (Abschnitt „Aufgaben zum Text“).
- `reviewed`: Prüfvermerk des Texts. Ein geprüfter Knoten darf nur auf einen geprüften Text zeigen.
- Aufnahmen (Gespräche und Podcasts; Geschichten bleiben bewusst ohne Vorlesen, geübt wird dort das Lesen): Jede Zeile ist mit der Stimme ihres Sprechers vertont, in der Audiodatenbank unter der Zeilen-ID (Abschnitt `sentences`, `p` = `spoken`, Männerzeilen im Index der Männerstimme). Ohne eigene Aufnahme, etwa nach einer Änderung von `spoken`, fehlt der Lautsprecher an der Zeile; aus Wort-Aufnahmen zusammengesetzt wird hier nichts, damit die Stimmen zu den Sprechern passen.

### Aufgaben zum Text

Die Aufgaben stehen in `questions` in der Reihenfolge, in der die App sie stellt (Typen `TextTask` in `src/lib/content.ts`). Gezählt wird der erste Versuch; wer falsch antwortet, versucht es noch einmal.

- Verständnisfrage (ohne `type`), auf Deutsch, denn es geht ums Verstehen, nicht ums Übersetzen; jeder Text hat mindestens eine. `q` ist die Frage, `options` sind 2 bis 4 verschiedene Antworten, `answer` ist die Stelle der richtigen Antwort (ab 0). `at` (optional): ID der Zeile, auf die sich die Frage bezieht („Wo steht das?“ markiert sie); Fragen mit `at` folgen dem Text. `from` (optional, nur mit `at`): Fragt die Frage nach einem ganzen Abschnitt, ist `from` seine erste Zeile und `at` seine letzte; „Wo steht das?“ markiert dann alle Zeilen dazwischen.
- Frage auf Chinesisch (ab HSK 2, wie in der Prüfung): `{ "type": "zh", "at": "<Zeilen-ID>" (optional), "q": <Satz>, "options": [2 bis 4 Sätze], "answer": <Stelle ab 0> }`. Frage und Antworten haben die Form einer Zeile ohne `who` (`id`, `zh`, `words`, `spoken`, `de`), mit derselben Prüfung wie die Zeilen und nur Wörtern, die an der Stelle des Knotens bekannt sind. IDs: `<Text-ID>-q1`, die Antworten `<Text-ID>-q1a`, `-q1b` …, unter ihnen stehen die Aufnahmen in beiden Stimmen. Hat die Frage eine Aufnahme, liest die App sie vor (Lautsprecher neben der Frage, automatisch nach der Einstellung zum Vorspielen, nicht bei „Gerade nicht hören“); die Antworten bleiben zum Lesen. `at` wie bei der Verständnisfrage, nur wenn die Frage auf eine Zeile zielt; es zählt zur Reihenfolge der Fragen mit `at`. Die Übersetzungen erscheinen erst nach der richtigen Antwort. Die richtige Antwort sagt der Text; die Ablenker passen nicht zu dem, wonach gefragt ist (am besten widerlegt der Text sie), und keiner kann ebenso stimmen. Die Frage wiederholt keine deutsche Frage desselben Texts. Die Inhaltsprüfung verlangt in HSK 2 genau eine je Text, ab HSK 3 genau zwei, davon mindestens eine nach einem ganzen Abschnitt (`from` bis `at`), wie in Lesen Teil 3 der Prüfung. In der Geschichte ist der Abschnitt genau ein Absatz, im Gespräch und im Podcast mindestens drei Zeilen. Die Abschnittsfrage lässt sich nur beantworten, wenn man den Abschnitt als Ganzes verstanden hat (was jemand will, warum etwas schiefgeht), nicht aus einer einzelnen Zeile. Die IDs der zweiten Frage sind `<Text-ID>-q2`, `-q2a` …
- Lücke: `{ "type": "gap", "line": "<Zeilen-ID>", "gap": <Stelle ab 0>, "wrong": [2 Wörter] }`. Richtig ist `words[gap]` der Zeile; das Wort steht in seiner Zeile nur einmal (sonst verrät sich die Lücke). Die zwei Ablenker sind verschiedene Wörter aus den Wortlisten, an der Stelle des Knotens schon gelernt, nicht das richtige Wort und nicht dieselben Zeichen, und sie machen den Satz sicher falsch, nicht nur inhaltlich. Wörter, die einander oft ersetzen können (`INTERCHANGEABLE` in `src/lib/lesson/distractors.ts`, etwa 想/要 oder 很/真), lehnt die Prüfung ab; eine gemeinsame Bedeutung allein nicht, denn gerade 两/二, 在/是, 吗/呢 oder 一点儿/有点儿 üben den Unterschied. Im Podcast ist die Lücke ein Hördiktat.
- Reihenfolge: `{ "type": "order", "lines": [3 bis 4 Zeilen-IDs] }`, in der Folge, in der sie im Text stehen (die App mischt sie); keine zwei gleich lautend. Nur, wo Zeit oder Ursache die Folge festlegen.
- Wortpaare: `{ "type": "pairs", "words": [3 bis 5 Wörter] }`, Wörter aus dem Text mit verschiedenen Zeichen und ohne gemeinsame Bedeutung (die App zeigt nur die erste Bedeutung).
- Was hörst du?: `{ "type": "hear", "lines": [3 bis 6 Zeilen-IDs] }` (nur Gespräch und Podcast). Eine der Zeilen wird gespielt, drei Übersetzungen daraus stehen zur Wahl, bei jedem Durchgang eine andere (`hearChoices`). Die Zeilen unterscheiden sich in Wortlaut und Übersetzung, am besten am Klang (Zahlen, 你/我), nicht nur am Thema.
- Wer sagt das?: `{ "type": "who", "line": "<Zeilen-ID>" }` (nur Gespräch und Podcast). Die Zeile steht in Zeichen da, weil die Stimme den Sprecher verriete. Sie lässt sich nur zuordnen, wenn man den Inhalt verstanden hat (wer einen kleinen Bruder hat, wer krank war), keine Begrüßung mit Namen.
- Keine Aufgabe zeigt eine Zeile, an der im Rollenspiel eine zweite Antwort passt (`choice.also`): Was dort im Gespräch stand, hängt von der eigenen Wahl ab. Wortpaare nehmen ihre Wörter nicht aus solchen Zeilen.

Beim Lesen gibt es keine Übersetzung ganzer Sätze. Ein Tipp auf ein Wort deckt erst sein fehlendes Pinyin auf (kostenlos), sonst seine Bedeutung; Bedeutungen gibt es höchstens drei je Text, ab HSK 3 fünf, weil die Texte länger sind (`wordHelps` in `src/lib/text-shape.ts`). Sie zählt nicht als Fehler, bringt ihr Wort aber in die Lernkartei. Die Übersetzung (mit `lit` und `note`) lässt sich erst nach den Aufgaben nachlesen; im Fließtext markiert ein Tipp den ganzen Satz, und seine Übersetzung steht unter dem Absatz. Die Leseansicht für alle drei Textarten ist `src/views/Story.svelte`, die Rechenlogik `src/lib/story.ts`, der Abspieler des Podcasts `playLines` in `src/lib/audio/audio.svelte.ts` mit den Pausen aus `src/lib/audio/dialogue-audio.ts`.

### Wo die Knoten stehen und was die Texte dürfen

- Ein Training nach etwa 8 bis 15 neuen Übungsteilen, nie direkt vor dem Test. In HSK 1 steht in jeder Einheit mindestens eins (9 Trainings).
- Je Einheit eine Geschichte, ein Gespräch und ein Podcast. In HSK 1 steht die Geschichte als letzter Knoten aus `lessons.json` vor dem Test; zwischen ihr und dem Test fügt der Pfad noch den Knoten „Zeichen schreiben“ ein (Abschnitt „Knoten, die der Pfad selbst einfügt“). Das Gespräch steht hinter der Lektion, mit der die Wörter seiner Szene vollständig sind. Der Podcast steht direkt nach einem Training oder, wenn seine Wörter erst danach vollständig sind, hinter der Lektion, mit der sie es sind. Jeder Text handelt vom Thema seiner Einheit und übt die Wörter und die Grammatik ihrer letzten Lektionen.
- Ab HSK 2 hat jede Einheit ihren eigenen Rhythmus, damit sich der Pfad nicht in jeder Rolle gleich anfühlt: 0 bis 2 Trainings (kurze Einheiten ohne, der Test wiederholt ohnehin), 2 oder 3 Zeichen-Knoten an festen Stellen (`zeichen` der Einheit), Texte mal einzeln, mal zu zweit, mal erst am Ende; keine zwei Einheiten haben dieselbe Folge. Ein Text steht nie vor seinen Wörtern, hinter der Lektion, deren Szene er fortsetzt, und vor Lektionen, die später spielen. Texte, die an eine Zeit gebunden sind (ein Fest, „gestern“, „heute“), bleiben in ihrer Einheit. Für eine neue Stufe zuerst die Zeitlinie jeder Einheit und die Folge im Pfad planen, dann die Texte für genau diesen Platz schreiben.
- Die Texte handeln von den festen Figuren (`docs/figuren-und-szenen.md`) und sind eigene Texte, keine Übernahmen aus anderen Lehrwerken oder Seiten.
- Sie nutzen nur Wörter und Grammatik, die bis zum Knoten eingeführt sind. Die Wörter kontrolliert die Inhaltsprüfung, die Grammatik nicht: Sie wird beim Schreiben gegen die bis dahin eingeführten Grammatikpunkte geprüft (zum Beispiel kein 了 nach dem Verb vor der Lektion, die es einführt).
- Wie lang ein Text ist und wie viele Aufgaben folgen, hängt von der Stufe ab (Tabelle unten, `src/lib/text-shape.ts`, geprüft von `scripts/content/text-shape-rules.ts`).
- Nach einer Geschichte kommen in HSK 1 und 2 5 Aufgaben: 2 Verständnisfragen, dann eine Lücke, eine Reihenfolge oder eine zweite Lücke und zum Schluss Wortpaare.
- Nach einem Gespräch kommen in HSK 1 und 2 6 Aufgaben (dazu die Antwortrunden des Rollenspiels): Verständnisfrage, Lücke, Verständnisfrage, Was hörst du?, Reihenfolge, Wortpaare.
- Nach einem Podcast kommen in HSK 1 und 2 6 Aufgaben, vor allem zum Hören: Verständnisfrage, Wer sagt das?, Hördiktat (Lücke), Was hörst du?, Verständnisfrage, Reihenfolge.
- Ab HSK 3 kommt zu jeder dieser Folgen eine Aufgabe dazu, die zum längeren Text passt (etwa eine dritte Verständnisfrage oder eine zweite Lücke), dazu die zwei Fragen auf Chinesisch.
- Gespräch und Podcast haben genau zwei Sprecher, eine Frauen- und eine Männerstimme (`voice` `f` und `m`), passend zu den beiden Stimmen der App. Im Gespräch spielen die Lernenden eine Figur (`role`), die mindestens zwei Zeilen spricht, ab HSK 3 mindestens vier.

#### Wie lang ein Text ist

| | HSK 1 und 2 | HSK 3 | HSK 4 | HSK 5 | ab HSK 6 |
| --- | --- | --- | --- | --- | --- |
| Geschichte | 3 bis 6 kurze Zeilen | 8 bis 12 Zeilen, 150 bis 250 Schriftzeichen, 2 oder 3 Absätze | 12 bis 16 Zeilen, 260 bis 400 Schriftzeichen, 3 oder 4 Absätze | 14 bis 20 Zeilen, 380 bis 600 Schriftzeichen, 4 oder 5 Absätze | 18 bis 26 Zeilen, 560 bis 850 Schriftzeichen, 5 oder 6 Absätze |
| Gespräch | 5 bis 8 Zeilen, eigene Rolle mindestens 2 | 10 bis 14 Zeilen, eigene Rolle mindestens 4 | 12 bis 18 Zeilen, eigene Rolle mindestens 5 | 14 bis 22 Zeilen, eigene Rolle mindestens 6 | 18 bis 28 Zeilen, eigene Rolle mindestens 7 |
| Podcast | 6 bis 12 Zeilen | 14 bis 20 Zeilen, 220 bis 320 Schriftzeichen | 18 bis 26 Zeilen, 350 bis 500 Schriftzeichen | 22 bis 32 Zeilen, 480 bis 720 Schriftzeichen | 28 bis 40 Zeilen, 680 bis 1000 Schriftzeichen |
| Aufgaben ohne die Fragen auf Chinesisch | Geschichte 5, Gespräch 6, Podcast 6 | Geschichte 6, Gespräch 7, Podcast 7 | Geschichte 7, Gespräch 7, Podcast 8 | wie HSK 4 | wie HSK 4 |
| Fragen auf Chinesisch | HSK 1 keine oder eine, HSK 2 genau eine | genau zwei, eine davon zu einem ganzen Abschnitt | wie HSK 3 | genau drei, eine davon zu einem ganzen Abschnitt | genau vier, eine davon zu einem ganzen Abschnitt |
| Worthilfen beim Lesen | 3 | 5 | 6 | 7 | 8 |
| Alltagstext (Aushang, Nachricht, Artikel) | keine | 4 bis 10 Zeilen, 60 bis 200 Schriftzeichen, 1 bis 3 Absätze; Aufgaben wie die Geschichte | 6 bis 14 Zeilen, 120 bis 300 Schriftzeichen, 1 bis 4 Absätze; Aufgaben wie die Geschichte | 8 bis 16 Zeilen, 200 bis 420 Schriftzeichen, 2 bis 5 Absätze; Aufgaben wie die Geschichte | 10 bis 20 Zeilen, 380 bis 600 Schriftzeichen, 3 bis 6 Absätze; Aufgaben wie die Geschichte |

Schriftzeichen zählen ohne Satzzeichen. Länger heißt mehr Raum für die Begebenheit, ihre Wendung und die Reaktionen, nicht mehr Themen in einem Text; der Leitfaden in `docs/figuren-und-szenen.md` gilt unverändert, und bei langen Texten antwortet erst recht jede Zeile auf die vorige. Innerhalb von HSK 3 wachsen die Texte: die ersten Rollen am unteren Rand, die letzten am oberen. HSK 5 beginnt etwa dort, wo HSK 4 endet, und reicht bis zu den Lesetexten der Prüfung (400 bis 500 Schriftzeichen in Absätzen); in der Prüfung hat jeder lange Text drei oder vier Fragen auf Chinesisch, darum ab HSK 5 drei. HSK 6 schließt am oberen Rand von HSK 5 an; in seiner Prüfung hat jeder Text vier Fragen, darum vier.
- Rollenspiel (`choice`): Jede Zeile der eigenen Rolle ist eine Antwortrunde. Meist passt eine Antwort, manchmal zwei: andere Worte mit gleichem Inhalt (两个。/我要两个。) oder eine eigene Wahl, nach der das Gespräch genauso weitergeht (Milch oder Tee). Verzweigungen, bei denen die Antwort den Verlauf ändert, gibt es nicht. Was nicht passt, ist wirklich falsch, nicht nur anders: Es antwortet auf eine andere Frage (几岁 statt 几个, 在 statt 去), passt nicht zu dem, was gesagt wurde, oder widerspricht der Szene oder den Figuren (Lena ist Deutsche). Dass Lena etwas anderes isst als im Text, macht eine Antwort nicht falsch; solche Antworten gehören, wenn das Gespräch sie hergibt, in `also`. Alle Sätze zur Wahl sind korrektes Chinesisch; Grammatikfehler üben die Lücken der Lektionen. Fragen nach dem Gespräch fragen nicht nach etwas, das man selbst gewählt hat.

## Abschlusstest

Am Ende jeder Stufe steht der Abschlusstest (`kind: "test"`): keine Lektion, sondern eine Prüfung über die ganze Stufe, aufgebaut wie die offizielle HSK-Prüfung, mit eigenen Aufgaben aus `exam.json`. Er übt Aufgabenformen, Reihenfolge und Zeitdruck der echten Prüfung. Logik und Konstanten: `src/lib/exam.ts`, Ansicht: `src/views/Exam.svelte`.

Grundlage ist das Musterheft von 汉考国际 für die neue HSK (Stufen 1–6, veröffentlicht 12/2025, gültig ab 7/2026). Den Aufbau je Stufe beschreibt `EXAM_LAYOUTS`; eine Stufe ohne Eintrag hat noch keinen Abschlusstest. Jeder Teil hat ein Beispiel, Pinyin steht in HSK 1 und 2 über allen Zeichen. Wo die Prüfung Fotos zeigt, wählt man kurze Wörter in Zeichen, drei je Reihe wie die Bilder im Prüfungsheft: Wer die Zeichen kennt, hat das Bild vor Augen. Bilder gibt es im Test bewusst nicht.

**HSK 1:** 40 Aufgaben, Hören (20, etwa 12 Minuten) und Lesen (20 in 20 Minuten), je vier Teile zu fünf Aufgaben.

| Teil | Aufgabe |
| --- | --- |
| Hören 1 | ein Wort oder eine kurze Wendung hören, das passende von drei Wörtern wählen (A–C) |
| Hören 2 | eine Frage hören, die passende Antwort wählen (A–C) |
| Hören 3 | ein kurzes Gespräch (zwei Zeilen, zwei Stimmen) hören, das passende Wort aus A–F; jedes passt einmal, eines gehört zum Beispiel |
| Hören 4 | eine kurze Aussage hören, danach eine Frage dazu („问：…“, andere Stimme), die richtige Antwort wählen (A–C) |
| Lesen 1 | einen Satz lesen, das passende Wort aus A–F; jedes passt einmal, eines gehört zum Beispiel |
| Lesen 2 | zu jedem Satz die passende Antwort aus A–F; jede passt einmal, eine gehört zum Beispiel |
| Lesen 3 | das passende Wort aus A–F in die Lücke; jedes passt einmal, eines gehört zum Beispiel |
| Lesen 4 | einen kurzen Text lesen, die Frage mit ★ beantworten (A–C) |

**HSK 2:** 60 Aufgaben, Hören (25, etwa 17 Minuten), Lesen (25 in 25 Minuten) und Schreiben (10 in 10 Minuten). Hören 2, Hören 3 und Lesen 3 haben zehn Aufgaben; hier sind das zwei Blöcke zu fünf, jeder ein eigener Satz der Form mit Beispiel. Vor dem zweiten Block mit neuen Wörtern oder Antworten A–F kommt wieder ein Fenster mit Beispiel; in Hören 3 hat jede Aufgabe ihre eigenen Antworten, dort geht es ohne Fenster weiter.

| Teil | Form | Aufgabe |
| --- | --- | --- |
| Hören 1 | `hearWord` | einen kurzen Satz hören, das passende von drei Wörtern wählen (A–C) |
| Hören 2 | `hearMatch` ×2 | ein kurzes Gespräch hören, das passende Wort aus A–F |
| Hören 3 | `hearTalk` ×2 | ein kurzes Gespräch hören, danach eine Frage dazu („问：…“), die richtige Antwort wählen (A–C) |
| Lesen 1 | `readMatch` | einen Satz lesen, das passende Wort aus A–F |
| Lesen 2 | `readGap` | das passende Wort aus A–F in die Lücke |
| Lesen 3 | `readReply` ×2 | zu jedem Satz die passende Antwort aus A–F |
| Lesen 4 | `readText` | einen kurzen Text lesen, die Frage mit ★ beantworten (A–C) |
| Schreiben 1 | `writePart` | ein Wort mit Pinyin, von einem Zeichen steht nur ein Baustein da; den fehlenden aus sechs Bausteinen A–F wählen |
| Schreiben 2 | `writeChar` | ein Satz mit Pinyin, in dem ein Zeichen fehlt; es auf die Schreibfläche schreiben |

**HSK 3:** 70 Aufgaben ohne Pinyin, Hören (30, etwa 23 Minuten), Lesen (30) und Schreiben (10) zusammen in 50 Minuten (`timedMinutes`). Jeder Teil hat zwei Blöcke; wo sich der zweite Block in der Form unterscheidet (`byBlock`), trägt sein Satz `"block": 2` und hat ein eigenes Fenster mit Hinweis (`blockInfo`).

| Teil | Form | Aufgabe |
| --- | --- | --- |
| Hören 1 | `hearMatch` ×2 | ein kurzes Gespräch hören, das passende Wort aus A–F |
| Hören 2 | `hearTalk` | Block 1 zwei Zeilen, Block 2 vier Zeilen, danach „问：…“ (A–C) |
| Hören 3 | `hearQuestion` ×2 | einen kurzen Bericht hören, danach „问：…“ (A–C) |
| Lesen 1 | `readReply` ×2 | zu jedem Satz die passende Antwort aus A–F |
| Lesen 2 | `readGap` | Block 1 Lücke in einem Satz, Block 2 Lücke in der Antwort B auf eine Zeile A (`before`) |
| Lesen 3 | `readText` | Block 1 sechs kurze Texte mit je einer Frage, Block 2 zwei längere mit je zwei Fragen (die zweite Frage ohne `text`, sie gilt dem Text davor) |
| Schreiben 1 | `writeChar` | ein Satz, in dem ein Zeichen fehlt; es schreiben |
| Schreiben 2 | `writeSentence` | den deutschen Satz mit der Pinyin-Tastatur auf Chinesisch tippen, mit dem gegebenen Wort darin |

- `writeSentence` (ab HSK 3): Aufgabe `{ "line": Zeile (der Satz, 3 bis 12 Wörter; `de` ist die Vorgabe), "word": Stelle des gegebenen Worts in words, "alt": [weitere richtige Fassungen, je eine Liste von Wortschlüsseln ohne Satzzeichen] }`. Getippt wird wie in „Zeichen tippen“; die Leiste kennt nur Zeichen aus den HSK-Listen, darum keine Namen im Satz (die Inhaltsprüfung achtet darauf). Richtig ist der Satz oder eine Fassung aus `alt`, Satzzeichen zählen nicht; `alt` sollte jede andere Wortstellung und jedes gleichwertige Wort nennen, das die deutsche Vorgabe zulässt. Die Prüfung verlangt einen eigenen Satz zu einem Bild; den könnte die App nicht werten.
- Jeder Block sollte mindestens zwei Sätze haben, ab HSK 5 drei: Ein neuer Versuch nimmt nach Möglichkeit keinen Satz der letzten zwei Versuche, sonst keinen des letzten (`pickSets`; gemerkt unter `exam-last:` und `exam-before:`).

**HSK 4:** 70 Aufgaben ohne Pinyin, Hören (32, etwa 20 Minuten), Lesen (32) und Schreiben (6) zusammen in 55 Minuten (Prüfung: 30 und 25). Vier Antworten (A–D) statt drei, wo eine Aufgabe eigene Antworten hat. Teile mit Blöcken verschiedener Größe nennen sie in `sizes`.

| Teil | Form | Aufgabe |
| --- | --- | --- |
| Hören 1 | `hearTalk` ×2 | zwei Blöcke zu sieben: ein Gespräch aus zwei bis vier Zeilen, danach „问：…“ (A–D) |
| Hören 2 | `hearQuestion` | Block 1 zehn kurze Texte mit je einer Frage, Block 2 vier längere Texte mit je zwei Fragen (die zweite ohne `say`; ihre Antworten stehen schon da, während der Text läuft) |
| Lesen 1 | `readGap` | wie Lesen 2 in HSK 3 (A–F, Block 2 mit `before`) |
| Lesen 2 | `readText` | Block 1 neun kurze Texte mit je einer Frage, Block 2 drei längere Texte (bis vier Zeilen) mit je zwei Fragen (A–D) |
| Lesen 3 | `readFill` | Satzteile in die Lücken eines Texts: Block 1 drei Lücken (A–C), Block 2 vier (A–D), ohne Beispiel |
| Schreiben 1 | `writeSentence` | wie Schreiben 2 in HSK 3 |
| Schreiben 2 | `writeText` | einen kurzen deutschen Text (4 oder 5 Sätze) Satz für Satz tippen, ohne Beispiel |

- `readFill`: Satz `{ "id", "block", "text": [Stücke des Texts ohne die Lücken, je eine Zeile], "options": [die Satzteile, je eine Zeile, so viele wie Lücken], "items": [{ "at": Lücke nach so vielen Stücken, "answer": Stelle des Satzteils }] }`. Die Lücken stehen in Reihenfolge, nie zwei direkt hintereinander; jeder Satzteil passt in genau eine Lücke, und die Lösungen stehen nicht der Reihe nach. Die Satzteile sollen sich durch Inhalt und Satzbau (而且, 不光, 可以) unterscheiden, nicht nur durch ein Wort.
- `writeText`: Satz `{ "id", "items": [{ "topic": Thema auf Deutsch, "lines": [{ "line": Zeile (3 bis 16 Wörter), "alt": [weitere Fassungen] }, …] }] }` mit genau einer Aufgabe. Zusammen mindestens 80 Schriftzeichen wie der Aufsatz der Prüfung. Jeder Satz wird wie `writeSentence` gewertet; die Aufgabe zählt, wenn höchstens ein Satz nicht stimmt (`EXAM_TEXT_WRONG_MAX`). Einen freien Aufsatz könnte die App nicht werten.

**Zwischentest (ab HSK 5):** In einer Stufe in zwei Teilen (`teil` der Einheiten) steht am Ende von Teil 1 ein Test im selben Aufbau wie der Abschlusstest, aber nur mit den Wörtern von Teil 1. Seine Sätze stehen in derselben `exam.json` und tragen `"teil": 1`; der Abschlusstest am Ende von Teil 2 nimmt alle Sätze ohne `teil` (`examOfLesson` in `src/lib/exam.ts`). Beide brauchen drei Sätze je Block. Die Inhaltsprüfung prüft die Sätze des Zwischentests mit den Wörtern bis zu seiner Stelle; solange es Teil 2 noch nicht gibt, verlangt sie keine Sätze für den Abschlusstest.

**HSK 5:** 72 Aufgaben ohne Pinyin, Hören (35, etwa 25 Minuten), Lesen (35) und Schreiben (2) zusammen in 75 Minuten (Prüfung: 35 und 40). Antworten A–D. Wie viele Fragen genau zu welchem Text gehören, zeigt das Musterheft nur an Beispielen; die Gruppen sind so gewählt, dass die Zahlen der Teile stimmen (`groups` je Block: so viele Fragen je Text; die erste hat den Text, die weiteren nicht). Teile ohne eigene Sätze je Block nehmen in jeden Block einen Satz seiner Größe.

| Teil | Form | Aufgabe |
| --- | --- | --- |
| Hören 1 | `hearTalk` | Block 1 zehn Gespräche aus drei oder vier Zeilen mit je einer Frage; Block 2 längere Gespräche (5 bis 10 Zeilen) mit je zwei oder drei Fragen, zusammen neun (weitere Fragen ohne `lines`) |
| Hören 2 | `hearQuestion` | zwei Blöcke zu acht: Erzählungen und Berichte mit je zwei oder drei Fragen (weitere ohne `say`) |
| Lesen 1 | `readCloze` | drei Lückentexte (drei, drei und vier Lücken), jede Lücke mit eigenen vier Wahlen, Wörter oder Satzteile gemischt, ohne Beispiel |
| Lesen 2 | `readOrder` | zwei Blöcke: fünf Absätze A–E in die richtige Reihenfolge, ohne Beispiel |
| Lesen 3 | `readText` | Block 1 sieben, Block 2 acht Fragen: lange Texte (bis 12 Zeilen) mit je drei oder vier Fragen |
| Schreiben | `writeText` ×2 | Block 1 eine Geschichte (6 bis 8 Sätze, mindestens 100 Schriftzeichen), Block 2 ein Text zu einem Thema (10 bis 14 Sätze, mindestens 200); je fünf Sätze darf einer nicht stimmen (`textWrongMax`) |

- `readCloze`: Satz `{ "id", "text": [Stücke des Texts ohne die Lücken], "items": [{ "at": Lücke nach so vielen Stücken, "options": [vier Zeilen], "answer": Stelle der richtigen }] }`. Wie in der Prüfung mischt ein Text Lücken für Wörter (面积, 满足) und für Satzteile (比起其他交通工具); die falschen Wahlen sind derselben Art und passen in den Satz, aber nicht in den Zusammenhang. Die Lösungen haben nicht alle denselben Buchstaben.
- `readOrder`: Satz `{ "id", "block", "paras": [fünf Absätze, je 1 bis 4 Zeilen], "items": [fünf { "answer": Stelle des Absatzes } in der richtigen Reihenfolge] }`. Die Absätze stehen gemischt da (nie schon richtig), und die Reihenfolge ergibt sich aus dem Inhalt (Zeit, Ursache und Folge, Verweise wie 这件事, 后来), nicht aus Äußerlichkeiten.
- `writeText` in HSK 5: wie in HSK 4, aber mit `block` (1: Geschichte, 2: Thema). Die Prüfung zeigt für die Geschichte vier Bilder; hier erzählt die deutsche Vorgabe, was auf ihnen zu sehen wäre.

**HSK 6:** 82 Aufgaben ohne Pinyin, Hören (40, etwa 30 Minuten), Lesen (40) und Schreiben (2) zusammen in 85 Minuten (Prüfung: 40 und 45). Antworten A–D. Im Musterheft hat jeder längere Text und jedes Gespräch genau vier Fragen.

| Teil | Form | Aufgabe |
| --- | --- | --- |
| Hören 1 | `hearQuestion`, Block 1 | acht kurze Texte ohne Frage: Die Wahlen sind Aussagen, eine passt zum Gehörten (kein `ask`, `noAsk` im Aufbau) |
| Hören 2 | `hearQuestion`, Blöcke 2 und 3 | fünf längere Texte mit je vier Fragen (12 und 8 Aufgaben; weitere Fragen ohne `say`) |
| Hören 3 | `hearTalk` | drei lange Gespräche (8 bis 16 Zeilen) mit je vier Fragen (weitere ohne `lines`) |
| Lesen 1 | `readCloze` | zwei Lückentexte mit je fünf Lücken, jede mit vier Wörtern zur Wahl, ohne Beispiel |
| Lesen 2 | `readFill` | zwei Texte mit je fünf Lücken und sechs Sätzen A–F, einer bleibt übrig (`spare`), ohne Beispiel |
| Lesen 3 | `readText` | fünf lange Texte (bis 16 Zeilen) mit je vier Fragen (12 und 8 Aufgaben) |
| Schreiben | `writeText` ×2 | Block 1 ein praktischer Text wie eine Anzeige (8 bis 12 Sätze, mindestens 150 Schriftzeichen), Block 2 ein Aufsatz zu einer Streitfrage (14 bis 20 Sätze, mindestens 300); je fünf Sätze darf einer nicht stimmen |

Hören 1 und 2 sind eine Form in drei Blöcken (`byBlock`), denn sonst hätte eine Stufe zwei Teile derselben Form; `numbers` nennt je Block den Prüfungsteil, den die App anzeigt.

- Pinyin: Vor dem Start wählt man mit oder ohne Pinyin („Ohne Pinyin“ ist vorgewählt). Für HSK 1 und 2 sagt die App dazu, dass die offizielle Prüfung Pinyin über die Zeichen setzt (`OFFICIAL_PINYIN_MAX_LEVEL`, belegt mit den offiziellen Probeprüfungen und dem Musterheft; für höhere Stufen ist nichts belegt).
- Hören läuft von selbst: Jede Aufgabe kommt zweimal (`EXAM_HEAR_PLAYS`; das Musterheft nennt keine Zahl, die bisherige HSK 1 spielte zweimal), danach 12 Sekunden Antwortzeit (`EXAM_ANSWER_TIME`). Zurück geht es nicht. Die Zeilen spielen in der Stimme ihrer Rolle (`voice`); ohne eigene Aufnahme setzt die App sie aus Wort-Aufnahmen zusammen.
- Nach dem Hören läuft eine Uhr für alle übrigen Aufgaben zusammen, eine Minute je Aufgabe wie in der Prüfung (`EXAM_READ_PER_TASK`): in HSK 1 für das Lesen (20 Minuten), in HSK 2 für Lesen und Schreiben (35 Minuten); ab HSK 3 legt der Aufbau die Minuten fest (`timedMinutes`: HSK 3 50, HSK 4 55, HSK 5 75, HSK 6 85). Die Prüfung misst Lesen und Schreiben getrennt; die gemeinsame Uhr hat dieselbe Summe und lässt einem die Wahl, wo man die Zeit braucht. Man springt frei zwischen den Aufgaben; ist die Zeit um, wird abgegeben.
- Schreiben 2: Die Schreibfläche aus „Zeichen üben“ zeigt im Test keine Hinweise. Beim vierten Versuch an einem Strich gibt sie ihn vor (`EXAM_STROKE_TRIES`); dann zählt das Zeichen als falsch, ebenso „Weiß ich nicht“. Richtig ist es, wenn es ohne vorgegebenen Strich fertig wird. Hanzi Writer verlangt dabei die richtige Strichfolge, die Prüfung auf Papier nicht.
- Während des Tests gibt es keine Rückmeldung und keine Übersetzung. Jede Antwort ist sofort gespeichert (`meta`, Schlüssel `exam:<Lektion>`), eine Unterbrechung hält die Uhr an.
- Wertung: ein Punkt je Aufgabe, bestanden ab 80 % (`EXAM_PASS`, also 32 von 40 in HSK 1 und 48 von 60 in HSK 2). Für die neue Prüfung ist keine Grenze veröffentlicht, die bisherige HSK 1 verlangte 60 %; die App ist bewusst strenger. Bestanden schließt die Stufe ab, gesperrt wird nichts. Die Aufgaben kommen nicht in die Lernkartei, weil sie nicht aus dem Lernpfad stammen.

`content/hsk<N>/exam.json` (Typen `ExamFile` in `src/lib/content.ts`) hat je Form eine Liste von Aufgabensätzen, genau die Formen der Stufe: in HSK 1 `{ "level": 1, "hearWord": [ … ], "hearReply": [ … ], "hearMatch": [ … ], "hearQuestion": [ … ], "readMatch": [ … ], "readReply": [ … ], "readGap": [ … ], "readText": [ … ] }`, in HSK 2 `hearWord`, `hearMatch`, `hearTalk`, `readMatch`, `readGap`, `readReply`, `readText`, `writePart`, `writeChar`. Ein Satz ist ein ganzer Teil oder Block der Prüfung: `id` (`h<N>-pt-…`), `example` (das Beispiel), genau 5 `items` und `reviewed`. Je Versuch nimmt die App für jeden Block einen geprüften Satz (für zwei Blöcke zwei verschiedene), nach Möglichkeit keinen vom letzten Mal; den Test gibt es erst, wenn jeder Teil genug geprüfte Sätze hat. Zeilen sind aufgebaut wie Sätze (`id`, `zh`, `words`, `spoken`, `de`, optional `lit` und `note`), Zeilen zum Hören haben dazu `voice` (`f` oder `m`). Die Aufnahmen stehen in der Audiodatenbank unter `sentences` mit der Zeilen-ID, wie die Zeilen von Gesprächen.

- `hearWord`: Aufgabe `{ "ask": Zeile zum Hören, "options": [3 Zeilen, kurze Wörter], "answer": Stelle des richtigen }`.
- `hearReply`: Aufgabe `{ "ask": Zeile zum Hören, "options": [3 Zeilen], "answer": Stelle der richtigen }`.
- `hearMatch`: am Satz `options` (6 Zeilen, kurze Wörter, A–F), Aufgabe `{ "lines": [2 Zeilen zum Hören in verschiedenen Stimmen], "answer": Stelle in options }`; die sechs `answer` sind verschieden.
- `hearQuestion`: Aufgabe `{ "say": Zeile zum Hören, "ask": Zeile zum Hören, die mit „问：“ beginnt, "options": [3 Zeilen], "answer": … }`.
- `readMatch`: am Satz `options` (6 Zeilen, kurze Wörter, A–F), Aufgabe `{ "line": Zeile, "answer": Stelle in options }`; die sechs `answer` sind verschieden. Der Satz beschreibt das Lösungswort, ohne es wörtlich zu nennen (sonst genügte bloßes Abgleichen der Zeichen); andere der sechs Wörter dürfen darin stehen. Im Hören 3 darf das Wort dagegen fallen, dort muss man es hören und die Zeichen dazu erkennen.
- `readReply`: am Satz `options` (6 Zeilen, A–F), Aufgabe `{ "line": Zeile, "answer": Stelle in options }`; die sechs `answer` (Beispiel und Aufgaben) sind verschieden.
- `readGap`: am Satz `options` (6 Wortschlüssel, A–F), Aufgabe `{ "line": Zeile, "gap": Stelle des Lückenworts in words }`; die sechs Lückenwörter sind genau die sechs Wörter.
- `readText`: Aufgabe `{ "text": [1 bis 2 Zeilen], "ask": Zeile (die Frage, in der App mit ★), "options": [3 Zeilen], "answer": … }`.
- `hearTalk` (ab HSK 2): Aufgabe `{ "lines": [2 Zeilen zum Hören in verschiedenen Stimmen], "ask": Zeile zum Hören, die mit „问：“ beginnt, "options": [3 Zeilen], "answer": … }`.
- `writePart` (ab HSK 2): am Satz `options` (6 Bausteine, je ein Zeichen, A–F), Aufgabe `{ "word": Wortschlüssel, "char": Stelle des halben Zeichens im Wort, "shown": der gezeigte Baustein, "place": wo der fehlende sitzt (left, right, top, bottom; Standard right), "answer": Stelle des fehlenden in options }`; die sechs `answer` sind verschieden. Das Zeichen hat man bis zum Test geschrieben (`write` der Lektionen). Laut Zerlegungsdaten (Abschnitt „Bausteine“) teilt sich das Zeichen auf oberster Ebene genau in gezeigten und fehlenden Baustein, links und rechts (⿰) oder oben und unten (⿱), der fehlende an der Stelle `place`.
- `writeChar` (ab HSK 2): Aufgabe `{ "line": Zeile, "gap": Stelle des Worts in words, "char": Stelle des fehlenden Zeichens im Wort (Standard 0) }`. Das Zeichen hat man bis zum Test geschrieben.

Wortschatz: nur Wörter, die bis zum Abschlusstest gelernt sind, dazu wie in der Prüfung Namen, Orte und Sprachen aus dem Zusatzwortschatz. Grammatik nur aus der Stufe.

## sentences.json

```json
{ "level": 1, "sentences": [ {
  "id": "h1-l05-s02",
  "zh": "我叫丽娜。",
  "words": ["我|wo3", "叫|jiao4", "丽娜|li4 na4"],
  "spoken": "wo3/jiao4/li4 na4 .",
  "de": "Ich heiße Lena.",
  "lit": "Ich heißen Lena.",
  "note": "Kurzer Hinweis",
  "alt": ["…"]
} ] }
```

- `words`: Wortschlüssel in Satzfolge ohne Satzzeichen; zusammen genau die Zeichen von `zh`. Sie sind zugleich die Bausteine beim Satzbauen.
- Verdopplungen und getrennt gebrauchte Wörter stehen nicht in den Wortlisten, die nur die Grundform führen (`src/lib/word-forms.ts`). Eine Verdopplung ist ein Schlüssel für die ganze Form: `"看看|kan4 kan5"`, `"看一看|kan4 yi5 kan4"`, `"看了看|kan4 le5 kan4"`, `"休息休息|xiu1 xi5 xiu1 xi5"`, `"高高兴兴|gao1 gao1 xing4 xing4"`, `"跑跑步|pao3 pao5 bu4"` (Muster AA, A一A, A了A, A了一A, ABAB, AABB, AAB). Ein getrennt gebrauchtes Wort zerfällt in Stücke, die das Grundwort als dritten Teil tragen: 帮个忙 = `"帮|bang1|帮忙"`, `"个|ge4"`, `"忙|mang2|帮忙"`; ein Stück ist Anfang oder Ende des Grundworts. Jede Silbe hat den Laut des Grundworts mit dessen Ton oder dem neutralen Ton, 一 ist yi1 oder yi5, 了 le5. Formen werden nie selbst eingeführt (nicht in `words` oder `extra` einer Lektion), sie gelten als bekannt, sobald ihr Grundwort gelernt ist, und zeigen dessen Bedeutung.
- `spoken`: Pinyin, wie der Satz gesprochen wird. Wörter durch `/`, Silben durch Leerzeichen, Satzzeichen `, . ? ! : ;` als eigene Teile, Zahlentöne wie gesprochen: 3.-Ton-Sandhi auch über Wortgrenzen, in Ketten flüssig wie in der Anzeige ohne Satz (jeder 3. Ton außer dem letzten wird 2.: 我也想买 `wo2/ye2/xiang2/mai3`, nicht nach Sinngruppen), Wechsel bei 一 und 不, neutrale Töne. Erhua als eigene Silbe `r5`. Aus `spoken` entstehen die Satzaufnahmen.
- Angezeigt wird das Pinyin überall so, wie es gesprochen wird (Satz: aus `spoken`; Wort allein: Wortliste plus 3.-Ton-Sandhi im Wort). Orange stehen nur Silben, die nach einer Tonregel anders klingen als im Wörterbuch (3.-Ton-Sandhi 你好 ní hǎo, 不 bú, 一 yì/yí); Antippen zeigt die Grundform und den Grund (`src/lib/pinyin/tone-shift.ts`: `marked`, `ToneTip.svelte`). Leicht gesprochene Silben (个 in 一个 yí ge, 小朋友 xiǎo péngyou) stehen ohne Tonzeichen und ohne Farbe: Der Neutralton gehört zur Aussprache und ist keine Tonregel. Ebenso ein neutraler Ton, der zum Wort gehört (早上 zǎoshang, 客气 kèqi). „Töne farbig“ färbt die Zeichen nach dem gesprochenen Ton.
- Über den Zeichen eines Satzes steht das Pinyin Silbe für Silbe. Ein einzelnes Wort (Wortkarte, Listen, Bausteine, Suche) zeigt es zusammengeschrieben wie in Wörterbüchern und nach den amtlichen Schreibregeln (GB/T 16159): lǎoshī, mit Apostroph vor a, o, e mitten im Wort (nǚ’ér). Logik: `displayPinyin` in `src/lib/pinyin/pinyin.ts`, in der App wie gesprochen über `Pinyin.svelte`.
- `de`: deutsche Übersetzung, eindeutig innerhalb der Stufe. Weil Lernsätze nicht vorgestellt werden, muss sie allein zum Satz führen; Hinweise in Klammern („(höflich)“, „(zur Lehrkraft)“) unterscheiden ähnliche Sätze. `lit` (optional): wörtliche Übersetzung. `note` (optional): Hinweis. Beide zeigt die Rückmeldung nach der ersten Antwort zum Satz.
- `alt` (optional): weitere richtige Wortstellungen mit denselben Wörtern, die beim Satzbauen gelten. Eine durch Komma abgetrennte Anrede am Anfang oder Ende (丽娜，再见！) gilt an beiden Enden als richtig und braucht keinen `alt`-Eintrag.
- `of`: nur bei Abwandlungen (Abschnitt „Abwandlungen“).

### Abwandlungen

Abwandlungen stehen unter `variants` einer Lektion oder eines Teils und tragen `of`: die ID des Lern- oder Übungssatzes derselben Lektion, den sie abwandeln. Eine Abwandlung wiederholt sein Muster mit anderen Wörtern oder etwas umgebaut, oder sie ist ein neuer Satz aus den Bausteinen der Lektion und früherer Lektionen. Weil sie an seiner Stelle kommen kann, auch wo er für eine Regel steht, nutzt sie dieselbe Grammatik und keine, die erst später kommt. Dazu nur Wörter, die bis zu ihrem Teil gelernt sind, mindestens zwei Wörter und wie jeder Satz eine eigene deutsche Übersetzung, sonst wäre beim Satzbau unklar, welcher Satz gemeint ist. Keine Ketten: `of` zeigt nie auf eine Abwandlung. Hat der Satz Lernwörter (neue Wörter seiner Lektion), behält die Abwandlung mindestens eins davon, sonst übt sie an seiner Stelle etwas anderes; ein Satz, der nur Neues mischt, ist ein bunter Satz.

### Bunte Sätze

Bunte Sätze stehen unter `fresh` einer Lektion oder eines Teils, ohne `of`. Sie bringen Abwechslung: frei gemischt aus allem, was man bis zum Ende ihres Teils gelernt hat, gern aus mehreren Lektionen, mit anderen Figuren, Orten und Situationen als der Teil, auch mit zwei Satzteilen oder als Frage und Antwort. Ein bunter Satz ist ein echter neuer Satz: mindestens vier Wörter und in mindestens drei Wörtern anders als jeder andere Satz des Kurses (`FRESH_DIFFERENT_MIN` in `scripts/content/fresh-rules.ts`), kein bekannter Satz mit einem getauschten Wort. Sonst gilt, was für jeden Satz gilt (Übersetzung, Zeitstellungen, nur gelernte Wörter).

Sie haben keine eigene Karte in der Lernkartei. In ihrem Teil kommen sie je einmal wie die Abwandlungen und brauchen wie diese Platz in der Richtzeit; danach treten sie beim Wiederholen an die Stelle von Lern- und Übungssätzen mit ihren Lernwörtern (`kinIndex` in `src/lib/content.ts`). Wo der Platz knapp ist, ersetzt ein bunter Satz besser eine Abwandlung, die nur ein Wort tauscht.

### Zeitangabe vor oder nach dem Subjekt

Wann etwas geschieht (早上, 明天, 今年, 八点, 星期天 …), steht vor dem Verb, direkt nach dem Subjekt oder vor ihm am Anfang des Satzteils. 我早上喝茶。 und 早上我喝茶。 sind beide richtig (HSK-Lehrplan 2025, Stufe 1, Nr. 40; Grammatikkarte h1-g39; ebenso Chinese Grammar Wiki, „Time words and word order“, und Li/Thompson, *Mandarin Chinese*, Kapitel zu Zeitangaben). Bei mehreren Zeitangaben darf auch nur die größere vorn stehen (早上我七点起床。, 每天我八点上班。); die Reihenfolge der Zeitangaben selbst bleibt (早上七点, nie 七点早上).

- Wo Zeitangabe und Subjekt so tauschen können, nimmt die App beim Satzbau und beim Tippen jede dieser Stellungen von selbst als richtig an, auch ohne Eintrag unter `alt` (`acceptedOrders` in `src/lib/lesson/time-order.ts`). Die Datei findet die Stellen (Subjekt: Pronomen, Name oder Personenwort wie 我妈妈, 王老师, 小周, 高老师; Zeit: Zeitwörter bis HSK 5 wie 年初, 小时候, 当时, Uhrzeiten, Wochentage, Daten, 每天, dazu ein folgendes 的时候; 明年春节 bleibt eine Angabe).
- Fragewörter bleiben an ihrem Platz: 你几点起床？ hat keine zweite Stellung, bei 你晚上几点睡觉？ darf nur 晚上 nach vorn.
- Passt eine gefundene Stellung im Einzelfall nicht, steht sie mit Begründung in `src/lib/lesson/order-exceptions.ts` (bisher: wenn die Uhrzeit die erfragte neue Information ist, etwa vor 你呢, oder wenn ein zweiter Satzteil mit 她 das Thema fortführt).
- Nicht verschoben werden Zeitangaben, die selbst Thema oder Subjekt sind (今天星期六, 今天很冷, 今天天气很好), Zeitspannen (一个星期) und Adverbien wie 很早.

## grammar.json

```json
{ "level": 1, "grammar": [ {
  "id": "h1-g10", "level": 1, "ref": "HSK-Lehrplan 2025, Stufe 1: Nr. 8, 48",
  "title": "Fragen mit Fragewort: 什么, 谁, 哪",
  "summary": "Ein Satz, der den Kern sagt.",
  "explain": ["Absätze auf Deutsch, Chinesisch darin wird hervorgehoben"],
  "patterns": [ { "form": "… 什么 …？", "de": "was …?" } ],
  "examples": ["h1-l05-s01"],
  "pitfalls": ["typische Fehler"],
  "reviewed": { "by": "Claude", "date": "2026-11-28" }
} ] }
```

Erklärt wird direkt auf Deutsch, ohne Englisch als Zwischensprache. Beispielsätze sind Satz-IDs und müssen spätestens in der Lektion eingeführt sein, die den Punkt einführt. Grammatik ohne Prüfvermerk zeigt die App nicht.

Verweise auf andere Lektionen stehen als Platzhalter `{lektion:<Grammatik-ID>}` im Text („kommt in Lektion {lektion:h1-g67}“); die App setzt die Nummer der Lektion ein, die den Punkt einführt (`fillLessonRefs` in `src/lib/content.ts`). Feste Nummern lässt die Inhaltsprüfung nicht durch, weil sie still falsch würden, sobald eine Lektion eingeschoben wird. Steht im Satz um den Verweis Chinesisch („尽管 …，还是 … (Lektion {lektion:h4-g96})“), muss Titel oder Muster der Karte davon etwas nennen oder ihre Titel-Zeichen im Satz stehen; so fällt eine vertippte ID auf, die still auf eine fremde Karte zeigt.

Nach jeder Erklärung baut man gleich Sätze mit genau dieser Regel, bevor die nächste kommt. Dafür stehen unter `examples` mindestens zwei Lernsätze (`sentences`) der Lektion, die den Punkt einführt. Ist ein Lernsatz Beispiel mehrerer Punkte derselben Lektion, gehört er zum letzten davon, damit keine Regel vor ihrer Erklärung gebaut wird (`sentencesByGrammar` in `src/lib/content.ts`, genutzt von Prüfung und Ablauf). Kultur-Einschübe zählen dabei wie Grammatik.

**Kultur-Einschübe** (etwa wie chinesische Namen aufgebaut sind) stehen in derselben Form in `grammar.json`, mit einem Titel, der mit „Kultur:“ beginnt. Die App zeigt den Titel ohne die Vorsilbe, und die Karte sieht auf einen Blick anders aus als Lernstoff (`GrammarText.svelte`).

Die meisten sind Karten zum Lesen (`isReadingCard` in `src/lib/content.ts`), ohne Beispielsätze (`examples` leer). Sie stehen unter `grammar` des Teils, in dem ihr Thema ohnehin dran ist, an der Stelle einer Grammatikkarte. Unter „Üben“ → Kultur (`src/views/Kultur.svelte`) kann man sie nachlesen, sobald man ihren Teil geschafft hat; Kultur-Karten ohne Lektion gibt es nicht. Danach wird nichts dazu gebaut, und sie werden nicht abgefragt. Sie zählen nicht als neue Regel des Teils, brauchen keine eigenen Lernsätze und haben keine Runde unter „Üben“ → Grammatik.

- Höchstens drei Absätze (`READING_EXPLAIN_MAX` in `scripts/content/course-rules.ts`), dazu ein paar Wörter (`patterns`, „Wörter dazu“) und höchstens einen Tipp.
- Chinesisches, das noch nicht gelernt ist, bekommt Pinyin in Klammern.
- Fakten werden an Quellen belegt (im Pull Request), Klischees vermieden.
- Ein Kultur-Einschub mit Beispielsätzen (bisher nur die Namen, `h1-g80`) läuft wie ein Grammatikpunkt: Danach baut man seine Lernsätze.

| Karte | Lektion (Teil) | Thema |
| --- | --- | --- |
| `h1-g80` So funktionieren chinesische Namen | 5 Wie heißt du? (7) | Familienname vorn, häufige Familiennamen, chinesische Namen der Figuren; mit Lernsätzen |
| `h1-g83` Wie man Menschen anredet | 6 Freut mich! (4) | Beruf statt „Herr/Frau“, 你 und 您, 叔叔 und 阿姨, 老王 und 小王 |
| `h1-g84` Glückszahlen | 9 Zahlen bis zehn (3) | 8 und 4 nach dem Klang, dazu 6 und 9 |
| `h1-g85` Gemeinsam essen | 24 Lecker! (4) | Gerichte teilen, wer einlädt, bezahlt; Stäbchen nicht in den Reis stecken |
| `h1-g86` Bezahlen mit dem Handy | 31 Was kostet das? (4) | QR-Code, Bargeld bleibt gültig, roter Umschlag im Chat |
| `h1-g87` Auf Lob antworten | 32 Kleidung (5) | 哪里哪里 und 你过奖了, heute oft einfach 谢谢 |
| `h1-g88` Einladen und höflich absagen | 43 Lass uns … (8) | Einladung zum Bleiben als Abschiedsformel, Absage mit Grund, 不好意思 |

**Gegenüberstellungen** (etwa 不 oder 没 in HSK 1, 了 oder 过 in HSK 2, 把 oder 被 in HSK 3) stellen ähnliche Sätze zu Grammatik nebeneinander, die Lernende leicht verwechseln. Sie stehen in `grammar.json` mit einem Titel, der mit „Gegenüberstellung:“ beginnt, und dem Feld `contrast` (Typen in `src/lib/content.ts`, Übungen in `src/lib/lesson/contrast.ts`):

```json
"contrast": {
  "sides": [{ "label": "把", "text": "Vorn steht, wer handelt.", "sentence": "h3-l14-s05" }, …],
  "choose": [{ "situation": "Du suchst dein Handy. Dein kleiner Bruder hat es mitgenommen.", "answer": "h3-l14-s06", "wrong": ["h3-l14-s07"], "why": "…" }],
  "reshape": [{ "from": "h3-l14-s05", "to": "h3-l14-s06", "task": "Sag es mit 被." }]
}
```

- `sides`: zwei bis vier Seiten, je ein Satz mit kurzer Erklärung. Die Karte markiert, was die Sätze unterscheidet; `examples` bleibt leer, `patterns` darf leer sein, höchstens zwei Absätze `explain`.
- `choose` („Welcher Satz passt?“): eine Lage nur auf Deutsch, der passende Satz und ein oder zwei andere. Alle Sätze sind richtiges Chinesisch und haben verschiedene Übersetzungen; der falsche passt nur nicht zur Lage. `why` erklärt nach der Antwort, warum.
- `reshape` („Umformen“, freiwillig): Ausgangs- und Zielsatz, gebaut aus Bausteinen wie beim Satzbau. Die Wörter, die nur der Ausgangssatz hat (把), liegen als Falle mit da. Nur Paare, die in beiden Fassungen natürlich klingen.
- Alle Sätze sind bis zum Teil der Karte eingeführt (in früheren Lektionen oder in diesem Teil). Die Karte steht unter `grammar` des Teils, wenn beide Seiten bekannt sind, und zählt nicht als neue Regel.
- Nach der Karte kommen alle ihre Übungen; danach kehren sie wieder im Training, im Test der Einheit, in der Meisterprüfung (je höchstens zwei) und unter „Üben“ → Grammatik in der eigenen Liste „Gegenüberstellungen“. Momo erklärt beim ersten Mal (`gegenueber`, `umformen`).
- Ausprobieren: `npm run dev:teststufe`, zweite Einheit der Teststufe HSK 3 (`scripts/teststufe/hsk3/`) mit „把 oder 被?“.

**Nachschlagen und üben** (`src/lib/grammar.ts`): Unter „Üben“ → Grammatik stehen alle Punkte, deren erklärender Teil geschafft ist, im Lehrplan alle. Eine Runde zu einem Punkt (`planForGrammar` in `src/lib/lesson/setup.ts`, `planGrammar` in `src/lib/lesson/plan.ts`) nimmt seine `examples` und seine Sätze aus `grammar-practice.json`, soweit man sie im Lernpfad schon hatte und sie aus mindestens zwei Wörtern bestehen, höchstens sechs je Runde, dazu deren Lücken (`drills`). Keine Wortabfragen und keine Sprechübungen. Die Inhaltsprüfung plant für jeden Punkt die Runde gleich nach dem Teil, der ihn erklärt, und mit dem ganzen Pfad geschafft (`scripts/content/plan-rules.ts`): Sie darf nicht leer sein und hält die Regeln für Satzbau in den Runden ein.

**Pinyin in den Texten.** Mit eingeschalteter Pinyin-Anzeige steht über dem Chinesischen in Titel, Kurzfassung, Erklärung, Mustern und Stolperfallen Pinyin (`src/lib/zh-text.ts`). Es kommt der Reihe nach aus:

1. Pinyin in Klammern direkt hinter der Stelle: „关系 (guānxi)“. Mit Pinyin über den Zeichen blendet die App die Klammer aus. Geschrieben wird es wie in Lehrbüchern und Wörterbüchern: Silben eines Wortes zusammen (gāokǎo, píng’ān, Chángchéng, nach GB/T 16159), Töne in der Grundform (哪有 nǎ yǒu), nur 一 und 不 dürfen wie gesprochen stehen (yìqǐ, bú shì). Die gesprochene Form zeigt die App über den Zeichen, orange markiert; in der Klammer wäre eine Tonänderung nicht als solche erkennbar. Die Inhaltsprüfung gleicht jede Klammer mit den Zeichen davor ab (`scripts/content/paren-pinyin-rules.ts`); Wörter der Listen, die in einer Klammer getrennt stehen dürfen, stehen mit Grund in `scripts/content/paren-pinyin-apart.json`. Als Lesung zählt nur reines Pinyin mit Tonzeichen und genau einer Silbe je Zeichen (Erhua-r bei 儿: „哪儿 (nǎr)“); „们 (men, neutraler Ton)“ bleibt Text und wird angezeigt. Ausnahme: eine einzelne Silbe ohne Tonzeichen hinter genau einem Zeichen ist dessen leichter Ton, etwa „Verb + 过 (guo)“ oder „了 (le)“; das Zeichen muss diese Lesung haben.
2. Ein Satz des Kurses mit denselben Zeichen: Pinyin wie beim Satz.
3. Wörter der geprüften Listen: möglichst wenige Wörter, bei Gleichstand Wörter des Kurses (HSK-Listen bis zur Stufe des Punkts und Zusatzwörter), sonst die übrigen HSK-Listen. Wie bei Sätzen wie gesprochen: Töne von 一 und 不, leichtes 个 und 3.-Ton-Sandhi bis zum nächsten Satzzeichen (in Ketten jeder 3. Ton außer dem letzten), Tonregeln orange.

Lässt sich das Pinyin nicht eindeutig bestimmen (ein Zeichen steht in keiner Liste, ein Wort hat mehrere Lesungen, bei 一点 hängt der Ton von der Bedeutung ab), ist das ein Fehler der Inhaltsprüfung; Abhilfe ist Pinyin in Klammern dahinter. Ausgenommen ist 儿 allein: Gemeint ist das Zeichen als Endung (Erhua), es bleibt ohne Pinyin.

## grammar-practice.json

Weitere Übungssätze je Grammatikpunkt. Die `examples` in `grammar.json` stammen aus dem Teil, der den Punkt erklärt; später im Pfad kommen viele Sätze, die denselben Punkt wieder nutzen. Diese Datei ordnet sie den Punkten zu (Typen `GrammarPracticeFile` in `src/lib/content.ts`):

```json
{
  "level": 1,
  "practice": [
    { "grammar": "h1-g05", "sentences": ["h1-l03-s09", "h1-l03-s10"], "reviewed": { "by": "Claude", "date": "2026-12-01" } }
  ]
}
```

- Jeder Eintrag nennt einen Grammatikpunkt und seine weiteren Sätze, jeder Punkt höchstens einmal. Der Satz muss den Punkt wirklich üben (bei 呢 etwa „und du?“ oder „wo ist …?“ oder „gerade“, bei 了 Änderung oder Abschluss); Zweifelsfälle bleiben weg. Das ist eine sprachliche Entscheidung und steht im Prüfvermerk des Eintrags.
- Die Sätze kommen nicht vor dem Teil, der den Punkt erklärt, stehen nicht schon unter seinen `examples` und bestehen aus mindestens zwei Wörtern.
- In eine Runde kommen nur Sätze aus Teilen, die man schon geschafft hat (`learnedContent` in `src/lib/grammar.ts`), damit sie keine unbekannten Wörter mitbringen.
- Auch der Lernpfad nutzt die Zuordnung für Abwechslung: Teile neuer Lektionen bringen Sätze zu Regeln früherer Lektionen mit, „Wiederholen“ einer Lektion Sätze zu ihren Regeln aus anderen, schon geschafften Lektionen.

## word-parts.json

Auf der Karte „Neues Wort“ schreibt sich jedes Zeichen beim Erscheinen selbst und geht in die Druckschrift über (`src/lib/ink-fit.ts`). Bei Wörtern aus mehreren Zeichen steht darunter klein, was jeder Teil im Wort bedeutet. Das schlägt die Brücke zu „Wörtlich: …“ in der Rückmeldung und hilft beim Merken (电脑 Strom + Gehirn).

```json
{ "level": 1, "reviewed": { "by": "Claude", "date": "2026-11-30" },
  "words": {
    "你好|ni3 hao3": [["你", "du"], ["好", "gut"]],
    "出租车|chu1 zu1 che1": [["出租", "vermieten"], ["车", "Wagen"]],
    "一点儿|yi4 dian3 r5": [["一", "eins"], ["点", "Punkt"], ["儿", "(r-Endung)"]] } }
```

- `words`: Wortschlüssel → Teile in Wortfolge, je Teil `[Zeichen, Bedeutung]`. Zusammen ergeben die Teile genau die Zeichen des Wortes. Ein Teil ist meist ein Zeichen, kann aber ein Teilwort sein, das man als Ganzes kennt (出租 vermieten, 朋友 Freund, 星期 Woche).
- Die Bedeutung sagt, was der Teil in diesem Wort bedeutet, kurz (höchstens 18 Zeichen, passt unter ein Kästchen), ohne chinesische Zeichen. Reine Funktion steht ganz in Klammern und erscheint kursiv: `(Mehrzahl)` (们), `(Zählwort)` (个), `(Nachsilbe)` (子 in 桌子), `(r-Endung)` (儿 in 哪儿), `(Vorsilbe)` (老 in 老师).
- Nur Wörter, bei denen die Zerlegung hilft und nicht in die Irre führt. Undurchsichtige Wörter (对不起, 什么, 知道) und Verdopplungen (哥哥, 妈妈) bleiben ohne Eintrag.
- `npm run check:content` prüft Form und Prüfvermerk (`scripts/content/parts-rules.ts`). Ob eine Bedeutung stimmt, prüft der Mensch.

## erschliessen.json

Ab HSK 3 bestehen viele neue Wörter nur aus Zeichen, die man schon kennt (病 aus 生病 und 人 ergibt 病人). Bevor die Karte „Neues Wort“ so ein Wort vorstellt, fragt die Lektion „Was heißt wohl dieses Wort?“ mit vier Bedeutungen zur Wahl (`src/lib/lesson/infer.ts`, Anzeige `src/components/lesson/InferWord.svelte`). „Tipp“ zeigt, was die Zeichen im Wort bedeuten (`word-parts.json`), die Rückmeldung danach Wort, Bedeutung und Teile. Geraten wird vor dem Lernen: Die Frage zählt nicht als Antwort und nicht zur Richtzeit, ein Fehler kommt nicht wieder. Ist das Wort schon in der Lernkartei (Lektion wiederholt), entfällt sie.

```json
{ "level": 3, "reviewed": { "by": "Claude", "date": "2026-12-14" },
  "words": {
    "病人|bing4 ren2": { "wrong": ["家人|jia1 ren2", "工人|gong1 ren2", "看病|kan4 bing4"] },
    "可爱|ke3 ai4": { "de": "liebenswert; süß", "wrong": ["可能|ke3 neng2", "爱好|ai4 hao4", "可惜|ke3 xi1"] } } }
```

- `words`: Wortschlüssel → Aufgabe. Nur neue Wörter der Stufe aus mehreren Zeichen, bei denen jedes Zeichen schon in einem früheren Wort mit seiner Bedeutung vorkam (nicht nur in Namen oder Lautschreibungen wie 沙发) und sich das Wort daraus wirklich erschließen lässt.
- `wrong`: genau drei andere Wörter (HSK-Listen oder Zusatzwörter ohne Namen), deren erste Bedeutung als falsche Antwort dasteht. Mindestens eins teilt ein Zeichen mit dem Wort, damit man auf die Zeichen schauen muss (病人: 家人, 工人, 看病); wo es passende Wörter gibt, alle drei, denn ein Ablenker ohne gemeinsames Zeichen lässt sich ohne Nachdenken streichen. Keins mit gleicher Bedeutung, keins, das dieselbe Lektion erst danach vorstellt, keine Bedeutung, die ebenso gut aus den Zeichen folgen könnte.
- `de` (wahlweise): die Bedeutung als Antwort, wenn nicht die erste der Wortliste die ist, die sich aus den Zeichen ergibt (可爱 „liebenswert; süß“). Nur Bedeutungen aus der Wortliste.
- `npm run check:content` prüft all das außer der letzten Bedingung von `wrong` (`scripts/content/infer-rules.ts`); ob sich ein Wort erschließen lässt, prüft der Mensch.

## word-meanings.json

Die HSK-Listen kommen unverändert aus Momozì, und dort heißen manche Wörter einer Gruppe gleich: 对不起 und 不好意思 beide „Entschuldigung!“, 能 und 可以 beide „können; dürfen“. Die App zeigt in Antworten, Paaren und Abfragen die erste Bedeutung; die muss sie unterscheiden. Dafür ersetzt je Stufe eine Datei die Bedeutung dieser Wörter, beim Laden der Listen (`src/lib/data.ts`, `src/lib/word-meanings.ts`), also in der ganzen App gleich.

```json
{ "level": 1, "reviewed": { "by": "Claude", "date": "2026-12-10" },
  "meanings": {
    "对不起|dui4 bu5 qi3": { "m": "Es tut mir leid!; Entschuldigung!", "was": "Entschuldigung!; es tut mir leid" } } }
```

- Schlüssel wie in der HSK-Liste der Stufe (Zeichen|Pinyin), `was` die Bedeutung aus der Liste. Ändert ein neuer Import sie, wirkt die Schärfung nicht mehr, und die Prüfung meldet sie zum Nachsehen.
- Die Schärfung behält einen Begriff der alten Bedeutung, mit Zusatz in Klammern oder in anderer Reihenfolge („Es tut mir leid!; Entschuldigung!“). So gelten die Wörter weiter als gleichbedeutend und werden nie Ablenker füreinander. Beim Tippen nach der Bedeutung zählt ein anderes Wort derselben Gruppe (andere Zeile in word-usage.json) nicht als richtige Alternative: Den Unterschied lehrt der Kurs ja gerade.
- `npm run check:content` prüft das (`scripts/content/meaning-rules.ts`), und `usage-rules.ts` verlangt, dass Wörter verschiedener Zeilen einer Gruppe verschiedene erste Bedeutungen haben.

## word-usage.json

Viele Wörter teilen sich auf Deutsch eine Bedeutung, werden aber verschieden gebraucht: 对不起 und 不好意思 heißen beide „Entschuldigung“, 会, 能 und 可以 „können“, 二 und 两 „zwei“. Und bei Floskeln und Antwortwörtern (没事, 不客气) sagt die Übersetzung allein wenig darüber, wann man sie sagt. Dafür gibt es je Stufe eine Datei mit dem Gebrauch (Typen und Anzeige-Logik: `src/lib/word-usage.ts`).

```json
{ "level": 1, "reviewed": { "by": "Claude", "date": "2026-12-06" },
  "usage": { "谢谢|xie4 xie5": "„Danke“. Wem man dankt, steht dahinter: 谢谢你, 谢谢老师." },
  "groups": [ {
    "id": "entschuldigung", "de": "Entschuldigung",
    "lines": [
      { "words": ["对不起|dui4 bu5 qi3"], "text": "„Es tut mir leid“: eine echte Entschuldigung, wenn man etwas falsch gemacht …",
        "cue": "echter Fehler, es tut dir leid" },
      { "words": ["不好意思|bu4 hao3 yi4 si5"], "text": "Ein leichtes „sorry“: jemanden ansprechen oder kurz stören …",
        "cue": "Ansprechen, Stören, Kleinigkeiten" } ],
    "tip": "Im Zweifel: bei Kleinigkeiten 不好意思, wenn es dir wirklich leidtut 对不起.",
    "quiz": [ { "text": "Im vollen Bus willst du dich an jemandem vorbeischieben.", "answer": "不好意思|bu4 hao3 yi4 si5", "wrong": ["对不起|dui4 bu5 qi3"] } ] } ],
  "distinct": [ { "words": ["早上|zao3 shang5", "明天|ming2 tian1"], "why": "Deutsches Wort mit zwei Bedeutungen: „der Morgen“ und „morgen“." } ] }
```

- `usage`: Gebrauchszeile eines Wortes ohne Gruppe (Wortschlüssel → Text). Wann und wie man es sagt, kurz, mit Beispiel, wo es hilft.
- `groups`: Wörter mit gleicher oder fast gleicher deutscher Bedeutung, aber anderem Gebrauch. `de` ist die gemeinsame deutsche Bedeutung (höchstens 28 Zeichen). Jede Zeile (`lines`, 2 bis 4) gilt für ein Wort oder für mehrere, die sich gleich verhalten (这个/那个/哪个), und ist deren Gebrauchszeile. `cue` ist der Kurzhinweis dazu (höchstens 40 Zeichen, ohne chinesische Zeichen, ohne Punkt, in der Gruppe nicht doppelt): Er steht auf den Übungskarten unter der Bedeutung, auch dort, wo die Bedeutung die Frage ist, damit man weiß, welches Wort der Gruppe gemeint ist, aber nur, sobald man ein Wort einer anderen Zeile der Gruppe kennt. `tip` (optional): eine Faustregel. `quiz` (optional): Alltagslagen auf Deutsch mit dem Wort, das besser passt (`answer`), und Wörtern der Gruppe, die dort nicht passen (`wrong`). Eine Lage muss eindeutig sein: Passt ein Wort der Gruppe auch, steht es nicht unter `wrong`. Ein Wort steht entweder unter `usage` oder in Gruppen, kann aber in mehreren Gruppen stehen (想 bei „möchten“ und bei „denken“). `later` (optional, nur in Zeilen mit mehreren Wörtern): Zusatz für ein Wort, das erst später zu einem früheren in die Zeile kommt (要 aus HSK 1, 需要 aus HSK 3). Er erscheint erst, wenn alle Wörter der Zeile drankamen, und steht dann hinter `text` (zusammen höchstens 150 Zeichen); `text` muss man schon beim ersten Wort der Zeile lesen können. Einschübe zeigen von einer Zeile nur die Wörter, die man schon kennt.
- `examples`: deutsche Übersetzung jedes ganzen Beispielsatzes in den Gebrauchszeilen (Satz genau wie im Text, mit 。？！ am Ende → Deutsch, höchstens 90 Zeichen). Der Kasten „Gebrauch“ der Karte „Neues Wort“ und sein Fenster zeigen sie leise unter dem Satz. Ein einzelnes Wort mit Satzzeichen (好！) braucht keine, die Zeile erklärt es.
- `distinct`: Wörter, die sich in den Wortlisten eine deutsche Bedeutung teilen, ohne dass man sie im Chinesischen verwechselt (deutsche Wörter mit zwei Bedeutungen wie „morgen“, Nebenbedeutungen, die die Stufe nicht übt), mit Begründung. Nur für die Prüfung.
- `senses` (optional): Bedeutungen von Wörtern mit mehreren Funktionen (在, 了, 吧, 把 …) für die Beispielsätze, Wortschlüssel → Liste: `{ "de": "gerade dabei sein", "grammar": "h1-g70" }`. `de` ist eine kurze Überschrift (höchstens 40 Zeichen, Chinesisch darin mit eindeutigem Pinyin), `grammar` die Regel, die die Bedeutung erklärt; ihre Beispiele und Übungssätze mit dem Wort sind die Beispielsätze. Zeigen die Sätze einer Regel mehr als diese Bedeutung (对 „richtig“ und „zu jemandem“), nennt `sentences` die passenden Satz-IDs; dann gelten nur diese. Ein Wort steht in der Datei seiner HSK-Stufe, auch wenn eine Bedeutung erst später kommt (在 mit 放在 aus HSK 3).

Den Kurzhinweis (`src/components/UsageCue.svelte`) zeigen alle Karten, die die Bedeutung eines Gruppenworts zeigen: unter „Zeichen üben“ Neues Wort, Schreiben, Bedeutung, Pinyin und Töne, im Lernpfad Wort wählen, Wort tippen und Sprechen. Er erscheint nur für Gruppen, in denen man ein Wort einer anderen Zeile schon kennt (im Lernpfad geschafft oder im Kurs früher dran); sonst gäbe es nichts zu verwechseln. Steht ein Wort in mehreren solchen Gruppen (想), stehen seine Hinweise mit „·“ hintereinander. Im Lernpfad zeigt die Karte „Neues Wort“ die erste Gebrauchszeile in einem abgesetzten Kasten „Gebrauch“, weitere Zeilen im kleinen Fenster „Mehr zum Gebrauch ›“ und unter „Zeichen üben“ („Gebrauch“, „Nicht verwechseln“, `src/components/UsageNotes.svelte`). Kommt im Lernpfad ein Wort einer Gruppe, deren früheres Wort man schon kennt, folgt nach den neuen Wörtern des Teils ein kurzer Einschub „Unterschied“ (`src/components/lesson/UsageCompare.svelte`): die Wörter der Gruppe mit ihren Zeilen, die Faustregel und bis zu drei Fragen „Was passt besser?“ aus `quiz`. Er zählt weder als Antwort noch zur Richtzeit des Teils, und je Teil und Gruppe kommt höchstens einer.

**Beispielsätze** (`src/lib/word-examples.ts`, `src/components/WordExamples.svelte`): Unter „Zeichen üben“ zeigen das Fenster der Karte „Neues Wort“ und die Wortseite zu jedem Wort Lernsätze, in denen es steht; neue Sätze gibt es dafür nicht. Gewöhnliche Wörter bekommen Sätze mit möglichst verschiedenen Partnern (去医院, 在医院工作), Namen und Fürwörter zählen nicht. Wörter mit `senses` bekommen je Bedeutung einen nummerierten Block in der Folge, in der der Pfad ihre Sätze bringt; Bedeutungen, deren Regel man noch nicht hatte, bleiben weg, solange man schon eine hatte. Vorrang haben Sätze, die man im Lernpfad schon hatte, dann kurze (bis 18 Zeichen) und frühe. Das Fenster bleibt klein (drei Sätze, je Bedeutung einer) und verweist auf die Wortseite; dort stehen zwei je Bedeutung mit „Regel ›“ zur Grammatikkarte, bei gewöhnlichen Wörtern „Mehr Beispiele“. Der Knopf auf der Karte heißt je nach Inhalt „Beispiele“, „Nicht verwechseln“ oder beides. In Runden aus dem Lernpfad fehlt der Verweis, weil sie nicht gespeichert werden.

`npm run check:content` prüft (`scripts/content/usage-rules.ts`):

- Form und Prüfvermerk; alle Wörter stammen aus den Listen und werden im Lernpfad bis zu dieser Stufe eingeführt.
- Jede Zeile einer Gruppe hat einen Kurzhinweis (`cue`), der sie von den anderen Zeilen unterscheidet.
- Jeder ganze Beispielsatz einer Gebrauchszeile hat eine Übersetzung unter `examples`, und jede Übersetzung gehört zu einem Satz, der noch in einer Zeile steht.
- Texte kurz und deutsch (Zeile 150, Lage 120 Zeichen); Antworten der Fragen aus der Gruppe, nicht doppelt, mindestens ein falsches Wort; jede Frage kommt in mindestens einem Einschub dran.
- Chinesisch in Zeilen, Faustregeln und Lagen hat eindeutiges Pinyin wie in den Grammatiktexten und nutzt nur Wörter, die man dort kennt, wo der Text erscheint (`later` dort, wo das letzte Wort seiner Zeile drankommt).
- Vollständigkeit: Zwei Wörter des Pfads der Stufe, die sich eine deutsche Bedeutung teilen (`sameMeaning`, dieselbe Regel, nach der sie nie als Ablenker füreinander dienen), stehen in einer gemeinsamen Gruppe oder zusammen unter `distinct`. Beim Bau einer neuen Stufe meldet die Prüfung so jedes Paar, das einen Hinweis braucht.

`scripts/content/sense-rules.ts` prüft `senses`: Wort in der Datei seiner Stufe, mindestens zwei Bedeutungen, Überschrift kurz und nicht doppelt, die Regel gibt es, eigene Sätze gibt es und enthalten das Wort, die Regel hat mindestens einen Satz mit dem Wort.

Ob Gebrauch und Lagen stimmen, prüft der Mensch; echte Zweifelsfälle gehen an die Kursleitung.

## word-examples.json

Je Wort ein kurzer Beispielsatz für die Karte „Neues Wort“ im Lernpfad (Typen: `src/lib/word-examples.ts`, Anzeige: `src/components/lesson/WordIntro.svelte`, Prüfung: `scripts/content/example-rules.ts`). Der Satz zur obersten Bedeutung steht im Kasten unter der Bedeutung („Beispiel“, oder unter der Gebrauchszeile im Kasten „Gebrauch“, wenn diese keinen eigenen Satz hat), mit Pinyin wie die Sätze der Gebrauchszeilen und der Übersetzung leise darunter. Hat ein Wort deutlich verschiedene Bedeutungen, die man auf der Stufe braucht (爱 „lieben“ und „gern tun“, 会 „können“ und „werden“), zeigen bis zu zwei weitere Sätze sie mit ihrer Bedeutung beim Aufklappen von „Weitere Bedeutungen“, vor den übrigen Bedeutungen aus der Liste. Die Sätze sind nicht vertont.

```json
{ "level": 1, "reviewed": { "by": "Claude", "date": "2026-12-26" },
  "examples": {
    "爱|ai4": [
      { "zh": "我爱我的家。", "de": "Ich liebe meine Familie.", "words": ["我|wo3", "爱|ai4", "我|wo3", "的|de5", "家|jia1"] },
      { "sense": "gern (etwas tun)", "zh": "他爱喝茶。", "de": "Er trinkt gern Tee.", "words": ["他|ta1", "爱|ai4", "喝|he1", "茶|cha2"] } ] } }
```

- Ein Wort steht in der Datei der Stufe, deren Lernpfad es einführt (vorgezogene Wörter also bei der Lektion, die sie bringt). Namen bekommen keine Sätze.
- Der erste Satz (ohne `sense`) zeigt die oberste Bedeutung, höchstens zwei weitere mit `sense` (kurze Bedeutung auf Deutsch, höchstens 40 Zeichen, ohne chinesische Zeichen). Hat die erste Gebrauchszeile des Wortes schon einen übersetzten Satz, gibt es hier nur Sätze mit `sense`.
- Beim Aufklappen nennt die Karte auch die ersten zwei weiteren Bedeutungen der Wortliste (`x`), oft mit Kurzbeispiel: „frei haben (我今天休息 = ich habe heute frei)“. Zeigt ein Satz eine davon, heißt sein `sense` wie dort ohne Kurzbeispiel („frei haben“): Dann ersetzt der Satz den Eintrag, statt ihn zu wiederholen. Die Prüfung merkt es am Kurzbeispiel im Satz und an Bedeutungen, die Wort für Wort mit der anderen anfangen („da sein“ zu „da sein, am Leben sein“).
- `zh`: höchstens 24 Zeichen, nur Schriftzeichen und chinesische Satzzeichen, am Ende 。？！. `de`: ganzer Satz, höchstens 90 Zeichen. `words`: die Zerlegung wie bei den Lernsätzen; sie legt die Lesung fest (还 hái oder huán), die Töne von 一, 不, 个 und den 3.-Ton-Sandhi rechnet die App wie in den Grammatiktexten (`src/lib/zh-text.ts`).
- Der Satz nutzt nur Wörter, die man an der Karte schon kennt: Der Lernpfad führt sie vor dem Wort ein, auch in derselben Lektion. Wörter, deren Karten erst danach kommen, auch in derselben Lektion, nicht: Den Satz soll man verstehen, sobald das Wort neu ist. Nur wo sich ein Wort ohne das Wort der nächsten Karte gar nicht zeigen lässt (哪 ohne 国, 几 ohne 岁), darf der Satz dieses eine Wort enthalten und nennt es in `ahead` (`"ahead": ["国|guo2"]`); die nächste Karte muss in derselben Lektion liegen. Er gleicht keinem Satz dieser Lektion: Die Karte soll die Übungen danach nicht vorwegnehmen. Kein Satz steht zweimal in der Datei.
- Vollständigkeit: Jedes Wort, das der Pfad der Stufe einführt, hat einen Satz zur obersten Bedeutung, hier oder in seiner ersten Gebrauchszeile. Ausgenommen sind Namen und die allerersten Wörter des Pfads, solange man mit der eigenen Karte weniger als zehn Wörter kennt (dort ist jeder mögliche Satz ein Gruß aus Lektion 1).

`npm run check:content` prüft all das (`scripts/content/example-rules.ts`). Ob ein Satz natürlich ist und die Bedeutung zeigt, prüft der Mensch.

## recap.json

Wer die letzte Lektion einer Einheit schafft (der Abschlusstest zählt dabei nicht mit), sieht Momo das Zeichen der Einheit mit dem Pinsel schreiben und ihr Siegel stempeln (`src/lib/momo/brush.ts`, `src/components/momo/UnitBrush.svelte`). Danach folgt „Das kannst du jetzt“: 3–4 Dinge, die man nach der Einheit kann, jedes mit einem Satz zum Anhören, und wie viele Wörter und Zeichen die Einheit neu gebracht hat (`src/lib/recap.ts`). Die Siegel aller Einheiten stehen im Fenster der HSK-Stufe (`unitsDone` in `src/lib/progress.ts`), bewusst still, ohne Belohnung oder Vergleich mit anderen.

```json
{ "level": 1, "reviewed": { "by": "Claude", "date": "2026-12-01" },
  "units": [
    { "unit": "h1-u05", "hanzi": "时", "pinyin": "shi2", "meaning": "Zeit", "from": "时间|shi2 jian1",
      "can": [
        { "text": "die Uhrzeit sagen", "sentence": "h1-l25-s03" },
        { "text": "nach Datum und Wochentag fragen", "sentence": "h1-l26-s01" },
        { "text": "fragen, wann jemand Zeit hat", "sentence": "h1-l27-s12" } ] } ] }
```

- `hanzi`: ein Zeichen, das die Einheit zusammenfasst, mit Strichdaten (`hanzi-writer-data`). Es muss kein eigenes Wort sein (时 steckt in 时间, 时候, 小时), aber in `from` stecken: einem Wort, das bis zum Ende der Einheit eingeführt ist. `pinyin` ist die Silbe dieses Zeichens in `from` (Zahlenton), `meaning` eine kurze deutsche Bedeutung (höchstens 32 Zeichen) ohne chinesische Zeichen.
- `can`: 3 bis 4 Punkte. `text` setzt „Das kannst du jetzt“ fort, kurz (höchstens 60 Zeichen), ohne Satzzeichen am Ende und ohne chinesische Zeichen; `sentence` ist ein Lern- oder Übungssatz (`sentences` oder `practice`) einer Lektion dieser Einheit, jeder Satz nur einmal. Damit sind die Beispiele geprüft und vertont.
- Einheiten ohne Eintrag zeigen nach ihrer letzten Lektion eine einfache Abschlussseite; die Inhaltsprüfung nennt sie als Hinweis.
- `npm run check:content` prüft das alles samt Prüfvermerk (`scripts/content/recap-rules.ts`). Ob Zeichen und Punkte die Einheit gut zusammenfassen, prüft der Mensch.

## extra-words.json

```json
{ "reviewed": { "by": "Claude", "date": "2026-11-28" },
  "words": [ { "s": "保罗", "n": "Bao3 luo2", "m": "Paul (Vorname)", "k": "name" } ] }
```

Gleiche Form wie die HSK-Wörter (`s`, `n`, `m`, optional `x`, `a`), damit die App sie wie Wörter behandelt, dazu die Art `k`: `name` (Personen), `ort` (Länder, Städte, Kontinente außerhalb der HSK-Listen), `sprache` oder `wort` (alles andere). Ein Zusatzwort darf kein HSK-Wort doppeln. Bedeutungen werden wie bei den HSK-Wörtern direkt auf Deutsch geschrieben und gegengeprüft. Ohne Prüfvermerk lädt die App die Datei nicht.

## Zusatzwortschatz

Die HSK-Stufen bestimmen Reihenfolge und Umfang. Manche Szenen brauchen trotzdem Wörter, die erst in einer höheren Stufe oder in keiner HSK-Liste stehen (Unterrichtssprache, Länder und Sprachen, häufige Alltagswörter). Dafür gilt:

- Zuerst mit den Wörtern der Stufe umformulieren. Geht das nicht natürlich, ein Wort aus der niedrigsten passenden Stufe vorziehen; Wörter außerhalb der HSK-Listen nur für Namen, Länder und Sprachen oder eine klare Alltagslücke.
- Nur Wörter vorziehen, keine Grammatik: Ein vorgezogenes Wort muss im Satzbau der Stufe funktionieren (一起 in HSK 1 ja, 还是 für Oder-Fragen nein, weil das HSK-2-Grammatik ist). Ausnahme ist eine feste Wendung mit kurzer Erklärung.
- Grenzen, von der Inhaltsprüfung kontrolliert: Vorgezogene HSK-Wörter und Zusatzwörter der Art `wort` höchstens 10 % der Wortliste je Stufe (HSK 1: 30) und höchstens 3 je Lektion. Länder, Städte und Sprachen (`ort`, `sprache`) höchstens 20 je Stufe. Namen ohne Grenze.
- Ausnahmen von der Grenze je Lektion (bis 5) stehen mit Grund in `scripts/content/extra-exceptions.json`. Ausnahmen und höhere Grenzen gibt der Nutzer frei, weil sie die Prüfung lockern.
- Ein vorgezogenes Wort gilt ab seiner Lektion als bekannt und wird in seiner eigenen Stufe nicht noch einmal eingeführt. Die App zeigt beim neuen Wort die eigentliche Stufe mit „vorgezogen“ (HSK 2 · vorgezogen), sonst „Zusatzwort“.
- Namen (`k: name`) stellt die App beim ersten Vorkommen vor, fragt sie aber nie als eigenes Wort ab (auch nicht als Ablenker oder in „Finde die Paare“); geübt werden sie nur in Sätzen.
- Aufnahmen: Alle HSK-Wörter haben schon eine; neue Zusatzwörter brauchen eine eigene in der Audiodatenbank.

## toene.json

Die Töne werden im Tab „Üben“ unter „Töne“ erklärt und geübt (`src/views/tones/`). In den Lektionen stehen nur die konkreten Regeln am Beispiel der Wörter, die gerade dran sind (etwa warum 你好 ní hǎo klingt).

Der Bereich hat zwei Reiter wie „Pinyin“: **Etappen** (`#/toene`), ein kurzer Pfad aus `units` (Zeichnung `src/components/StagePath.svelte`), und **Übersicht** (`#/toene/uebersicht`), alles auf einer Seite zum Nachschlagen. Eine Etappe zeigt ihren Teil und übt ihn dann in einer Runde (`#/toene-ueben?etappe=…`, Rechenlogik `src/lib/tones/tone-stages.ts`). Runden (`drill`): `tones` einzelne Töne, `contrast` ein Wort eines Wortpaars hören und wählen, `pairs` Tonpaare, mit `pool` nur ein Teil (`neutral` leichte zweite Silbe, `sandhi` geschrieben zwei 3. Töne, `bu-yi` Wörter mit 不 oder 一 vorn), `marks` „Wo steht das Tonzeichen?“.

```json
{ "reviewed": { "by": "Claude", "date": "2026-11-28" },
  "intro": ["Im Chinesischen trägt jede Silbe …"],
  "units": [ { "id": "aenderungen", "title": "Tonänderungen", "text": "…",
    "stages": [ { "id": "bu-yi", "title": "不 und 一", "glyph": "不一", "goal": "…", "rules": ["bu", "yi"], "drill": "pairs", "pool": "bu-yi" } ] } ],
  "tones": [ { "tone": 1, "title": "1. Ton", "mark": "ā", "text": "hoch und gleichbleibend …", "examples": ["他|ta1", "书|shu1"] } ],
  "marks": ["Auf a oder e, wenn eines davon in der Silbe ist: hǎo, xiè, mài."],
  "pitfalls": ["Die Satzmelodie darf die Töne nicht überdecken. …"],
  "contrasts": [ { "words": ["买|mai3", "卖|mai4"] } ],
  "rules": [ { "id": "zwei-dritte", "title": "Zwei 3. Töne", "text": "… 你好 klingt ní hǎo …", "changes": [ { "from": [3, 3], "to": [2, 3] } ], "examples": ["你好|ni3 hao3"] } ],
  "confusions": [ { "tones": [2, 3], "text": "Der 2. steigt gleich aus der Mitte nach oben. Der 3. geht erst tief hinunter …" } ],
  "practice": ["八|ba1", "茶|cha2", "好|hao3", "是|shi4"],
  "pairs": [
    { "w": "大学|da4 xue2", "audio": [ { "h": "ee03bb60", "near": [[], [3]] }, { "h": "51f5dd8f" } ] }
  ],
  "speak": [
    { "w": "拿|na2", "audio": [ { "h": "3f2a91c0" }, { "h": "8be41d72" } ] }
  ] }
```

- `tones`: die vier Töne und der neutrale Ton (`tone` 5), jeder genau einmal, mit Beispielwörtern zum Anhören.
- `contrasts`: Wortpaare, die sich nur im Ton unterscheiden. `rules`: Tonänderungen mit Beispielen, deren Aufnahme die Änderung mitspricht; jede braucht eine `id`, `changes` (optional) zeichnet sie als Bild, je 2 oder 3 Silben vorher (`from`) und nachher (`to`).
- `marks` und `pitfalls` (optional): wo das Tonzeichen steht, typische Fehler.
- `units` (optional): Teile des Pfads mit Etappen. Eine Etappe hat `id`, `title`, `glyph` (höchstens 5 Zeichen), `goal` (höchstens 90), optional `intro` und `examples`, und zeigt `tones` (Töne 1–5), `contrasts`, `rules` (ids aus `rules`), `marks` oder `pitfalls`; `drill` und `pool` wie oben. `speak: true` zeigt unter den Tonkarten „Selbst sprechen“ (`src/components/tones/ToneMimic.svelte`): einen Einsilber aus `speak` nachsprechen, die eigene Tonkurve legt sich über die richtige. Geprüft wird nur der Ton, auf dem Gerät; nichts zählt, nichts wird gespeichert.
- `confusions`: je zwei Töne (der kleinere zuerst) und ein Satz, woran man sie unterscheidet (höchstens 140 Zeichen), alle sechs Paare. Der Satz steht nach einem falschen Ton in der Rückmeldung. Verwechselt jemand ein Paar oft, bietet die App eine gezielte Runde nur mit diesen beiden Tönen an (`src/lib/tones/tone-confusions.ts`).
- `practice`: einsilbige Wörter im 1. bis 4. Ton für die Hörübung (`#/toene-ueben`), 10 Wörter je Runde, die Töne möglichst gleich oft.
- `speak` (optional): Einsilber im 1. bis 4. Ton zum Nachsprechen, nur mit Aufnahmen, die der Ton-Check annimmt und als ihren eigenen Ton am besten erkennt (`h` wie bei `pairs`). Die KI-Stimmen sprechen manche einzelne Silbe zu flach (der 2. Ton steigt kaum); wer so eine Vorlage genau nachahmt, hörte sonst „falsch“. Die Liste schreibt `node scripts/speech/tone-speak.ts --audio <Audiodatenbank> --write` (Einsilber aus HSK 1 und 2), nicht die Hand; nach neuen Aufnahmen neu laufen lassen.
- `pairs` (optional): zweisilbige Wörter für die Hörübung „Tonpaare“ (`#/toene-ueben?art=paare`, Rechenlogik in `src/lib/tones/tone-pairs.ts`). Ein Wort erklingt, man wählt aus vier Möglichkeiten die gehörte Tonfolge; gezählt wird je Silbe. `audio` nennt die Aufnahmen, deren Töne eindeutig zu hören sind: `h` ist der Inhalts-Hash im Dateinamen (eine neue Aufnahme hat einen neuen Hash und gilt erst nach erneuter Messung), `near` je Silbe Töne, die in dieser Aufnahme fast gleich klingen und deshalb nicht als falsche Möglichkeit kommen. Die Liste schreibt `node scripts/speech/tone-pairs.ts --audio <Audiodatenbank> --write`, nicht die Hand.
- Ohne Prüfvermerk zeigt die App den Bereich nicht. Typen und Rechenlogik: `src/lib/tones/tones.ts`.

### Tonpaare: welche Töne gefragt sind

Gefragt ist, was man hört, nicht was im Wörterbuch steht:

- Zwei 3. Töne: Der erste klingt wie ein 2. Ton (你好 ní hǎo). Die Antwort ist „2 + 3“, „3 + 3“ kommt nie als Möglichkeit, weil man es so nie hört. Der Hinweis nach der Antwort sagt, dass nǐ hǎo geschrieben wird. Hörversuche zeigen, dass dieser Ton auch für Muttersprachler wie ein 2. klingt (Wang und Li 1967).
- 一 und 不 stehen schon in den Wortlisten mit dem gesprochenen Ton (一起 yìqǐ, 不要 búyào); so werden sie gefragt, mit einem Hinweis zur Regel.
- Halber 3. Ton: Vor dem 1., 2. und 4. Ton bleibt der 3. Ton tief und steigt nicht mehr (Chao 21 statt 214). Die Antwort heißt trotzdem „3“, die Tonkurve der ersten Silbe zeigt dann nur den tiefen Teil, und ein Hinweis erklärt ihn, wenn man die erste Silbe falsch hatte.
- Leichter (neutraler) Ton: nur auf der zweiten Silbe. Bei solchen Wörtern kommen auf der zweiten Silbe nur leicht, 2. und 3. Ton als Möglichkeit (die Töne, mit denen ein leichter Ton verwechselt wird); mindestens zwei Möglichkeiten enden leicht, damit die Form allein die Antwort nicht verrät. Bei Wörtern mit zwei vollen Tönen kommt „leicht“ nie vor.
- Nicht dabei: Wörter mit schwankender Lesung (zweite Lesung in `a`, etwa 知道 zhīdao/zhīdào; der Grundton von 一 und 不 zählt nicht als Schwanken), Erhua-Wörter, Wörter mit leichter erster Silbe sowie 这个, 那个, 哪个 (oft zhèige, nèige, něige) und 一下 (下 meist leicht).
- 姐姐, 奶奶 und 耳朵 sind dabei, als „3 + leicht“: Ihre leichte Silbe kommt zwar aus einem 3. Ton, die erste bleibt aber tief (halber 3. Ton) und steigt nicht wie in 小姐 xiáojie, 想想 oder 可以. So steht es in Lehrmaterialien zur Putonghua-Prüfung (普通话水平测试) unter „变读半上“ (嫂子, 本子, 耳朵, 姐姐, 奶奶, 姥姥), und verdoppelte Verwandtschaftswörter lösen keinen Tonwechsel aus (Journal of Chinese Linguistics). Wörter mit steigender erster Silbe gibt es in HSK 1 bis 3 mit leichter zweiter Silbe nicht.

Falsche Möglichkeiten: je eine mit anderer erster und mit anderer zweiter Silbe, am liebsten mit dem Ton, mit dem der richtige am häufigsten verwechselt wird (2 und 3, 1 und 4), dazu eine zufällige. Eine Runde nimmt die Tonfolgen reihum; Tonfolgen mit weniger als 3 Wörtern (`MIN_PATTERN_WORDS`) bleiben draußen. Innerhalb einer Tonfolge kommen Wörter aus HSK 1 dreimal und aus HSK 2 doppelt so oft dran wie aus HSK 3.

### Tonpaare: welche Aufnahmen taugen

Die KI-Stimmen sprechen manche Töne im Wort anders, als sie sollen. Gemessen an allen zweisilbigen Wörtern aus HSK 1 bis 3: Am Wortende klingen der 2. und der 3. Ton bei beiden Stimmen fast gleich (tief, dann spät steigend); der halbe 3. Ton der Frauenstimme beginnt oft hoch und fällt wie ein 4.; leichte Silben sind kaum kürzer und steigen am Ende oft; bei der Männerstimme fällt der 1. Ton am Wortende ab. Eine Übung mit solchen Aufnahmen würde falsches Hören einüben.

`scripts/speech/tone-pairs.ts` misst deshalb jede Aufnahme mit dem Ton-Check der App (`src/lib/speech/tone-check.ts`, an echten Aufnahmen geeicht) und trägt nur eindeutige ein: Jeder volle Ton wird als bester erkannt (fast gleich gute andere Töne kommen nach `near`); eine leichte Silbe ist nicht länger als die erste, steigt nicht und liegt richtig (nach dem 3. Ton höher, nach dem 1. und 4. tiefer); es bleiben genug Möglichkeiten. Aufnahmen in einer Ausweichstimme bleiben draußen. Das Skript läuft nicht im CI (braucht ffmpeg und die Audiodatenbank als Ordner).

Mit dem Schalter „Stimme“ auf „Mann“ kommen Wörter mit eindeutiger Männeraufnahme in dieser, die übrigen in der Frauenstimme, wenn deren Aufnahme eindeutig ist. Tonfolgen, für die noch keine eindeutigen Aufnahmen da sind, kommen dazu, sobald die Audiodatenbank sie hat.

## pinyin.json

„Pinyin“ im Tab „Üben“ (`src/views/pinyin/`) hat zwei Reiter: **Etappen**, ein kurzer eigener Pfad, und **Tabelle**, die große Silbentabelle zum Anhören. Die Töne erklärt der Bereich „Töne“; der Pinyin-Pfad verweist nur dorthin.

```json
{ "reviewed": { "by": "Claude", "date": "2026-11-30" },
  "intro": ["Pinyin schreibt Chinesisch mit lateinischen Buchstaben, …"],
  "units": [ { "id": "anlaute", "title": "Anlaute", "text": "Der Konsonant am Anfang der Silbe.", "focus": "initial",
    "stages": [ { "id": "b-bis-l", "title": "b p m f d t n l", "glyph": "b p", "goal": "Der Hauch unterscheidet {b} von {p} und {d} von {t}.",
      "sounds": [ { "sound": "b", "text": "Ohne Hauch, wie in „[B]all“, aber stimmlos", "more": "Stimmlos und ohne Luftstoß, …", "examples": ["ba1", "bai2", "bu4"] } ],
      "listen": [ ["bai2", "pai2"], ["bao1", "pao1"] ],
      "spell": [ { "say": "ju3", "wrong": ["jv3"] } ] } ] } ] }
```

- Silben mit Ton stehen als Schlüssel wie im Abschnitt `syllables` der Audiodatenbank: klein, Tonziffer 1–4, ü als v nur dort, wo die Punkte geschrieben werden (`ba1`, `lv4`, `nve4`, aber `ju3`, `yue4`). Erlaubt sind nur Silben der Silbentabelle (`src/lib/pinyin/pinyin-table.ts`).
- `units`: die Teile des Pfads. `focus` sagt, was sie üben: `initial` (Anlaute), `final` (Auslaute) oder `spelling` (Schreibregeln). Zusammen erklären die Anlaut- und Auslaut-Etappen jeden Anlaut und Auslaut der Tabelle (`-i` darf bei den Schreibregeln stehen).
- `stages`: lieber wenige Etappen mit mehreren Lauten als viele kleine. `glyph` ist das Kürzel der Etappe (höchstens 5 Zeichen), `goal` ein Satz unter dem Titel, `intro` und `tip` optional. `sounds` sind die Laute oder Regeln mit Beispielsilben zum Antippen; in Anlaut- und Auslaut-Etappen enthält jedes Beispiel genau diesen Laut.
- Wenig Text auf den ersten Blick: `text` ist die kurze Aussprachehilfe für Deutschsprachige, die immer zu sehen ist; `more` (optional) erklärt genauer und erscheint erst auf Antippen. Höchstgrenzen: `text` 45 Zeichen, `goal` 90, `text` eines Teils 60, `intro` zusammen 260, höchstens 3 Beispielsilben je Laut (eine Zeile auf dem Handy).
- `listen`: Gruppen von zwei bis vier Silben im selben Ton. Eine erklingt, man wählt, welche. In Anlaut-Etappen unterscheiden sie sich nur im Anlaut, in Auslaut-Etappen nur im Auslaut. Die Runde stellt zu einer Gruppe weitere Silben dazu, die sich nur im geübten Laut unterscheiden und die es mit diesem Ton wirklich gibt (`widenOptions`). Nur Silben mit Aufnahme erklingen; jede Etappe braucht mindestens 6 verschiedene (`drillItems` in `src/lib/pinyin/pinyin-course.ts`).
- `spell` (optional): „Wie schreibt man, was du hörst?“: `say` erklingt, daneben stehen falsche Schreibweisen im selben Ton, die keine gültigen Silben sind (`jv3` für jǚ). Ein Diktat zum selbst Tippen gibt es bewusst nicht: Hier geht es ums Hören und Sprechen der Laute.

**Aussprachehilfen** sind ausgezeichnet, damit man sofort sieht, was Pinyin ist und was ein deutsches Vergleichswort (`src/lib/pinyin/sound-hint.ts`, Anzeige `src/components/SoundHint.svelte`):

- Pinyin steht in `{ }` (`Wie {j}, aber mit Hauch`) und erscheint in der Akzentfarbe.
- Ein deutsches Vergleichswort steht in „…“ mit dem gemeinten Laut in `[ ]` (`Wie in „i[ch]“, nie wie in „Ta[x]i“`) und erscheint ohne Anführungszeichen mit Textmarker; ganz markiert (`„[jän]“`) heißt: so sprechen, wie man es deutsch liest.
- Wo es geht, steht ein echtes deutsches Wort, in dem derselbe Buchstabe ähnlich klingt („[B]all“ für {b}, „[C]äsar“ für {c}, „Kak[ao]“ für {ao}), keine Lautfolge. Findet sich im Deutschen keins, darf es ein englisches oder eingedeutschtes sein („[Sh]ow“, englisch „[r]ed“); geht auch das nicht ({q}, {x}, {zh}, {e}), sagt die Hilfe, warum der Buchstabe anders klingt („nie wie in „[Qu]al““, „Kein deutscher Laut“).
- Das gilt für `text`, `more`, `goal`, `intro`, `tip` und die Einführung oben; die Grenzen zählen den Text, wie er zu sehen ist. Die Prüfung meldet Pinyin-Laute ohne `{ }`, Vergleichswörter ohne markierten Laut und kurze Lautfolgen in „…“ ohne Markierung.

**Mundskizzen** (`sketches`, oben, optional): `id`, `title` und `text` (ausgezeichnet wie die Aussprachehilfen, höchstens 120 Zeichen). Es gibt nur die gezeichneten (`MOUTH_SKETCHES` in `src/lib/pinyin/pinyin-course.ts`): `bp`, `jqx`, `zh`, `zcs`, `iue`. Die Bilder liegen unter `public/pinyin/mund/<id>.svg`, bei Streifen je Laut `<id>-1.svg` usw., erzeugt von `scripts/pinyin/mundskizzen.py`. Eine Etappe nennt ihre Skizzen in `sketches` (`["zh", "zcs"]`); jede Skizze steht in mindestens einer Etappe. In der Runde erscheinen sie erst nach einer Verwechslung, nur die Bilder der beiden verwechselten Laute: Vorher sagt das Bild zu viel vor, danach hilft es.

Eine Etappe zeigt erst ihre Laute und übt sie dann in einer Runde von höchstens 10 Aufgaben; danach ist sie abgehakt (meta `pinyin` in IndexedDB). In den Laut-Etappen kann man freiwillig nachsprechen und sich mit der Vorlage vergleichen; die App urteilt dabei nicht, weil die Lautprüfung auf dem Gerät gerade z/zh oder j/q zu unsicher trennt. Die Liste der Etappen zeichnet `src/components/StagePath.svelte`, gemeinsam mit „Töne“.

Die Silbentabelle (`src/lib/pinyin/pinyin-table.ts`) leitet sich aus der Silbenliste `src/lib/pinyin/syllables.ts` ab, ohne die silbischen Nasale (m, n, ng, hm, hng) und ohne lo, yo und cei: 410 Silben, Anlaute als Spalten, Auslaute als Zeilen. Eine Silbe antippen spielt sie einmal; die vier Töne übt der Bereich „Töne“. Gespielt wird der 1. Ton, solange die Aufnahme wenigstens die Silbe sicher trifft, sonst ein anderer Ton mit sicherer Aufnahme (`plainSyllableKey`, Güte aus `w` und `q` im Abschnitt `syllables`). Silben ohne Aufnahme stehen blass.

Ohne Prüfvermerk zeigt die App den Bereich nicht. Prüfregeln: `scripts/content/pinyin-rules.ts`.

## aussprache.json

Die Erklärkarte des freiwilligen Knotens „Aussprache“ vor Lektion 1 (`src/views/Aussprache.svelte`, Typen: `src/lib/aussprache.ts`): eine Karte zum Lesen, etwa eine Minute, im Stil der Kultur-Karten. Sie erklärt einmal, was Pinyin ist, führt ein paar Laute und die vier Töne zum Anhören vor und verweist auf „Üben“.

```json
{ "reviewed": { "by": "Claude", "date": "2026-12-01" },
  "title": "Pinyin und Töne",
  "summary": "Pinyin zeigt, wie ein Zeichen klingt. …",
  "intro": ["Chinesisch schreibt man mit Zeichen, …", "Viele Buchstaben klingen darin anders als im Deutschen. Hör dir diese an:"],
  "sounds": [ { "form": "x", "text": "wie in „i[ch]“, nie wie in „Ta[x]i“", "listen": "xie4" } ],
  "toneIntro": "Der Ton ist der Verlauf der Stimme auf einer Silbe. Bei ma ergibt jeder Ton ein anderes Wort:",
  "tones": [ { "text": "hoch und gleichbleibend", "listen": "ma1", "de": "Mutter" } ],
  "toneNote": "Das Tonzeichen steht über einem Vokal der Silbe. …",
  "tip": "Gründlich lernst du beides unter „Üben“: …" }
```

- `sounds`: drei bis sechs Laute, die anders klingen als im Deutschen. `form` ist der Anlaut oder Auslaut, `text` kurz, wie er klingt (dieselben Hilfen und dieselbe Auszeichnung wie in `pinyin.json`; ebenso in `toneIntro`, den Tönen und `toneNote`), `listen` eine Silbe zum Anhören, die ihn als Anlaut oder Auslaut hat.
- `tones`: genau die vier Töne in Reihenfolge, alle an derselben Silbe, damit man nur den Ton sich ändern hört; `de` ist die Bedeutung der Silbe in diesem Ton.
- Silben zum Anhören stehen wie in `pinyin.json` und klingen aus dem Abschnitt `syllables` der Audiodatenbank. Gewählt sind Silben mit Wortaufnahme oder erkanntem Ton.
- Zusammen höchstens 1.300 Zeichen Text, Zeilen zu Lauten und Tönen höchstens 70 Zeichen.

Ohne Prüfvermerk fehlt der Knoten im Pfad. Prüfregeln: `scripts/content/aussprache-rules.ts`.

## momo.json

Momo, das Maskottchen der App (ein kleiner Roter Panda), erklärt Neues genau dann, wenn es zum ersten Mal drankommt, und jeden Hinweis nur einmal. In den Lernsätzen kommt er nicht vor. Wann welcher Hinweis kommt, legt die App fest (`src/lib/momo/hints.ts`, Auftritt: `src/components/momo/MomoLayer.svelte`); die Datei enthält die Texte.

```json
{ "reviewed": { "by": "Claude", "date": "2026-11-30" },
  "hints": [
    { "id": "lena", "where": "Lena wird zum ersten Mal vorgestellt (Lektion 1, Teil 2).", "pose": "erklaert", "word": "丽娜|li4 na4",
      "pages": [ { "title": "Das ist Lena", "text": "… heißt dort 丽娜 Lìnà … Mehr über chinesische Namen erfährst du in Lektion {lektion:h1-g80}." } ] } ] }
```

- `id`: einer der Hinweise der App (`MOMO_HINTS`), jeder genau einmal:
  - Lernpfad: `hallo` (allererstes Öffnen; Momo stellt sich vor und schickt Neulinge zum Knoten „Aussprache“), `rolle` (erstes Öffnen des Pfads: wischen, Station antippen, Siegel), `meistern` (sobald sich eine Rolle meistern lässt).
  - Lektionen und Texte: `grammatik` (erste Grammatikkarte), `lena` (Lena wird vorgestellt), `lesen` (erste Geschichte), `pinyin` (erstes fehlendes Pinyin bei „Automatisch“), `pinyinstreng` (dasselbe ab HSK 3), `sprechen` (erste Sprechübung), `tippen` und `tippensatz` (erstes Wort bzw. erster Satz zum Tippen), `ergaenzen` (erstes Zeichen ergänzen, ab HSK 2), `luecke` (erstes Zeichen in die Lücke, ab HSK 3), `erschliessen` (erstes „Wörter erschließen“, ab HSK 3), `pruefung` (Startseite des Abschlusstests).
  - Üben: `ueben` (erstes Öffnen des Tabs, sobald es etwas zu wiederholen gibt), `schreiben` und `zeichen` (erste Zeichenfläche, erster Zeichen-Knoten), `baustein` (erstes Zeichen mit Baustein, ab HSK 2), `zeichenueben`, `bewerten` und `woerterbuch` (unter „Zeichen üben“), `pinyinpfad` und `toenepfad` (erstes Öffnen der beiden Bereiche).
- `where`: wo und wann der Hinweis kommt, für die Durchsicht; erscheint nicht in der App.
- `pose`: Haltung `sitzt`, `erklaert` oder `freut` (Zeichnung: `src/lib/momo/figure.ts`). `wave`: Momo winkt beim Landen. `word` (nur bei `lena`): das Wort, bei dessen Vorstellung Momo kommt.
- `pages`: eine oder zwei Seiten, ein Tipp blättert weiter. Die erste hat eine Überschrift `title` (höchstens 40 Zeichen); jeder `text` hat höchstens 420 Zeichen, damit die Sprechblase auf dem Handy Platz hat. Eine Seite kann eine eigene `pose` haben.
- Platzhalter halten Zahlen aktuell: `{lektion:<Grammatik-ID>}` (Nummer der Lektion, die den Punkt einführt), `{sprechpause}` (Minuten Pause nach „Gerade nicht“), `{bestehen}` (Prozent zum Bestehen des Abschlusstests), `{stufe}` (HSK-Stufe des Tests, nur im Hinweis `pruefung`). Lässt sich ein Platzhalter nicht füllen, kommt der Hinweis nicht.
- Chinesisch in den Texten sind Wörter aus den HSK-Listen oder `extra-words.json`; Pinyin mit Tonzeichen direkt dahinter passt zu den Zeichen.

Ein Hinweis kommt bei seinem ersten Anlass, nie zwei auf einmal und nie mitten in eine Antwort. Welche schon kamen, merkt sich das Gerät; „Momos Hinweise zurücksetzen“ (Optionen) zeigt alle noch einmal. Einen Schalter zum Ausschalten gibt es bewusst nicht: Ein Tipp schließt den Hinweis, und er kommt nicht wieder. Eine Einführungstour gibt es ebenfalls bewusst nicht. Ohne Prüfvermerk bleibt Momo weg. Prüfregeln: `scripts/content/momo-rules.ts`.

## Inhaltsprüfung

`npm run check:content` (`scripts/check-content.ts`) prüft alle Dateien unter `content/` und die Wortdaten, Abschnitt für Abschnitt. Die Regeln je Inhaltsart stehen in den Abschnitten oben; die Prüfungen in `scripts/content/`, jede mit Tests daneben (`*.test.ts`):

| Abschnitt | Prüfung | Was |
| --- | --- | --- |
| Lernpfad | `course-rules.ts`, `rules.ts` | Lektionen, Sätze, Grammatik, Zusatzwörter, Knoten, Texte und Aufgaben |
| Satzbau: Zeitangabe vor oder nach dem Subjekt | `order-rules.ts` | die Ausnahmen in `order-exceptions.ts` passen zu Satz und Stellung und sind begründet |
| Satzbau in den Runden | `plan-rules.ts` | plant alle Runden wie die App und prüft, wann und wie gebaut wird |
| Übungsteile | `part-rules.ts` | Grenzen je Teil (Abschnitt „Übungsteile“) |
| Umfang der Texte | `text-shape-rules.ts` | Länge, Absätze, Aufgaben und Fragen auf Chinesisch je Stufe (Abschnitt „Wie lang ein Text ist“) |
| Abschlusstest | `exam-rules.ts` | `exam.json` |
| Grammatik üben | `practice-rules.ts` | `grammar-practice.json` |
| Zerlegung | `parts-rules.ts` | `word-parts.json` |
| Gebrauch und Wortgruppen | `usage-rules.ts` | `word-usage.json` |
| Bedeutungen mit Beispielen | `sense-rules.ts` | `senses` in `word-usage.json` |
| Beispielsätze je Wort | `example-rules.ts` | `word-examples.json` |
| Geschärfte Bedeutungen | `meaning-rules.ts` | `word-meanings.json` |
| Abschluss der Einheiten | `recap-rules.ts` | `recap.json` |
| Lernpfad (Bausteine) | `baustein-rules.ts`, `zerlegung.ts` | `bausteine.json` |
| Zeichen ergänzen | `ergaenzen-rules.ts`, `zerlegung.ts` | `ergaenzen.json` |
| Wörter erschließen | `infer-rules.ts` | `erschliessen.json` |
| Töne, Pinyin, Aussprache | `tone-rules.ts`, `pinyin-rules.ts`, `aussprache-rules.ts` | `toene.json`, `pinyin.json`, `aussprache.json` |
| Momos Hinweise | `momo-rules.ts` | `momo.json` |
| Lautvorlagen | `speech-rules.ts` | `public/data/speech/silben.json` für die Sprechübung |
| Strichdaten, Zeichen-Knoten | `stroke-rules.ts`, `zeichen-rules.ts` | Strichdaten für jedes Zeichen in `write`; jedes Wort aus `write` passt in seinen Zeichen-Knoten |
| Wiederholen und Steigern je Stufe | `reuse-rules.ts` | Abschnitt „Was eine Stufe wiederholt“ |

Was der Abschnitt „Lernpfad“ verlangt, über die Formregeln hinaus:

- Sätze: Die Wörter ergeben genau die Zeichen; jedes Wort steht in einer Wortliste. `spoken` passt Silbe für Silbe zu den Wörtern; jeder Ton ist der Grundton, der neutrale Ton, eine belegte Lesung oder eine erlaubte Tonänderung (3.-Ton-Sandhi vor einem 3. Ton oder bei Verdopplung, 一 und 不 vor dem folgenden Ton; 一 nach 第 oder 之 bleibt als Zahlwort yī: 第一, 三分之一是 …), in Lernsätzen und Textzeilen gleich. Satzzeichen in `spoken` passen zu `zh`. `alt` nutzt dieselben Wörter in anderer Folge.
- Keine doppelten Sätze und keine zwei Sätze mit derselben deutschen Übersetzung, sonst wäre beim Satzbauen unklar, welcher gemeint ist.
- Pfad: Jedes Wort, jeder Satz und jeder Grammatikpunkt wird genau einmal eingeführt. Sätze nutzen nur Wörter, die bis dahin eingeführt sind. `words` stammen aus der Stufe der Lektion, alles andere steht unter `extra`. `review` nennt nur frühere Sätze, `write` nur bekannte Wörter. Jeder Grammatikpunkt hat mindestens zwei eigene Lernsätze in seinem Teil. Lücken zeigen auf einen Satz der Lektion, und ihre Ablenker sind bekannt und wirklich falsch.
- Teile: Die Teile ergeben zusammen genau die Listen der Lektion. Sätze eines Teils und die Ablenker seiner Lücken nutzen nur Wörter aus früheren Lektionen und aus diesem oder früheren Teilen. Kein Satz steht vor dem Teil, der seine Grammatik erklärt (erkannt über die `examples` eines Grammatikpunkts eines späteren Teils).
- Abwandlungen stehen in genau einer Lektion unter `variants`, gehören (`of`) zu einem Lern- oder Übungssatz dieser Lektion im selben oder einem früheren Teil, behalten eins seiner Lernwörter und sind weder Beispiel einer Regel noch `review`-Satz noch Satz einer Lücke.
- Bunte Sätze stehen in genau einer neuen Lektion unter `fresh`, ohne `of`, mit nur bis zu ihrem Teil gelernten Wörtern, mindestens vier Wörtern und mindestens drei Wörtern Abstand zu jedem anderen Satz.
- Zusatzwortschatz: gültige Art (`k`), Grenzen je Lektion und Stufe, Ausnahmen mit Grund und tatsächlich gebraucht.
- Knoten und Texte: die Regeln aus „Training, Geschichte, Gespräch und Podcast“ und „Aufgaben zum Text“; Zeilen werden wie Sätze geprüft, auch die Zeichen der Sprechernamen sind an der Stelle schon gelernt.
- Grammatik-Texte: Pinyin in Klammern passt zu den Zeichen, jede chinesische Stelle hat eindeutiges Pinyin.
- Prüfvermerke: Eine geprüfte Lektion braucht geprüfte Grammatik und, wenn sie Zusatzwörter nutzt, eine geprüfte `extra-words.json`; ein geprüfter Knoten braucht einen geprüften Text. Lektionen, Knoten und Texte ohne Vermerk ergeben einen Hinweis; ungenutzte Sätze, Grammatikpunkte und Texte sind Fehler.

Satzbau in den Runden: Die Prüfung plant jeden Teil jeder Lektion, die gemischte Runde jeder Lektion und jedes Training so, wie die App es tut, mit und ohne Aufnahmen und mit sechs Startwerten. Jede Runde mit Sätzen aus mindestens zwei Wörtern enthält Satzbau, den ersten spätestens zur Hälfte ihrer geschätzten Dauer, sonst hätte, wer eine Runde nur halb schafft, nichts gebaut. Bilden kommt nie öfter als zweimal am Stück (`MAX_PRODUCE_RUN`). Jede Abwandlung und jeder bunte Satz kommt in seinem Teil dran; reicht die Richtzeit dafür nicht, gehört er in einen späteren Teil.

### Was eine Stufe wiederholt

Neues soll nach seiner Einführung wiederkommen, und eine Stufe soll sich steigern. Die Regeln stammen aus der Durchsicht von HSK 3; `reuse-rules.ts` misst sie an einer fertigen Stufe (der Abschlusstest steht im Pfad), denn beim Bau fehlen die späteren Lektionen noch. Ab HSK 4 sind sie Pflicht, für HSK 1 bis 3 erscheinen sie als Hinweise.

- Jedes neue Wort steht in mindestens drei Lernsätzen der Stufe.
- Jede Regelkarte kommt in mindestens drei späteren Lektionen wieder, erkannt an ihren Schlüsselwörtern (neue Wörter ihrer Lektion, die als eigenes Stück in ihren Mustern stehen, etwa 把 oder 虽然). Bei Sammelkarten mit mehreren Schlüsselwörtern (重新 / 再次 / 往往 / 偶尔) gilt das für jedes einzeln. Karten ohne eigenes neues Wort, deren Muster aus bekannten Wörtern bestehen (再也不, 不是 … 而是), misst die Prüfung an den Mustern: Eine Lektion zählt, wenn ein Lernsatz die chinesischen Stücke eines Musters in dieser Reihenfolge enthält. Karten, deren Muster kein Chinesisch enthalten, Kultur-Karten und Gegenüberstellungen misst sie nicht; für sie bleibt es Handarbeit.
- Mindestens 80 % der neuen Wörter der Stufe davor stehen in Lernsätzen dieser Stufe.
- Jede Hälfte der Stufe hat eine Wiederholungslektion ohne neue Wörter (wie h3-l25a und h3-l50a).
- Geschichten (ohne Alltagstexte), Gespräche und Podcasts sind im letzten Drittel des Pfads im Mittel mindestens 15 % länger als im ersten. Ab HSK 4 sollen die letzten Rollen den oberen Rand des Textbands erreichen.

Eine Stufe in zwei Teilen (ab HSK 5) misst jeden Teil wie eine eigene Stufe, sobald sein Test im Pfad steht: Teil 1 mit dem Zwischentest, auch bevor es Teil 2 gibt. Gezählt werden nur die Lernsätze und Lektionen des Teils; eine Regelkarte aus Teil 1 muss also schon in Teil 1 dreimal wiederkommen, und jeder Teil hat in jeder Hälfte eine Wiederholungslektion. Die Stufe davor ist für Teil 1 die vorige Stufe, für Teil 2 Teil 1. Nur die Textlängen misst sie über die ganze Stufe: Die 15 % gelten vom ersten Drittel von Teil 1 bis zum letzten Drittel von Teil 2, Teil 2 beginnt nicht mit kürzeren Texten, als Teil 1 endet, und innerhalb eines Teils werden die Texte nicht kürzer. Wüchse jeder Teil für sich um 15 %, begänne Teil 2 wieder kurz, und die Podcasts kämen über den Rand des Textbands.

Ab HSK 5 gilt außerdem eine Regel fürs Register: Jeder Zeitungsartikel und jeder Podcast enthält mindestens zwei verschiedene schriftsprachliche Bindewörter (因此 然而 由于 甚至 于是 对于 此外 尤其 并且 不仅 即使 尽管 否则 无论 随着 偶尔; `CONNECTIVES` ohne 但是, 虽然, 而且 und 使). Die HSK-Prüfung schreibt ab Stufe 5 mit diesen Wörtern, also sollen die geschriebenen Texte der App es auch.

Ebenfalls ab HSK 5 misst sie über die Grenzen hinweg, denn Regel 3 zählt nur, ob ein Wort der Stufe davor überhaupt vorkommt (davor erscheinen diese Regeln als Hinweise):

- Jede Regelkarte der Stufe davor kommt in mindestens drei Lektionen dieser Stufe wieder, gemessen wie oben an Schlüsselwörtern oder Mustern, über die ganze Stufe, sobald alle Teile fertig sind. Jede Regelkarte von Teil 1 kommt in mindestens drei Lektionen von Teil 2 wieder.
- Jedes Bindewort aus `CONNECTIVES` (die Liste oben mit 但是, 虽然, 而且 und 使) steht in mindestens zehn Lernsätzen der Stufe und in jedem Teil in mindestens fünf.

## Übungsteile: wie viel Neues ein Teil bringt

Jede neue Lektion ist in Teile gegliedert (`parts`), ein Teil dauert etwa 5 bis 7 Minuten. Für die Gliederung gelten feste Grenzen; die Inhaltsprüfung kontrolliert sie (`scripts/content/part-rules.ts`):

| Regel | Grenze | Warum |
| --- | --- | --- |
| neue Wörter je Teil, Zusatzwörter zählen mit | höchstens 4 | Beim ersten Üben behält man etwa vier neue Dinge auf einmal. Mit fast zehn neuen Wörtern in einer Übung blieb zu wenig hängen. |
| neue Regeln je Teil | höchstens 1 | Jede Regel bekommt ihre Karte und ihre Sätze für sich. |
| nach einem Teil mit neuer Regel | ein Teil ohne neue Regel | Die Regel setzt sich, bevor die nächste kommt. Eine Lektion mit drei Regeln hat so mindestens sechs Teile. |
| eigene Sätze je Teil (Lern- und Übungssätze) | 4 bis 9 | Genug zum Bauen, Hören und Übersetzen, aber nicht länger als etwa 7 Minuten. Dazu kommen Sätze aus früheren Teilen und Lektionen. |
| Wörter je Lernsatz | mindestens 2 (`BUILD_WORDS_MIN`) | Lernsätze werden gebaut, und beim Satzbau muss es etwas zu bauen geben. Ausdrücke aus einem Wort wie 你好！ sind Übungssätze. |
| Beispiele einer Regel | nur Wörter bis zu ihrem Teil | Die Regelkarte zeigt alle Beispiele. |
| Teile je neuer Lektion, ab HSK 2 | höchstens 6 (`LESSON_PARTS_MAX`) | Eine Lektion soll sich in absehbarer Zeit abschließen lassen, etwa 40 Minuten. Mit dem Teil ohne neue Regel nach jeder Regel passen so höchstens drei Regeln in eine Lektion. HSK 1 behält seine drei Lektionen mit 8 Teilen (5, 10, 41), damit sich die Nummern nicht verschieben. |

Tests einer Einheit führen nichts Neues ein; ihre Teile haben je etwa 8 Wiederholungssätze. Bei Regeln über die Wortstellung (Ort + 有, Verb 不 Verb, Zeit vor dem Verb, mehrere Verben hintereinander) steht nicht jeder passende Satz unter den `examples`; solche Sätze ordnet der Lehrplan beim Schreiben von Hand einem Teil nach der Regel zu.

## Wie eine Lektion abläuft

Eine Lektion besteht aus Teilen (`parts`), die man einzeln durchläuft; im Pfad zeigt ein Ring um den Knoten, wie viele geschafft sind. Ein Teil ist auf etwa 6 Minuten bei gemütlichem Tempo ausgelegt, eine Lektion ohne `parts` auf etwa 10. Die App erzeugt die Übungen aus den Inhalten des Teils (`src/lib/lesson/plan.ts`, Auswahl in `src/lib/lesson/setup.ts`), schätzt die Dauer je Übungsart (`SECONDS`) und füllt den Übungsblock, bis die Richtzeit erreicht ist:

1. Neue Wörter in Zweiergruppen: vorstellen (Zeichen mit Strichfolge, Pinyin, Aussprache, Bedeutung, Gebrauch), dann abfragen. Ab HSK 3 kommt vor der Karte eines Worts aus bekannten Zeichen die Frage „Was heißt wohl …?“ (Abschnitt „erschliessen.json“). Namen werden nur vorgestellt. Weitere Bedeutungen (`x`) sind eingeklappt, weil ihre Beispiele oft unbekannte Zeichen enthalten.
2. Paare finden mit den neuen Wörtern, danach gegebenenfalls der Einschub „Unterschied“ (Abschnitt „word-usage.json“).
3. Je Grammatikpunkt des Teils (auch Kultur-Einschübe) die Karte, dann gleich seine Lernsätze aus Bausteinen übersetzen, erst danach der nächste Punkt. Die Karte zeigt einen Lernsatz als Beispiel; die übrigen knobelt man aus der Übersetzung selbst zusammen, ohne sie vorher fertig zu sehen. Gleich gebaut werden höchstens zwei Sätze am Stück (`MAX_PRODUCE_RUN`), die übrigen im Übungsblock.
4. Übrige Lernsätze: ebenso gleich bauen.
5. Übungsblock: verstehen (Übersetzung zum gelesenen oder gehörten Satz wählen) und bilden (bauen nach der Übersetzung oder dem Gehörten, Lücken), gemischt statt in Abschnitten je Übungsart (`arrange`). Der Block beginnt leicht und wird schwerer; einen Satz versteht man zuerst und bildet ihn ein, zwei Übungen später selbst; höchstens zweimal Bilden am Stück, nie zwei Übungen zum selben Satz direkt hintereinander. Kein Satz kommt in dem Teil, der ihn einführt, öfter als zweimal dran (`SENTENCE_EXERCISES_MAX`), sonst fühlt es sich wie eine Dauerschleife an.

Was der Übungsblock außerdem bringt, nach Vorrang, so viel in die Richtzeit passt:

- **Fälliges** aus der Lernkartei: Jeder Teil einer neuen Lektion hält etwa eine Minute dafür frei (`DUE_SECONDS`), bis zu drei fällige Wörter und drei fällige Sätze, nur bis dahin Gelerntes. So schiebt, wer nur dem Pfad folgt, keinen Berg Fälliges vor sich her. Diese Übungen tragen ein kleines Schild „Wiederholung“.
- **Sätze zu früheren Regeln** (`grammarSentences`): bis zu zwei Sätze zu Grammatikpunkten früherer Lektionen, aus deren Beispielen und `grammar-practice.json`, damit der Pfad nicht nur die eigene Lektion wiederholt.
- **Abwandlungen** (`variants`, Sätze mit `of`): Jede kommt in ihrem Teil einmal dran, nie als Bauen nach dem Gehörten, weil sie neu ist. Danach wechseln sich Satz und Abwandlungen ab, wo immer der Satz wiederholt wird (`variantRotation`). In der Lernkartei zählt eine Abwandlung für ihren Satz und hat keinen eigenen Eintrag, der Berg Fälliges wächst also nicht. Satz und Abwandlungen sind nie falsche Übersetzung füreinander, weil sie oft fast dasselbe sagen.
- **Bunte Sätze** (`fresh`): je einmal wie die Abwandlungen; sie zählen für keine Karte.

Wiederholt wird ein Satz (Fälliges, frühere Teile, „Wiederholen“, gemischte Runde, Training), kommt er nur jedes dritte Mal selbst (`OWN_TURN`), sonst der Reihe nach eine seiner Abwandlungen oder ein Stellvertreter: ein anderer gelernter Lern-, Übungs- oder bunter Satz mit einem seiner Lernwörter, bei einem Satz zu einer Regel ein anderer Satz dieser Regel (`kinIndex`, höchstens `KIN_MAX` je Satz: bunte Sätze zuerst, dann Sätze anderer Lektionen, zuletzt die eigene). Unter den Stellvertretern kommt zuerst, was am längsten nicht geübt wurde; im Teil einer neuen Lektion treten nur bunte Sätze an, weil Lern- und Übungssätze dort ohnehin oft kommen. Was an seiner Stelle kommt, zählt in der Lernkartei für ihn. So bleibt dasselbe Lernziel, aber nicht derselbe Satz.

Tests einer Einheit lassen jeden Satz ihres Teils verstehen und bauen, dazu Paare und Wörter. „Wiederholen“ einer geschafften Lektion bringt eine gemischte Runde aus der ganzen Lektion, jedes Mal mit anderen Sätzen, dazu Sätze zu ihren Regeln aus anderen, schon geschafften Lektionen (`learnedContent` in `src/lib/grammar.ts`). Ein Training stellt die App ebenso aus dem Stoff seines Abschnitts zusammen.

### Satzbau und Ablenker

- Satzbau gibt es nur für Sätze aus mindestens zwei Wörtern. Ein Wort allein (你好！) heißt in der App „Neuer Ausdruck“ und wird nur verstanden.
- Zusammengesetzte Wörter liegen im Übungsblock im Wechsel ganz oder in bekannte Wörter mit denselben Silben zerlegt als Bausteine (你好 oder 你 + 好); richtig ist der gebaute Satz, nicht die Bausteine.
- Satzzeichen wählt man nicht selbst, das Antwortfeld setzt sie. Eine andere richtige Stellung (`alt`, Anrede am anderen Ende) gilt als „Auch richtig!“ mit dem Grund und dem Satz des Kurses daneben.
- Ablenker beim Bauen: drei nach der Übersetzung, zwei nach dem Gehörten, zusammen höchstens neun Bausteine (`TILE_DISTRACTORS`, `MAX_TILES`). Es sind bekannte Wörter, zuerst solche, die im Kurs mit den Wörtern des Satzes vorkommen (他 statt 她, 德国 statt 中国, 买 statt 卖). Kein Ablenker darf eine zweite richtige Lösung ergeben. Deshalb fallen heraus: Füllwörter, die man zusätzlich einbauen könnte (的, 了, 很, 是, 这个 …), gleichbedeutende und austauschbare Wörter (想 und 要, 大家 und 你们), Wörter, die zu einem Wort des Satzes ebenso gut dazukommen dürften (吃 nach 喜欢, 天气 bei 冷), Pronomen in Sätzen ohne Pronomen, alles, was der deutsche Satz ausspricht, 吗 in Fragen, nach dem Gehörten Gleichklingendes (他 und 她) und jedes Wort, mit dem sich ein anderer Satz des Kurses mit derselben Übersetzung legen ließe. Regeln: `src/lib/lesson/distractors.ts`.
- Ablenker bei Wortabfragen sind zuerst schon gelernte Wörter, damit man ein neues Wort nicht daran erkennt, dass die anderen Antworten fremd sind (`wordOptions`). Gleich nach der Vorstellung kommen sie nur aus Bekanntem und den Wörtern, die der Teil schon gezeigt hat, nie aus solchen, deren Karte erst noch kommt; dann sind es lieber drei Antworten als vier (`introChoice` in `src/lib/lesson/plan.ts`).
- Die Bausteine liegen nie schon als Lösung da: Ergeben die Bausteine des Satzes in der Auswahl von links nach rechts eine richtige Antwort, tauschen zwei die Plätze (`unsolvedOrder` in `src/lib/lesson/answer.ts`). Beim Verstehen eines Satzes stehen vier Übersetzungen zur Wahl; bis zu zwei falsche teilen Wörter mit dem Satz, damit man ihn wirklich lesen muss, und keine darf dasselbe sagen können (`mightMeanSame`, `translationOptions`).

### Pinyin über den Zeichen

Wie viel Pinyin über den Zeichen steht, bestimmt die Pinyin-Stufe (`src/lib/pinyin/pinyin-mode.ts`), einstellbar in den Optionen und im Zahnrad einer Lektion:

- **Immer**: über jedem Wort.
- **Automatisch** (Standard): Über Wörtern, die man sicher kann, steht in Übungen und Texten kein Pinyin mehr. Sicher ist ein Wort, wenn es in der Lernkartei mindestens in Fach 3 liegt (`SECURE_BOX`) und beim letzten Mal richtig war (`isSecure` in `src/lib/memory.ts`); es zählen nur Abfragen des Wortes selbst. Nach einem Fehler ist das Pinyin sofort wieder da. Bis drei neue Lektionen geschafft sind (`AUTO_AFTER_LESSONS`), steht es überall; Namen behalten es.
- **Aus**: kein Pinyin in Übungen, Texten und Grammatik-Erklärungen.

Ab HSK 3 zeigt die Prüfung kein Pinyin mehr, deshalb greift „Automatisch“ dort strenger (`strictShow`, ab `STRICT_LEVEL`):

- Wörter aus HSK 1 und 2: kein Pinyin.
- Neuere Wörter und Zusatzwörter: Pinyin, bis man das Wort nach der Runde, in der es neu war, in einer weiteren richtig hatte und seitdem ohne Fehler ist (`reviewedOnce`).
- Wörter mit einer neuen Lesung bekannter Zeichen (方便 biàn, 音乐 yuè, 银行 háng): Pinyin, bis sie sicher sind wie unter der Regel bis HSK 2. Welche das sind, rechnet `src/lib/pinyin/new-reading.ts` aus den Wortlisten und der Reihenfolge im Pfad; der Neutralton im Wort und tonlose Silben im Inneren früherer Wörter (东西 → 西瓜) zählen nicht. Ihre Karte „Neues Wort“ sagt in jeder Stufe, wie man das Zeichen hier liest: „便 kennst du aus 便宜 als pián, hier liest man es biàn.“ (`readingHint`).
- Namen: solche aus HSK 1 und 2 ohne Pinyin (die vier Figuren, 柏林), neue (青岛) mit, bis die Lektion geschafft ist, die sie einführt.
- Grammatikkarten folgen derselben Regel Wort für Wort, Pinyin in Klammern bleibt dann stehen, wo darüber keins steht.

Das gilt in Lektionen, Trainings, Tests, Texten und „Das kannst du jetzt“ ab HSK 3 und in der freien Wiederholung, sobald man eine Lektion in HSK 3 geschafft hat. Lektionen aus HSK 1 und 2 bleiben bei der Regel davor, auch für Lernende in HSK 3, ebenso „Zeichen üben“. Fehler, Antippen, die Vorstellung neuer Wörter und die Lösung nach einer Antwort holen das Pinyin wie bisher zurück. „Immer“ und „Aus“ bleiben unverändert. Momo erklärt die Regel beim ersten fehlenden Pinyin in einer Lektion ab HSK 3 (`pinyinstreng`).

In jeder Stufe zeigen die Vorstellung neuer Wörter und die Lösung nach einer Antwort das Pinyin, Grammatikkarten bis HSK 2 außer bei „Aus“ auch. Bei Antworten zum Antippen richtet es sich nach dem gesuchten Wort, für alle Antworten gleich, sonst verriete es, welche neu ist. Wo es fehlt, zeigt Antippen es kurz (`src/lib/peek.svelte.ts`).

„Töne farbig“ färbt die Schriftzeichen, nicht das Pinyin: 1 rot, 2 grün, 3 blau, 4 lila, neutraler Ton grau, in Sätzen mit den gesprochenen Tönen von 一 und 不; das Erhua-儿 trägt die Farbe der Silbe davor. Hervorhebungen färben die Zeichen nie um, damit Farbe nur den Ton bedeutet (`src/lib/tones/tone-colors.ts`, `src/components/Hanzi.svelte`).

### Tippen, Schreiben, Sprechen

- **Zeichen tippen** (`src/lib/lesson/typing.ts`, Eingabe `ime.ts`): in den Runden des Lernpfads, nie bei Neuem. In HSK 1 erst gegen Ende von Einheit 1 und bis Einheit 2 nur bei Wörtern, ab Einheit 3 ab und zu auch ein kurzer Satz (`typingStage`); höchstens drei Abfragen je Runde, davon höchstens ein Satz. Man tippt Pinyin ohne Töne auf einer Tastatur der App und wählt die Zeichen aus einer Leiste, die anders als eine echte Tastatur fair ist: nur Zeichen aus den geprüften HSK-Listen, Gelerntes zuerst, nichts, was genau gleich klingt. Eine eigene Tastatur, weil kaum ein Anfänger eine chinesische eingerichtet hat.
- **Schreiben** (`src/lib/lesson/writing.ts`): Teile, Trainings und Wiederholungen streuen Schreibübungen ein (höchstens eine je Teil, zwei je Training oder Wiederholung), nur für Wörter, die man schon einmal geschrieben hat. Das Ergebnis geht in den Lernstand von „Zeichen üben“. Der Schalter „Zeichen schreiben im Lernpfad“ nimmt sie zusammen mit den Zeichen-Knoten heraus.
- **Zeichen in die Lücke** (`src/lib/lesson/write-gap.ts`, ab HSK 3, wie Schreiben Teil 1 der HSK-3-Prüfung): In einem Satz der Runde fehlt ein Zeichen, darüber steht sein Pinyin, darunter die Übersetzung; man schreibt es auf der Zeichenfläche. Nur Zeichen, die man schon geschrieben hat (aus Wörtern mit Karte „Schreiben“), nie 他/她/它 und kein Zeichen, das im Satz zweimal steht. Fällige Zeichen kommen zuerst, dann die der eigenen HSK-Stufe. Der Satz kommt erst, nachdem man mit ihm gearbeitet hat, mit zwei Übungen Abstand und nach seinem letzten Auftauchen in der Runde. Höchstens eine je Teil, zwei je Training oder Wiederholung; zählt als Antwort, aber nicht für die Lernkartei. Inhalte braucht die Übung keine eigenen: Sie nimmt die Lernsätze der Lektionen. Auch sie fällt mit dem Schalter „Zeichen schreiben im Lernpfad“ weg.
- **Sprechen** (`src/lib/lesson/speak.ts`): höchstens drei Sprechübungen je Runde, je eine direkt nach der Abfrage eines Worts mit einer oder zwei Silben. Die App prüft auf dem Gerät Ton, groben Laut und Hauch (`src/lib/speech/word-check.ts`) und urteilt nachsichtig: lieber durchlassen als frustrieren. Sprechübungen zählen nicht als Antwort und ändern die Lernkartei nur still als Schwäche. „Gerade nicht“ blendet sie 20 Minuten aus; einen Schalter zum dauerhaften Ausschalten gibt es bewusst nicht. Geht das Mikrofon nicht (gesperrt, keins da), führt „Ohne Mikrofon weiter“ aus der Übung, und bis zur nächsten gelungenen Aufnahme kommen keine Sprechübungen mehr.

### Runden und Rückmeldung

- „Gerade nicht hören“ im Zahnrad gilt für eine Runde (`src/lib/audio/hearing.svelte.ts`): Jede Hörübung hat schon aus der Planung eine stille Fassung mit demselben Wort oder Satz (`withSilent`), die Runde bleibt gleich lang.
- Eine falsche Antwort kommt drei Übungen später noch einmal, höchstens zweimal, mit neu gemischten Antworten (`remixed` in `src/lib/lesson/exercises.ts`).
- Rückmeldung als Fenster von unten (`src/components/FeedbackSheet.svelte`), mit kurzem Klang (`src/lib/audio/sfx.ts`, `src/lib/audio/sounds.ts`) und auf Android Vibration (`src/lib/haptics.ts`), beides abschaltbar. Im Abschlusstest gibt es keine Rückmeldung.
- Am Ende eines Teils stempelt das Siegel 好 (`src/components/lesson/Done.svelte`); ist damit eine Einheit geschafft, kommt einmal ihr eigener Abschluss.

### Gedächtnis

`src/lib/memory.ts` ist eine Lernkartei für Wörter und Sätze. Nach jeder Runde zählt für jedes Element der erste Versuch: richtig eine Stufe hoch, falsch zwei zurück. Abstände 1, 2, 4, 8, 16, 32, 64 Tage. „Wiederholen“ im Tab „Üben“ fragt die fälligen Elemente ab, schwächste zuerst, höchstens 20 je Runde (wie eine Portion in „Zeichen üben“); ist wenig fällig, bleibt die Runde kurz. Nur wenn nichts fällig ist, übt sie freiwillig die schwächsten. Ein Tagesziel gibt es bewusst nicht.

Schwächen je Übungsform (`weak` in `MemoryItem`): Die Kartei merkt sich je Wort und Satz, in welcher Form der erste Versuch danebenging (Wörter: Lesen `zh-de`, Hören `audio-zh`, ins Chinesische `de-zh`; Sätze: R, H, B, D; Nachsprechen `speak`, zählt halb). Wiederholungen fragen ein Element dann in seiner schwächsten Form ab (`PlanContext.weakForm`), neue Wörter und Sätze nicht. „Wiederholen“ nennt den Bereich, der gerade am schwersten fällt (`weakestAreas` in `src/lib/weak-areas.ts`); Sprechen zählt dabei nicht mit, weil die Prüfung ohne KI auch richtig Gesprochenes manchmal ablehnt.

### XP und Tagesserie

XP (`LESSON_XP` in `src/lib/progress.ts`): 10 je erstmals geschafften Teil einer Lektion oder eines Tests und je Training, Geschichte, Gespräch, Podcast und Zeichen-Knoten, 100 für den bestandenen Abschlusstest, die Hälfte beim erneuten Durchgang. 5 für eine freie Wiederholung, einen Einstufungstest und einen nicht bestandenen Abschlusstest (`REVIEW_XP`), 30 für eine beim ersten Mal bestandene Meisterprüfung. Der Knoten „Aussprache“ bringt keine. Die XP erster Durchgänge füllen den Balken der HSK-Stufe. Dazu die Tagesserie (`src/lib/streak.svelte.ts`). Weitere Spielmechanik gibt es bewusst nicht.

Der Lernstand liegt im Browser (IndexedDB `momozi2`). Optionen → Backup & Sync sichert ihn als Datei oder gleicht ihn zwischen den eigenen Geräten ab (`src/lib/sync/`).

## Audiodatenbank

Die Aussprache liegt im eigenen Repository [momozi-audio](https://github.com/biolehrer/momozi-audio) und erscheint unter `VITE_AUDIO_BASE` (Standard `https://biolehrer.github.io/momozi-audio/`). Die App liest dort `index.json` (Typ `AudioIndex` in `src/lib/audio/audio.svelte.ts`):

```json
{
  "version": "2026-12-01.1",
  "voice": { "name": "zf_001", "model": "Kokoro v1.1-zh", "license": "Apache 2.0" },
  "voices": { "zm_010": { "name": "zm_010", "model": "Kokoro v1.1-zh", "license": "Apache 2.0" } },
  "words": { "你好|ni3 hao3": { "f": "words/hsk1/…mp3", "d": 640 } },
  "sentences": { "h1-l05-s02": { "f": "sentences/hsk1/h1-l05-s02.mp3", "p": "wo3/jiao4/li4 na4 .", "d": 1830, "t": [[0, 300], [320, 610], [630, 1300]] } },
  "variants": { "m": { "index": "index-m.json", "voice": "zm_013", "version": "2026-12-01.3", "scope": "words sentences" } }
}
```

- `words`: je Wortschlüssel eine Datei; `v` nennt eine Ausweichstimme aus `voices`.
- `syllables` (optional): je Silbe der Pinyin-Tabelle mit Ton eine Datei (`"ma1": { "f": "…", "d": 520 }`, Schlüssel wie in `pinyin.json`); gibt es die Silbe schon als Einsilber, zeigt der Eintrag auf dessen Datei und nennt das Wort in `w` (`"我|wo3"`). Neu gebaute Silben können in `q` sagen, wie sicher die Prüfung sie erkannt hat: `ton` (Silbe und Ton), `silbe` (nur die Silbe) oder `nur_tonmass` (nur nach dem Tonverlauf ausgewählt); ohne `q` gelten sie als `silbe`. Fehlt eine Silbe, nimmt die App einen Einsilber aus `words` mit demselben Pinyin.
- `sentences`: je Satz- oder Zeilen-ID eine Datei. `p` ist genau der `spoken`-Text, aus dem sie entstand. Passt `p` nicht mehr zum Satz, gilt die Datei als veraltet und wird nicht gespielt. `t` (optional) gibt die Wortzeiten in Millisekunden, je Eintrag in `words` ein Paar; damit hebt die App das gesprochene Wort hervor.
- `variants` (optional): weitere Stimmen, je mit eigenem Index neben `index.json`. Bisher gibt es `m`, die Männerstimme (`index-m.json`, Felder wie `index.json`). `scope` nennt, was die Variante abdeckt (`words`, `sentences`, `syllables`; ohne Angabe nur `words`). Was sie nicht abdeckt oder was darin fehlt, spricht die Hauptstimme. Zeilen mit Sprecher (Gespräche, Podcasts) behalten immer die Stimmen ihrer Rollen. Die Stimme wählt man unter Optionen → Aussprache (`src/lib/audio/audio-voice.ts`).
- `sample` (optional): Hörprobe der Stimme, ein kurzer Satz (`{ "zh": "你好！我会说中文，你呢？", "p": "ni2 hao3 ! wo3 hui4 shuo1 zhong1 wen2 , ni3 ne5 ?", "f": "…", "d": 2600 }`), in jedem Index in dessen Stimme.
- MP3 mono. Die App gleicht die Lautheit nach dem Gehör an (LUFS nach ITU-R BS.1770, Ziel -20 LUFS), sonst wirkt die Männerstimme leiser.
- Dateinamen tragen eine Prüfsumme des Inhalts (`name.<8 Zeichen SHA-1>.mp3`), damit neu Gesprochenes einen neuen Namen bekommt: Die App speichert jede Datei dauerhaft unter ihrem Namen und fragt nicht nach, ob sie sich geändert hat. `version` ändert sich bei jeder Veröffentlichung. Einmal je `version` entfernt die App gespeicherte Dateien, die der Index nicht mehr nennt (`src/lib/audio/audio-cache.ts`).

Sätze ohne eigene oder mit veralteter Aufnahme setzt die App aus Wort-Aufnahmen zusammen. Gespräche und Podcasts setzen nie zusammen, damit die Stimmen zu den Sprechern passen. Eine Aussprache außerhalb der Datenbank gibt es nicht (die frühere vorläufige aus Momozì ist weggefallen, seit die Datenbank alle Wörter der HSK-Listen enthält).

## Zeichen schreiben

Zeichen lernt man in derselben App: im Lernpfad (Zeichen-Knoten und Schreibübungen in den Runden) und unter „Zeichen üben“ im Tab „Üben“.

**Welche Zeichen der Pfad schreiben lässt** (`write` in `lessons.json`). Maßstab ist das offizielle Verzeichnis der Zeichen, die man von Hand schreiben können soll (手写汉字表 im HSK-Prüfungsplan von 2025, als Tabelle in der offenen Datensammlung github.com/ofou/hsk). Für HSK 1 verlangt es noch keine, für HSK 2 sind es 100 Zeichen. Der HSK-1-Pfad lässt alle 94 davon schreiben, die in HSK-1-Wörtern vorkommen (比, 过, 为, 长 kommen erst in HSK 2; 打 und 地 stehen in HSK 1 nur in Wörtern mit weiteren Zeichen), jedes mindestens einmal und nur in Wörtern, deren Zeichen alle auf dem Verzeichnis stehen. Jede Einheit schreibt etwa gleich viel (neun bis zehn Wörter): in den ersten Einheiten die häufigsten Zeichen, die anderen später, oft in einem Wort, in dem ein schon geschriebenes Zeichen wiederkommt (中 → 中午, 汉 → 汉语) und das in den Sätzen der Lektion vorkommt. Ein Wort darf also deutlich später geschrieben werden, als es eingeführt wird. In HSK 2 sind vom Verzeichnis nur 比, 长, 为, 过, 打 und 地 offen; das Verzeichnis für HSK 3 hilft dort nicht, denn keines seiner 150 Zeichen steckt in einem HSK-2-Wort. HSK 2 lässt darum diese sechs und rund 70 häufige Zeichen der Stufe schreiben, nach gemeinsamen Bausteinen geordnet (etwa 10 Wörter je Einheit wie in HSK 1).

**Bausteine** (`content/hsk<N>/bausteine.json`, ab HSK 2, Typ `BausteinFile` in `src/lib/content.ts`). Ein Baustein ist ein sichtbarer Teil, den mehrere Zeichen teilen, mit seiner Bedeutung; nicht immer das Wörterbuch-Radikal. Jede Einheit führt bis zu drei ein, jeden mit zwei bis fünf Zeichen. Lernt man ein Zeichen aus `chars` kennen (Karte „Neues Wort“, im Zeichen-Knoten und unter „Zeichen üben“), steht der Baustein mit Bedeutung und den schon bekannten Zeichen aus `known` darüber; beim ersten Mal erklärt Momo, was ein Baustein ist (Hinweis `baustein`).

```json
{ "level": 2, "reviewed": { "by": "Claude", "date": "2026-12-08" },
  "bausteine": [
    { "part": "辶", "de": "Bewegung", "unit": "h2-u01", "chars": ["近", "远", "进"], "known": ["这", "还"] } ] }
```

**Seite „Bausteine“** (`content/bausteine.json`, für alle Stufen, Typ `BausteinInfoFile`). Unter „Zeichen üben“ führt ab HSK 2 eine Zeile „Bausteine“ auf eine eigene Seite mit allen Bausteinen bis zur erreichten Einheit (über den Pfad oder einen Sprung); vorher fehlt sie. Die Wortseite nennt die erreichten Bausteine in den Zeichen eines Worts und führt zu ihnen. Je Baustein eine Seite mit Bedeutung, Strichfolge und allen Zeichen aus `known` und `chars` aller Stufen. Die Datei ergänzt je Baustein, was die Stufendateien nicht haben: die Grundform, wenn er im Zeichen anders aussieht und sie als Zeichen gebräuchlich ist (`full` mit `fullPinyin`; nicht bei 纟, 艹, 辶), die feste Stelle im Zeichen (`place`: links, oben, unten, links unten, links oben, außen) und einen kurzen Merksatz (`note`, höchstens 160 Zeichen). Jeder Baustein einer Stufe braucht genau einen Eintrag. Merksätze nennen nur Belegtes (Shuowen Jiezi, Standardwörterbücher, Strichfolge aus den Strichdaten); Chinesisches darin bekommt Pinyin wie die Gebrauchszeilen, wo es kein Wort des Kurses ist, in Klammern dahinter. Bausteine selbst stehen nicht im Merksatz, denn die App zeichnet sie aus den Strichdaten statt sie als Schrift zu setzen: Formen wie ⻊ fehlen in manchen Schriften. Für ⻊ gibt es keine eigenen Strichdaten; die App nimmt die als Radikal markierten Striche von 跑 (`src/lib/zeichen/derived-strokes.ts`).

Für „Bausteine üben“ (eine Runde von der Seite „Bausteine“ aus: Bedeutung wählen, Zeichen zum Baustein, Baustein zum Zeichen; `src/lib/zeichen/baustein-quiz.ts`) kommen drei Angaben dazu, damit keine falsche Antwort in Wahrheit stimmt oder eine falsche Eselsbrücke entsteht:

- `alsoIn` je Baustein: Zeichen aus den Stufendateien, in denen er auch steckt, ohne unter `chars`/`known` zu stehen, auch als Grundform oder in einer Form, die man dafür halten kann (口 für 囗, 目 für 日, 彳 für 亻; `LOOKS_LIKE` in `baustein-rules.ts`). Die Prüfung verlangt jedes solche Zeichen laut Zerlegungsdaten; was man nur mit dem Auge verwechseln kann (龶 in 晴 wie 王), kommt von Hand dazu. Bei diesen Zeichen ist der Baustein nie eine falsche Antwort.
- `noMeaning` je Baustein: Zeichen aus `chars`/`known`, zu deren Bedeutung er nichts beiträgt: Er ist nur die Form (田 in 鱼) oder ein Teil dessen, was den Klang angibt (门 in 们). Steckt er in einem Teil, der selbst die Bedeutung trägt (宀 in 官, dem Gebäude in 馆), gehört das Zeichen nicht dazu. Lernkarte und Baustein-Seite sagen dort „hier ohne diese Bedeutung“, die Übung nach der Antwort, dass der Baustein nichts zur Bedeutung beiträgt.
- `closeMeanings`: Gruppen von Bausteinen mit ähnlicher Bedeutung (辶 „Bewegung“, 走 „Laufen“, ⻊ „Fuß“); ist eine davon die richtige Bedeutung, bietet die Übung keine andere der Gruppe als falsche an.

```json
{ "reviewed": { "by": "Claude", "date": "2026-12-09" },
  "bausteine": [
    { "part": "氵", "full": "水", "fullPinyin": "shui3", "place": "links", "note": "Drei Tropfen: So sieht 水 „Wasser“ links im Zeichen aus." } ] }
```

**Zeichen ergänzen** (`content/hsk<N>/ergaenzen.json`, ab HSK 2, Typ `CompleteFile`; Logik `src/lib/zeichen/complete.ts`). Wie Teil 1 von „Schreiben“ in der HSK-Prüfung: Ein Wort steht da, einem seiner Zeichen fehlt ein Baustein, und man wählt aus drei oder vier Bausteinen den richtigen. Die App zeichnet das Zeichen aus den Strichdaten ohne die Striche in `hide` und setzt dort ein gestricheltes Feld. Lektionsteile, Trainings, Tests und die Wiederholung ab HSK 2 streuen die Übung ein (höchstens eine je Teil, zwei je Runde), nur für bekannte Wörter, direkt vor ihrer nächsten Abfrage; „Bausteine üben“ hat sie als vierte Aufgabenart. Sie zählt für die Schwächen in „Bausteine üben“, nicht für die Lernkartei der Wörter.

- Je Eintrag: Zeichen (`char`), Baustein aus `bausteine.json` (`part`), Stelle (`place`: `left`, `right`, `top`, `bottom`; nur Zeichen, die sich links/rechts oder oben/unten teilen, denn bei Umrahmungen deckt das Feld zu viel ab), Striche des Bausteins im Zeichen (`hide`, so viele wie der Baustein hat), `noMeaning` wie in `bausteine.json`, und `forms`: falsche Bausteine, mit denen ein anderes HSK-Einzelwort entstünde (讠 statt 日 in 晴 ergibt 请); die Rückmeldung nennt es dann.
- Falsche Antworten sind nur erreichte Bausteine derselben Stelle, die laut Zerlegung, `chars`, `known` und `alsoIn` nicht im Zeichen stecken. Ergäbe ein falscher Baustein ein Wort gleicher Bedeutung (她们 statt 他们), fällt er weg.
- Die Einträge entstehen aus den Strichzuordnungen von Make Me a Hanzi (dieselbe Quelle wie die Strichdaten) und werden mit einer zweiten Zerlegung (CHISE-IDS) abgeglichen; wo beide abweichen oder die Zuordnung offensichtlich irrt (气, 多), kommt das Zeichen nicht hinein. Die Prüfung verlangt für jede Stufe: Zeichen und Baustein bis zu dieser Stufe, Stelle passt zur Zerlegung, `hide` aufsteigend und so lang wie der Baustein, `noMeaning` wo nötig, `forms` nur, wenn die Zerlegung das andere Zeichen wirklich so bildet. Jede neue Stufe bekommt ihre eigene Datei; App und Prüfung lesen sie ohne weitere Änderung.

```json
{ "level": 2, "reviewed": { "by": "Claude", "date": "2026-12-12" },
  "items": [ { "char": "晴", "part": "日", "place": "left", "hide": [0, 1, 2, 3], "forms": { "讠": "请" } } ] }
```

- `part`: ein Zeichen, wie der Baustein im Zeichen aussieht (辶, 氵, ⻊), je Stufe einmal. `de`: kurze deutsche Bedeutung (höchstens 24 Zeichen).
- `unit`: Einheit der Stufe, höchstens drei Bausteine je Einheit. `chars`: Zeichen, die die Einheit schreiben lässt (`write` ihrer Lektionen). `known`: Zeichen, die schon vor der Einheit geschrieben wurden.
- Jedes Zeichen in `chars` und `known` enthält den Baustein laut den Zerlegungsdaten, auf irgendeiner Ebene (茶 enthält 木).
- Zerlegungsdaten: `scripts/content/data/zerlegung.json`, die Zerlegungen (Ideographic Description Sequences) aus Make Me a Hanzi für alle Zeichen der HSK-Listen 1–6 und ihre Bausteine, neu erzeugt mit `npm run import-zerlegung -- <Pfad zu dictionary.txt>`. Lizenz LGPL-3.0 oder später (`zerlegung.LICENSE.md` daneben); die Daten dienen nur der Prüfung und kommen nicht in die App.

**Zeichen-Knoten im Lernpfad** (`#/zeichen/pfad?id=…`, `planPathRound` und `orderPathRound` in `src/lib/zeichen/`): die paar Wörter des Knotens mit Schwerpunkt Schreiben. Ein neues Wort lernt man kennen (Strichfolge ansehen und nachzeichnen) und schreibt es aus dem Kopf; nur nach einem Fehler kommt es eine Gruppe später ein zweites Mal. Pinyin, Töne und Bedeutung fragt der Knoten nicht ab. Bewertet wird nur mit „Nochmal“ und „Gewusst“, damit der Lernpfad einfach bleibt. Die Bewertungen gehen in den Lernstand von „Zeichen üben“.

**Zeichen üben** (`src/views/zeichen/`, Logik in `src/lib/zeichen/`) übernimmt den Funktionsumfang von Momozì:

- Üben „Aus deinen Lektionen“ (alle neuen Wörter der geschafften Lektionen ohne Namen, `lessonDeckKeys`) oder aus „Meine Decks“ (eingeschaltete HSK-Listen und eigene Decks). Neue Wörter kommen je Tag fest gemischt, nicht in Listenreihenfolge (`mixNew`).
- Jede Abfrageart (Schreiben, Pinyin, Töne, Bedeutung) ist eine eigene Karte mit eigener Planung nach FSRS (`ts-fsrs`, `src/lib/zeichen/scheduler.ts`). Bewertet wird wie in Anki mit vier Tasten, darunter steht, wann die Karte wiederkommt (`comeback.ts`). Wo die Antwort feststeht (Töne, falsches Schreiben), bewertet die App selbst. „Schwer“ holt die Karte nach dem halben Abstand zurück, „Gut“ streckt den Abstand höchstens auf das 2,5-Fache, „Leicht“ auf das 4-Fache (wie Anki; FSRS allein springt weiter). Lernschritte in Minuten gibt es nicht.
- Von einem Wort kommen am Tag Schreiben und höchstens eine weitere Abfrage (`pickForWord`): Schreiben ist der Kern und wartet nie. Wurde ein Wort zuletzt fehlerfrei geschrieben, kommen seine Töne und sein Pinyin erst bei 80 statt 90 % Erinnerung (`CREDIT_RETENTION`).
- Suche (Lupe) über die geprüften Wörter, auf Wunsch auch im Wörterbuch, dessen Treffer getrennt, als „ungeprüft“ gekennzeichnet und ohne Aussprache erscheinen (`src/lib/zeichen/search.ts`). Wörter lassen sich markieren, ausblenden und in eigene Decks legen; eigene Decks lassen sich als Link teilen (`deck-share.ts`).
- Der Lernstand hängt am Wort, nicht am Deck. Eigene Decks speichern eine Kopie jedes Worts; geprüfte Wörter liest die App trotzdem immer aus den aktuellen Wortlisten. Die Übung zählt für die Tagesserie, gibt aber keine XP.

Technisch: Schreibfläche aus Momozì (Hanzi Writer mit Strichdaten aus hanzi-writer-data, Arphic Public License, samt den Anpassungen für Handballen und Apple Pencil). Die Strichdaten liegen unter `strokes/` auf der eigenen Seite (`vite.config.ts`), die der nächsten Zeichen werden vorgeladen und offline gespeichert. Die Inhaltsprüfung kontrolliert, dass es für jedes Zeichen in `write` Strichdaten gibt (`scripts/content/stroke-rules.ts`).
