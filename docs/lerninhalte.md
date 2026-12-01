# Lerninhalte und Lernpfad

So sind Lektionen, Sätze, Grammatik und Aussprache in Momozì 2 aufgebaut, wie die Inhaltsprüfung sie kontrolliert und wie die App daraus Übungen macht. Die Typen stehen in `src/lib/content.ts`, die Prüfregeln in `scripts/content/course-rules.ts`.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `content/hsk<N>/lessons.json` | Einheiten und Lektionen einer HSK-Stufe in Pfad-Reihenfolge |
| `content/hsk<N>/sentences.json` | alle Sätze der Stufe |
| `content/hsk<N>/grammar.json` | Grammatikpunkte der Stufe, auf Deutsch erklärt |
| `content/hsk<N>/grammar-practice.json` | weitere Übungssätze je Grammatikpunkt aus späteren Teilen und Lektionen für „Üben“ → Grammatik, siehe „grammar-practice.json“ |
| `content/hsk<N>/stories.json` | Geschichten der Stufe: kurze erzählte Lesetexte mit Verständnisfragen, siehe „Training, Geschichte, Gespräch und Podcast“ |
| `content/hsk<N>/conversations.json` | Gespräche der Stufe: Rollenspiele in Alltagssituationen (nach dem Weg fragen, bestellen …) mit Verständnisfragen |
| `content/hsk<N>/podcasts.json` | Podcast-Skripte der Stufe: wenige Hörtexte für zwei Stimmen mit Verständnisfragen, Aufnahmen kommen später |
| `content/hsk<N>/exam.json` | Lesetexte für den Abschlusstest der Stufe, siehe „Abschlusstest“ |
| `content/hsk<N>/word-parts.json` | Zerlegung von Wörtern aus mehreren Zeichen für die Karte „Neues Wort“ (你好 → 你 du + 好 gut), siehe „word-parts.json“ |
| `content/extra-words.json` | Wörter außerhalb der HSK-Listen (Namen, Länder, Sprachen, Alltagswörter), siehe „Zusatzwortschatz“ |
| `content/toene.json` | Seite „Töne“ im Tab „Üben“: Erklärung der Töne, Tonpaare, Tonänderungen, Wörter für die Hörübung |
| `content/pinyin.json` | Bereich „Pinyin üben“ im Tab „Üben“: Etappen mit Aussprachehilfen und Hörübungen, siehe „pinyin.json“ |
| `content/momo.json` | Momos Hinweise: kurze Erklärungen, wenn in der App etwas zum ersten Mal drankommt, siehe „momo.json“ |

Wörter werden überall mit ihrem Wortschlüssel angegeben: `Zeichen|Zahlen-Pinyin` in der Grundform der Wortliste, klein, ü als v, neutraler Ton 5 (`你好|ni3 hao3`, `女儿|nv3 er2`, `保罗|bao3 luo2`). Die Wörter selbst kommen aus den geprüften HSK-Listen (`public/data/words/`) oder aus `extra-words.json`.

## Prüfvermerk und Freigabe

Jede Inhaltsart trägt einen Prüfvermerk `reviewed: { by, date }`: Wer hat Zeichen, Pinyin, Töne, Grammatik und Übersetzung geprüft, und wann. Ohne gültigen Vermerk erscheint nichts in der App.

Ein Vermerk von Claude allein (`"by": "Claude"`) heißt **Entwurf**: geprüft, aber vom Nutzer bzw. der Kursleitung noch nicht freigegeben. In der Prototyp-Phase erscheinen Entwürfe in der App, damit sie dort getestet werden können. Die Inhaltsprüfung listet sie im Abschnitt „Freigabe“ als Hinweis. Nach der Freigabe trägt `by` die Rolle der Person, die freigegeben hat (etwa „Kursleitung“), keine Namen, weil das Repo öffentlich ist.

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
- `icon` (optional, an der Einheit): Symbol im farbigen Kopf des Abschnitts dieser Einheit im Pfad, passend zum Thema (Visitenkarte, Haus, Ortsmarke, Schale, Uhr, Tasche, Drachen, Kamera in HSK 1). Erlaubt sind die Namen aus `src/lib/icons.ts`, eigene Zeichnungen im Stil der übrigen Symbole. Ohne `icon` steht dort nur Nummer und Titel.
- `goal` (optional, an der Einheit): ein, zwei Sätze, höchstens 160 Zeichen: grob, was man in der Einheit inhaltlich lernt („Du lernst …“), keine Aufzählung der Lektionstitel oder Wörter. Steht in der Übersicht, die ein Tipp auf den Kopf der Einheit im Pfad öffnet, unter „Was du lernst“. Ohne `goal` zeigt die Übersicht nur Umfang, weitere Schritte und Stand.
- Der Lehrplan zum Nachlesen (Optionen → Lehrplan, `src/lib/syllabus.ts`) entsteht aus denselben Daten: Einheiten, Lektionen mit `goal` und `scene`, neue Wörter und Grammatikpunkte mit ihrer Kurzfassung (`summary`); ein Tipp auf einen Grammatikpunkt öffnet seine ganze Karte (Abschnitt grammar.json). Er zeigt nur, was auch im Pfad steht, also nur geprüfte Lektionen.
- `goal`: ein Satz, höchstens 130 Zeichen: was man nach der Lektion kann („Du kannst …“, bei Tests „Du zeigst …“). Pflicht für jede Lektion; die App zeigt es im kleinen Lektionsfenster des Pfads unter dem Titel, zusammen mit den geschafften Teilen und dem Start-Knopf, und im Lehrplan.
- `scene` (optional): ein kurzer Satz, höchstens 100 Zeichen. Die Alltagsszene, in der die Sätze der Lektion spielen; die App zeigt sie im Lehrplan (Optionen → Lehrplan). Figuren und ausführliche Szenenbeschreibungen als Vorlage für neue Sätze: `docs/figuren-und-szenen.md`.
- `kind`: `neu` (neue Wörter, Grammatik und Sätze), `wiederholung` (der Test am Ende jeder Einheit, Titel „Test: <Einheit>“) oder `test` (Abschlusstest der Stufe). Eine Wiederholung hat keine neuen Inhalte, nur `review`; die Wörter holt die App aus den bisherigen Lektionen der Einheit. Der Abschlusstest hat weder `review` noch `parts` noch `drills`: Er stellt seine Aufgaben bei jedem Versuch selbst aus der ganzen Stufe zusammen (Abschnitt „Abschlusstest“). Dazu kommen die Knoten `training`, `geschichte`, `gespraech` und `podcast` ohne eigene Listen (Abschnitt „Training, Geschichte, Gespräch und Podcast“).
- `words`: neue Wörter aus der HSK-Stufe der Lektion. `extra`: neue Wörter aus anderen Stufen (vorgezogen) oder aus `extra-words.json`, mit Grenzen (Abschnitt „Zusatzwortschatz“). Beide gelten ab dieser Lektion als bekannt.
- `sentences`: Lernsätze (gleich selbst aus Bausteinen übersetzt, ohne sie vorher fertig zu zeigen, und geübt). `practice`: Übungssätze (nur geübt). `review`: früher eingeführte Sätze, die wiederkommen.
- `write` (optional): Wörter, deren Zeichen in dieser Lektion geschrieben werden (siehe „Zeichen schreiben“ unten).
- `drills` (optional): Lückenübungen. `gap` ist der Index in `words` des Satzes, `wrong` sind Wörter, die an dieser Stelle sicher falsch sind. Ablenker für Lücken gibt es nur von Hand, weil automatisch gewählte oft auch richtig wären (你是老师＿？ geht mit 吗 und mit 吧).
- `parts` (optional): Gliederung in Teile, kurze Übungseinheiten von etwa 5 bis 7 Minuten, die man einzeln durchläuft (wie die Lektionen bei Duolingo). Jeder Teil hat dieselben Listen wie die Lektion (`words`, `extra`, `grammar`, `sentences`, `practice`, `review`, jede optional). Die Teile zerlegen die Listen der Lektion der Reihe nach: Alle Teile hintereinander ergeben genau jede Liste der Lektion in derselben Reihenfolge; die Listen der Lektion bleiben also vollständig stehen. `drills`, `write`, `goal`, `scene` und `title` bleiben an der Lektion; eine Lücke gehört zum Teil, der ihren Satz enthält. Ohne `parts` ist die ganze Lektion ein Teil. Lesen über `partsOf` in `src/lib/content.ts`. Wiederholungslektionen gliedern nur `review`; der Abschlusstest hat keine Teile.
- `reviewed`: Prüfvermerk. Er deckt die Lektion und die Sätze, die sie einführt. Die App zeigt den Pfad nur bis zur ersten Lektion ohne gültigen Vermerk.

## Training, Geschichte, Gespräch und Podcast

Zwischen den Lektionen stehen in `lessons.json` weitere Knoten. Sie haben nur `id`, `kind`, `title`, `goal` und `reviewed`, keine eigenen Listen:

```json
{ "id": "h1-tr01", "kind": "training", "title": "Training", "goal": "Du übst Wörter und Sätze der ersten Lektionen.", "reviewed": { "by": "Claude", "date": "2026-11-29" } },
{ "id": "h1-st01", "kind": "geschichte", "title": "Wer ist Herr Wang?", "goal": "Du liest eine kurze Geschichte und verstehst sie.", "reviewed": { "by": "Claude", "date": "2026-11-29" } },
{ "id": "h1-cv01", "kind": "gespraech", "title": "Im Teehaus", "goal": "Du verstehst, wie man etwas zu trinken bestellt.", "reviewed": { "by": "Claude", "date": "2026-11-29" } }
```

- `training`: eine längere Übung zum Stoff seit dem letzten Training oder Test. Die App stellt sie aus vorhandenen Wörtern, Sätzen und Aufnahmen zusammen: jeder Grammatikpunkt des Abschnitts mit mindestens einem Lernsatz zum Bauen, neue Wörter bevorzugt, etwa anderthalbmal so lang wie ein Teil. Der Satzbau verteilt sich wie im Übungsblock einer Lektion über das ganze Training. Ein Training steht deshalb nur hinter mindestens einer neuen Lektion.
- `geschichte`: ein kurzer erzählter Text nur zum Lesen, mit Verständnisfragen. Es spricht nur der Erzähler, ohne Sprecher und Rollen; Dialoge gehören ins Gespräch. `id` ist die ID der Geschichte in `stories.json` derselben Stufe.
- `gespraech`: ein Rollenspiel in einer Alltagssituation (nach dem Weg fragen, bestellen, einkaufen, Taxi fahren) mit Verständnisfragen. `id` ist die ID des Gesprächs in `conversations.json`. Vorerst nur zum Lesen. Die Aufnahmen kommen später, je Sprecher mit seiner Stimme (`voice`), sobald die Hauptstimme gut klingt und es eine passende männliche Stimme gibt.
- `podcast`: ein Hörtext für zwei Stimmen mit Verständnisfragen. `id` ist die ID des Skripts in `podcasts.json`. Podcasts gibt es nur wenige. Ihre Aufnahmen kommen wie bei den Gesprächen später; bis dahin bleibt der Knoten ein Platzhalter („kommt später“): blass, ohne Start-Knopf, er hält im Pfad nichts auf und zählt nicht zum Stand der Stufe.
- Die Knoten-IDs teilen sich den Namensraum mit den Lektions-IDs, jede gibt es nur einmal. Jeder Text steht also genau einmal im Pfad.
- Zeichen-Knoten (`zeichen`, „Zeichen schreiben“) stehen nicht in `lessons.json`, der Pfad fügt sie selbst ein (`zeichenNodes` in `src/lib/content.ts`): je Einheit einer, in einer langen Einheit (ab sechs neuen Lektionen) zwei. Jeder lässt ein paar Wörter aus `write` der Lektionen davor schreiben, reihum aus jeder Lektion, höchstens fünf Wörter mit zusammen acht Zeichen (`zeichenWords`). Er steht hinter dem Training der Einheit (bei zweien hinter den letzten beiden), erst nach der nächsten Lektion, damit zwei Übungen nicht direkt aufeinanderfolgen; ohne Training mit Wörtern davor steht er vor dem Test der Einheit. Einheiten ohne `write` bekommen keinen. Die Runde läuft unter „Zeichen üben“ (`#/zeichen/pfad`, siehe dort), zählt im Pfad wie ein Training (XP, sperrt die Schritte danach) und trägt die id des Trainings bzw. der Einheit mit `-zeichen`.

Im Pfad (Reihenfolge: `pathSteps` in `src/lib/content.ts`, Zustand: `stepStates` in `src/lib/progress.ts`):

- Der Pfad ist ein Weg zum Scrollen: Jede Einheit ist ein Abschnitt mit farbigem Kopf (Einheit, Titel, Symbol `icon`) in ihrer eigenen Farbe (`--unit-1` bis `--unit-8` in `src/app.css`, ab Einheit 9 wieder von vorn; `unitHue` in `src/lib/colors.ts`). Lektionen, Trainings, Geschichten und Gespräche zeigen beim Üben dieselbe Farbe (Knöpfe, Balken, Auswahl); die App selbst bleibt in Tusche mit wenig Siegelrot wie im App-Symbol (aktueller Tab, Schalter, Auswahl, Stempel am Ende einer Lektion); was unter „Üben“ zu keiner Einheit gehört (Wiederholen, Töne, Zeichen üben, Sprechen), übt in diesem Siegelrot. Ein Weg schlängelt sich durch die großen Knoten, in jeder Einheit anders und nicht als gleichmäßige Welle (`trailOffsets` in `src/lib/trail.ts`: Bögen verschiedener Weite, Länge und Gangart, mal ein Schlenker oder ein Bogen nach innen, aber nie zweimal nacheinander auf derselben Seite und erst, wenn der Weg schon auf beiden Seiten war; benachbarte Einheiten schwingen zuerst zu verschiedenen Seiten; Trainings, Geschichten, Gespräche und Podcasts liegen als Stationen außen am Scheitel, Zeichen-Knoten wie Lektionen weiter innen, der Test am Ende steht wie der erste Knoten in der Mitte). Die Beschriftung (Titel und eine kleine Zeile wie „Lektion 4“ oder „Geschichte“) steht auf der Seite mit mehr Platz. Der Weg ist bis zum nächsten offenen Knoten dunkelgrau, danach hellgrau (`--trail-on`, `--trail-off`). Geschafft: gefüllt. Ein kleines Siegel 好 oben rechts gibt es sparsam, nur am bestandenen Test einer Einheit und am bestandenen Abschlusstest, also einmal je Einheit (`hasStamp` in `src/lib/stamp.ts`; ein Stempel an jeder Lektion war zu viel); es ist je Knoten etwas anders gedreht und versetzt (`stampPose`, fest je Knoten, damit es beim Wiederkommen gleich aussieht); als Nächstes: mit einem Lichthof, der langsam atmet, und „Als Nächstes“; gesperrt: grau statt in der Farbe der Einheit, mit einem kleinen grauen Schloss unten rechts (nicht bei „kommt später“); Lektionen mit mehreren Teilen haben einen Ring mit einem Abschnitt je Teil. „Bewegung reduzieren“ hält den Lichthof still. Kommt man aus einer Lektion oder einem anderen Knoten zurück in den Pfad, bewegt sich einmal, was seitdem geschafft ist (`src/lib/path-return.ts`, Vergleich mit dem Stand beim letzten Verlassen des Pfads, nur im Speicher): Der neue Abschnitt im Ring wächst über seiner grauen Spur, ein neu bestandener Test bekommt seinen Stempel aufgedrückt, dann tuscht sich der Weg bis zum nächsten Knoten (höchstens drei Abschnitte), und der springt kurz auf. Beim ersten Öffnen nach dem Start der App bleibt alles still. Der Kopf einer Einheit bleibt beim Scrollen oben unter der Kopfzeile stehen, bis der Kopf der nächsten Einheit ihn hinausschiebt. Beim Öffnen steht der nächste Knoten etwa in der Mitte des Bildschirms.
- Über dem Weg stehen keine Knöpfe: Man tippt auf einen Knoten, das kleine Fenster zeigt Lernziel, geschaffte Teile und den Start-Knopf („Teil 1 von 4 starten“, „Weiter mit Teil 2 von 4“). Bei einer geschafften Lektion heißt er „Wiederholen“ und bringt eine gemischte Runde aus allen Teilen; Trainings und Tests heißen dann „Noch einmal üben“, Geschichten und Gespräche „Noch einmal lesen“. Beim Abschlusstest heißt er „Zur Prüfung“, nach dem Bestehen „Noch einmal ablegen“. Fällige Wörter und Sätze wiederholt man im Tab „Üben“ (Abschnitt „Gedächtnis“ unten). Die kleinen Fenster des Pfads (Lektion, Einheit, HSK-Stufe, Serie, XP) sitzen am Handy unten, tragen oben einen Griff und lassen sich am Griff oder an der Kopfzeile nach unten wegwischen (`src/lib/sheet-swipe.ts`: weit genug oder schnell genug gezogen schließt, sonst gleitet das Fenster zurück).
- Jeder Knoten zeigt das Symbol seiner Art: neue Lektionen alle dasselbe (ein Bleistift), Training eine Hantel, Geschichte ein Buch, Gespräch zwei Sprechblasen, Podcast Kopfhörer, Zeichen-Knoten das Zeichen 字 (wie die Kachel „Zeichen üben“). Der Test am Ende einer Einheit zeigt ein Klemmbrett mit Haken, der Abschlusstest der Stufe einen Pokal. Die Zeichnungen stehen in `src/lib/icons.ts`.
- Ein Knoten erscheint, wenn er einen gültigen Prüfvermerk hat und vor dem Ende des Pfads steht (der Pfad endet vor der ersten Lektion ohne Vermerk). Geschichte, Gespräch und Podcast brauchen zusätzlich einen geprüften Text.
- Ein Knoten zählt wie eine Lektion mit einem Teil. Dran ist der erste offene Schritt hinter dem zuletzt geschafften; was davor offen blieb (etwa ein Training, das es beim Lernen noch nicht gab), bleibt frei und hält nichts auf.
- Übersicht einer Einheit (`unitOverview` in `src/lib/syllabus.ts`): Ein Tipp auf den Kopf einer Einheit öffnet ein kleines Fenster mit dem Umfang (Lektionen, neue Wörter, Grammatikpunkte), was man lernt (`goal` der Einheit, falls vorhanden), den weiteren Schritten (Trainings, Geschichten, Gespräche, Tests) und dem eigenen Stand; „Mehr im Lehrplan“ öffnet den Lehrplan bei dieser Einheit (`#/lehrplan?einheit=…`).
- Vorspringen (`src/lib/placement.ts`): Die erste Lektion einer noch gesperrten Einheit trägt unter ihrer Beschriftung „Springen“ (Symbol: ein Bogen über drei Punkte). Ein Tipp darauf öffnet „Zu Einheit N springen?“, ebenso der Knopf „Zu Einheit N springen“ im Fenster der übrigen gesperrten Knoten dieser Einheit (dort steht statt des Start-Knopfs links ein grauer Knopf mit Schloss, daneben der Sprung; gesperrte Knoten der laufenden Einheit zeigen nur den grauen Knopf „Gesperrt“ mit einer kurzen Erklärung darunter), mit zwei Wegen: ein freiwilliger Einstufungstest (`#/einstufung?ziel=…`) oder „Ich weiß, was ich tue“, direkt springen. Der Test fragt je übersprungener Einheit mit offenen Lektionen Wörter und Sätze daraus ab (je Einheit 2 bis 6 Aufgaben, zusammen höchstens etwa 20, etwa zur Hälfte Sätze), Einheit für Einheit, ohne Wiederholung nach Fehlern und ohne Sprechübungen. Ab 80 % beim ersten Versuch ist er bestanden; sonst empfiehlt er die erste Einheit, in der es weniger war, und man kann trotzdem springen oder bleiben. Er bringt XP und zählt für die Tagesserie wie eine Wiederholung. Nach dem Sprung ist der erste Schritt der Zieleinheit dran; alles davor bleibt offen, bringt keine XP und zählt nicht als geschafft. Beim Sprung nach einem Test kommen die Antworten zu Übersprungenem in die Lernkartei. Gespeichert wird nur die Zieleinheit (`meta`, Schlüssel `jump`); „Lernstand zurücksetzen“ löscht sie mit.
- Der Weiter-Knopf am Ende einer Lektion oder eines Knotens führt zum nächsten Schritt („Zum Training“, „Zur Geschichte“, „Zum Gespräch“, sonst „Nächste Lektion“) und überspringt Podcasts ohne Aufnahme.

Geschichte und Gespräch öffnen die Leseansicht (`#/geschichte?id=…` bzw. `#/gespraech?id=…`, `src/views/Story.svelte`, Rechenlogik in `src/lib/story.ts`). Zuerst kommt eine kurze Startkarte: Art, Titel, Zahl der Sätze und Aufgaben, die Szene (`scene`), im Gespräch die eigene Rolle, und wie die Worthilfe geht; „Lesen“ startet. Über dem Text stehen dann nur der Titel und der Zähler der Worthilfen, damit nichts vom Text ablenkt; die Szene steht nur auf der Startkarte. Unten führt „Weiter zu den Aufgaben“ (nur Verständnisfragen: „Fragen“) zur ersten Aufgabe. Jede Aufgabe ist ein eigener Bildschirm, in der Reihenfolge der Daten. Eine falsche Antwort wird markiert, und man versucht es noch einmal; nach der richtigen führt „Weiter“ zur nächsten Aufgabe, nach der letzten „Fertig“ zum Abschluss. Gezählt wird der erste Versuch. Solange eine Aufgabe offen ist, führt „Zurück zum Text“ zum Nachschlagen und „Zurück zu Aufgabe n“ wieder zur Aufgabe, ohne dass Antworten verloren gehen. Die Aufgabenformen:

- Verständnisfrage: eine Frage auf Deutsch mit 2 bis 4 Antworten. Bezieht sie sich auf eine Zeile (`at`), zeigt „Wo steht das?“ diese Zeile im Text markiert (kostet nichts).
- Lücke (`gap`): eine Zeile des Texts mit einer Lücke, darunter das fehlende Wort und zwei Ablenker in gemischter Folge, Pinyin wie beim gesuchten Wort. Wer zuerst falsch wählt, bekommt das gesuchte Wort als nicht gewusst in die Lernkartei.
- Reihenfolge (`order`): 3 bis 4 Zeilen des Texts in gemischter Folge (nie schon richtig); man tippt sie der Reihe nach an, nochmal antippen nimmt die Nummer zurück. Ist die Folge falsch, wackeln die Karten und es geht von vorn los.
- Wortpaare (`pairs`): 3 bis 5 Wörter aus dem Text, Zeichen links, Bedeutung rechts. Ein falsches Paar bringt beide Wörter als nicht gewusst in die Lernkartei.

Beim Lesen gibt es keine Übersetzung ganzer Sätze (sonst wäre es zu leicht). Ein Tipp auf ein Wort deckt erst sein Pinyin auf, wenn es dort nach der Pinyin-Stufe fehlt (kostet nichts), sonst seine Bedeutung: Das Wort wird markiert, seine Bedeutung steht gesammelt unter dem Text („Nachgeschlagen“), damit die Zeilen beieinander bleiben (`wordTap` in `src/lib/story.ts`). Bedeutungen gibt es höchstens drei je Text (`WORD_HELPS`, Zähler über dem Text); ein schon aufgedecktes Wort kostet nichts mehr, ein Tipp darauf lässt seine Bedeutung unten kurz aufleuchten. Jede Worthilfe zählt als Fehler (Trefferquote am Ende: Aufgaben beim ersten Versuch richtig von Aufgaben plus Worthilfen) und bringt ihr Wort als nicht gewusst in die Lernkartei (`readingResult`). Erst nach den Fragen lässt sich der Text mit Übersetzung nachlesen („Text mit Übersetzung lesen“ im Abschluss): Dort deckt ein Tipp auf eine Zeile erst das fehlende Pinyin auf, ein zweiter die Übersetzung (dazu `lit` und `note`), ein dritter schließt beides (`nextLineHelp`); fehlt kein Pinyin, kommt gleich die Übersetzung. Im Gespräch stehen die Zeilen als Sprechblasen: die Rolle der Lernenden (`role`) rechts wie eigene Nachrichten, alle anderen links. Der deutsche Name steht wie in einem Chat nur über der ersten Blase jedes Sprechers und wieder, wenn auf einer Seite jemand anderes spricht (`namedLines`). Ist der Sprecher eine der vier festen Figuren (Schlüssel `lena`, `xinyi`, `haoran`, `paul` in `speakers`), steht neben dem Namen klein ihr Kopf im Stil von Momo (`src/lib/momo/people.ts`); andere Sprecher wie der Passant bleiben ohne Kopf. Die Köpfe erscheinen nur dort, damit die Figuren nicht in den Vordergrund rücken. Ohne `role` steht, wer zuerst spricht, links, der Nächste rechts. Jede Zeile ist mit der Stimme ihres Sprechers vertont (Audiodatenbank, Abschnitt `sentences` unter der Zeilen-ID, `p` = `spoken`; Männerzeilen mit `v`): Neben der Sprechblase spielt ein kleiner Lautsprecher die Zeile, das gesprochene Wort leuchtet mit. Ohne eigene Aufnahme (etwa nach einer Änderung von `spoken`) fehlt der Lautsprecher; aus Wort-Aufnahmen zusammengesetzt wird hier nichts, damit die Stimmen zu den Sprechern passen. Unter „Speicher“ gehören die Aufnahmen der Gespräche zum Paket ihrer Stufe. Beim ersten Lesen läuft das Gespräch wie ein Chat ab: Die erste Nachricht kommt von selbst, jede weitere mit „Weiter“ (oder Enter); vor einer Nachricht des Gegenübers steht kurz eine Tipp-Anzeige („…“, je nach Länge 0,5 bis 1 s, ein Tipp zeigt sie sofort), eigene Nachrichten gleiten von rechts herein. Jede neue Nachricht spielt von selbst, wenn „Aussprache automatisch abspielen“ an ist und im Zahnrad nicht „Gerade nicht hören“ (gilt dort nur für das Gespräch). „Alles zeigen“ springt ans Ende (ohne abzuspielen). Ein „Alles abspielen“ gibt es bewusst nicht: Das erste Lesen spielt das Gespräch ohnehin Zeile für Zeile im eigenen Tempo vor. Geschichten bleiben ohne Vorlesen. Kehrt man später zum Text zurück (Nachschlagen während der Aufgaben, Nachlesen mit Übersetzung), steht alles auf einmal da. Bei „Bewegung reduzieren“ kommen die Nachrichten ohne Tipp-Anzeige. Köpfe für die Figuren gibt es bewusst nicht (Entscheidung des Nutzers: Figuren ohne Gesicht). Wird eine Worthilfe verbraucht, zuckt ihr Zähler kurz.

`stories.json`, `conversations.json` und `podcasts.json` haben denselben Aufbau, nur heißt die Liste `stories`, `conversations` bzw. `podcasts`. Eine Geschichte hat keine Sprecher:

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
- `speakers`: Schlüssel (Kleinbuchstaben) → `name` (chinesischer Name, nur Schriftzeichen, die an der Stelle des Knotens schon gelernt sind), `de` (deutscher Name oder Rolle, etwa „Verkäuferin“), `voice` (optional, `f` oder `m`, für die spätere Aufnahme). Ein Gespräch hat mindestens zwei Sprecher, eine Geschichte keinen (`{}`).
- `role` (nur im Gespräch, optional): Schlüssel des Sprechers, dessen Rolle die Lernenden übernehmen; seine Zeilen stehen rechts. Er steht in `speakers` und spricht mindestens eine Zeile.
- `lines`: Zeilen in der Form von Sätzen (`zh`, `words`, `spoken`, `de`, optional `lit` und `note`, kein `alt`) und mit derselben Prüfung: Zerlegung, gesprochenes Pinyin, nur Wörter, die an der Stelle des Knotens im Pfad bekannt sind. `who` ist der Schlüssel des Sprechers: Im Gespräch und im Podcast hat jede Zeile einen, in der Geschichte keine (dort spricht nur der Erzähler). Zeilen stehen nicht in `sentences.json`, damit sie nicht in Satzbau, Lernkartei oder Satzaufnahme landen, und gelten nicht als eingeführte Sätze.
- `questions`: die Aufgaben nach dem Text, in der Reihenfolge, in der die App sie stellt (Typen `TextTask` in `src/lib/content.ts`). Ohne `type` ist es eine Verständnisfrage auf Deutsch (es geht ums Verstehen, nicht ums Übersetzen); jeder Text hat mindestens eine. `q` ist die Frage, `options` sind 2 bis 4 verschiedene Antworten, `answer` ist die Stelle der richtigen Antwort (ab 0). `at` (optional): ID der Zeile, auf die sich die Frage bezieht (für „Wo steht das?“); Fragen mit `at` folgen dem Text. Dazu gibt es drei Aufgabenformen:
  - `{ "type": "gap", "line": "<Zeilen-ID>", "gap": <Stelle ab 0>, "wrong": [2 Wörter] }`: Lücke in einer Zeile dieses Texts, richtig ist `words[gap]` der Zeile. Das Wort steht in seiner Zeile nur einmal (sonst verrät sich die Lücke). Die zwei Ablenker sind verschiedene Wörter aus den Wortlisten, an der Stelle des Knotens schon gelernt, nicht das richtige Wort und nicht dieselben Zeichen, und sie machen den Satz sicher falsch, nicht nur inhaltlich. Wörter, die einander oft ersetzen können (`INTERCHANGEABLE` in `src/lib/lesson/distractors.ts`, etwa 想/要 oder 很/真), lehnt die Prüfung ab; eine gemeinsame Bedeutung allein nicht, denn gerade 两/二, 在/是, 吗/呢 oder 一点儿/有点儿 üben den Unterschied.
  - `{ "type": "order", "lines": [3 bis 4 Zeilen-IDs] }`: Zeilen dieses Texts in der richtigen Folge, so wie sie im Text stehen (die App mischt sie); keine zwei gleich lautend. Nur, wo Zeit oder Ursache die Folge festlegen.
  - `{ "type": "pairs", "words": [3 bis 5 Wörter] }`: Wörter, die im Text vorkommen, mit verschiedenen Zeichen und ohne gemeinsame Bedeutung (die App zeigt nur die erste Bedeutung).
- `reviewed`: Prüfvermerk des Texts. Ein geprüfter Knoten darf nur auf einen geprüften Text zeigen.

Wo die Knoten stehen und was die Texte dürfen (HSK 1, im Generator festgelegt):

- Training nach etwa 8 bis 15 neuen Übungsteilen, mindestens eins je Einheit, nie direkt vor dem Test. In HSK 1 sind das 9 Trainings.
- Eine Geschichte je Einheit, direkt vor dem Test. Ein Gespräch steht hinter der Lektion, mit der die Wörter seiner Szene vollständig sind; in HSK 1 sind es vier (nach dem Weg fragen, Frühstück bestellen, handeln, Taxi fahren). Podcasts gibt es nur ein bis drei je Stufe, jeder direkt nach einem Training; in HSK 1 sind es zwei. So bleibt es bei wenigen, übersichtlichen Texten je Stufe.
- Die Texte handeln von den festen Figuren (`docs/figuren-und-szenen.md`) und sind eigene Texte, keine Übernahmen aus anderen Lehrwerken oder Seiten.
- Sie nutzen nur Wörter und Grammatik, die bis zum Knoten eingeführt sind. Die Wörter kontrolliert die Inhaltsprüfung, die Grammatik nicht: Sie wird beim Schreiben gegen die bis dahin eingeführten Grammatikpunkte geprüft (zum Beispiel kein 了 nach dem Verb vor der Lektion, die es einführt).
- Die Texte sind kurz und einfach: Eine Geschichte hat 3 bis 6 kurze Zeilen, ein Gespräch 5 bis 8, ein Podcast 6 bis 10. Nach einer Geschichte kommen 5 Aufgaben: 2 Verständnisfragen, dann eine Lücke, eine Reihenfolge oder eine zweite Lücke und zum Schluss Wortpaare. Nach einem Gespräch oder Podcast kommen 2 Verständnisfragen.
- Im Gespräch spielen die Lernenden eine Figur (`role`), die mindestens zwei Zeilen spricht. Gespräch und Podcast haben genau zwei Sprecher, eine Frauen- und eine Männerstimme (`voice` `f` und `m`), damit sie später mit den beiden Stimmen der App vertont werden können.

## Abschlusstest

Am Ende jeder Stufe steht der Abschlusstest (`kind: "test"`, Symbol Pokal): ausdrücklich keine Lektion, sondern eine Prüfung über die ganze Stufe (`src/lib/exam.ts`, Seite `src/views/Exam.svelte` unter `#/pruefung?id=…`). Die App stellt die Aufgaben bei jedem Versuch neu aus allen Wörtern und Sätzen der Stufe zusammen, aus jeder Einheit etwa gleich viele (`planForExam` in `src/lib/lesson/setup.ts`):

| Teil | Aufgaben |
| --- | --- |
| Hören | 6 Wörter hören und die Zeichen wählen, 6 Sätze hören und die Bedeutung wählen |
| Lesen | 6 Sätze lesen und die Bedeutung wählen, 6 Lücken füllen (nur Sätze mit festen Ablenkern aus `drills`) |
| Lesetext | einen kurzen Text aus `exam.json` lesen und 4 Verständnisfragen beantworten |
| Satzbau | 8 Sätze nach der deutschen Vorgabe bauen, 4 nach dem Gehörten |

- Ablauf: Das Fenster im Pfad zeigt „Prüfung · 40 Aufgaben · etwa 30 Minuten“, danach kommt eine Startseite mit Umfang, Dauer und der Grenze zum Bestehen, damit niemand eine schnelle Lektion erwartet. „Prüfung starten“ stellt eine kleine Frage: mit oder ohne Pinyin („Traust du dich ohne?“, „Ohne Pinyin“ ist vorgewählt). Für HSK 1 und 2 nennt sie dazu, dass die offizielle Prüfung bisher Pinyin über die Zeichen setzt (`OFFICIAL_PINYIN_MAX_LEVEL`, belegt mit den offiziellen Probeprüfungen; für höhere Stufen und das neue Prüfungsformat ist nichts belegt). Die Wahl gilt für den ganzen Versuch, Pinyin steht dann über allen Zeichen oder über keinem; das Zahnrad zeigt sie nur an, und die Auswertung nennt sie.
- Teile: Vor jedem Teil steht ein kurzes Fenster („Teil 1 von 4“, Name, Zahl der Aufgaben, worum es geht: `EXAM_PART_INFO`), oben zeigt der Fortschritt ein Stück je Teil. Unten zeigt eine dezente Leiste die Aufgaben des laufenden Teils mit ihren Nummern im Test: Zu jeder Aufgabe bis zur erreichten kann man zurück und die Antwort ändern, die Übung zeigt die frühere Wahl wieder (`choice` der Antwort); überspringen lässt sich nichts. Nach der letzten Aufgabe eines Teils fragt das Fenster des nächsten Teils „Sicher weiter?“ (mit „Zurück“); danach ist der Teil abgeschlossen und nicht mehr zu erreichen. Nach dem letzten Teil kommt „Test abgeben?“. Offene Aufgaben (etwa ein geleerter Satzbau) nennt das Fenster; sie zählen als falsch.
- Während des Tests gibt es keine Rückmeldung: Die Wahl ist nur markiert, falsche Antworten kommen nicht noch einmal. Es gibt keine Übersetzung und kein Antippen von Wörtern, Bausteine spielen beim Antippen nichts, und Sätze zum Lesen werden nicht vorgespielt. Kein Zeitlimit. Der Lesetext steht vor seinen Fragen und lässt sich von jeder Frage aus wieder aufrufen („Text“). Jede Antwort ist gespeichert, sobald man die Aufgabe verlässt (`meta`, Schlüssel `exam:<Lektion>`: Aufgaben, Antworten je Aufgabe, erreichte Aufgabe `reached`, Pinyin-Wahl): Beim nächsten Öffnen geht es an derselben Stelle weiter (am Anfang eines Teils mit seinem Fenster), oder man fängt mit neuen Aufgaben neu an. Ohne Aufnahmen lässt sich der Test nicht starten; das hängt nicht an „Automatisch abspielen“.
- Wertung: ein Punkt je Aufgabe, bestanden ab 80 % (`EXAM_PASS`, also 32 von 40). Die Auswertung zeigt die Punkte insgesamt und je Teil, eine Einordnung (bereit für die offizielle HSK-Prüfung oder noch etwas üben), jeden Fehler mit der Lösung und zum Schluss den Lesetext mit Übersetzung. Bestanden schließt die Stufe ab; nicht bestanden bietet die zwei Einheiten mit den meisten Fehlern mit ihrem Training an (`#/lektion?einheit=<Einheit>`: ein Training über alle neuen Lektionen der Einheit), und ein neuer Versuch geht jederzeit, mit neuer Auswahl. Gesperrt wird nichts. Alle Antworten kommen in die Lernkartei.
- Ohne Lesetexte entfällt der Teil Lesetext (36 Aufgaben in drei Teilen, bestanden ab 29).

`content/hsk<N>/exam.json` enthält die Lesetexte, `{ "level": 1, "readings": [ … ] }`. Jeder Eintrag ist aufgebaut wie eine Geschichte in `stories.json` (reiner Erzähltext ohne Sprecher, `speakers` `{}`), mit IDs `h<N>-pr<NN>`, 6 bis 8 Zeilen und genau 4 Verständnisfragen ohne `type` und ohne `at`. Die Zeilen nutzen nur Wörter, die bis zum Abschlusstest gelernt sind, und Grammatik der Stufe. Je Versuch nimmt die App einen geprüften Text, nach Möglichkeit nicht denselben wie beim letzten Mal (`meta`, Schlüssel `exam-last:<Lektion>`), und zeigt die Übersetzungen erst in der Auswertung.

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
- `spoken`: Pinyin, wie der Satz gesprochen wird. Wörter durch `/`, Silben durch Leerzeichen, Satzzeichen `, . ? ! : ;` als eigene Teile, Zahlentöne wie gesprochen: 3.-Ton-Sandhi auch über Wortgrenzen, Wechsel bei 一 und 不, neutrale Töne. Erhua als eigene Silbe `r5`. Aus `spoken` entstehen die Satzaufnahmen.
- Angezeigt wird das Pinyin je Zeichen mit den gesprochenen Tönen; nur der 3.-Ton-Sandhi wird wie in Lehrbüchern nicht angezeigt (你好 zeigt nǐ hǎo, die Aufnahme spricht ní hǎo).
- `de`: deutsche Übersetzung, eindeutig innerhalb der Stufe. Weil Lernsätze nicht vorgestellt werden, muss sie allein zum Satz führen; Hinweise in Klammern („(höflich)“, „(zur Lehrkraft)“) unterscheiden ähnliche Sätze. `lit` (optional): wörtliche Übersetzung. `note` (optional): Hinweis. Beide zeigt die Rückmeldung nach der ersten Antwort zum Satz. `alt` (optional): weitere richtige Wortstellungen mit denselben Wörtern, die beim Satzbauen gelten. Eine durch Komma abgetrennte Anrede am Anfang oder Ende (丽娜，再见！) gilt an beiden Enden als richtig und braucht keinen `alt`-Eintrag.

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

Nach jeder Erklärung baut man in der App gleich Sätze mit genau dieser Regel, bevor die nächste kommt. Dafür stehen unter `examples` mindestens zwei Lernsätze (`sentences`) der Lektion, die den Punkt einführt. Ist ein Lernsatz Beispiel mehrerer Punkte derselben Lektion, gehört er zum letzten davon, damit keine Regel vor ihrer Erklärung gebaut wird (`sentencesByGrammar` in `src/lib/content.ts`, genutzt von Prüfung und Ablauf). Kultur-Einschübe zählen dabei wie Grammatik.

Kultur-Einschübe (etwa wie chinesische Namen aufgebaut sind) stehen in derselben Form in `grammar.json`, mit einem Titel, der mit „Kultur:“ beginnt. Die App zeigt sie mit der Überschrift „Kultur“ statt „Grammatik“ und den Titel ohne die Vorsilbe.

Nachschlagen und gezielt üben (`src/lib/grammar.ts`): Unter „Üben“ → Grammatik stehen alle Grammatikpunkte und Kultur-Einschübe, die man im Lernpfad schon hatte (der Teil, der sie erklärt, ist geschafft), nach Einheiten in der Reihenfolge des Pfads; im Lehrplan lässt sich jeder Punkt antippen. Beide öffnen die ganze Karte im Fenster, mit demselben Beispiel wie in der Lektion und der Lektion, aus der der Punkt stammt. Von dort startet eine Runde zu diesem Punkt (`#/grammatik/ueben?id=…`, `planForGrammar` in `setup.ts`, `planGrammar` in `plan.ts`): seine `examples` und seine weiteren Übungssätze aus `grammar-practice.json`, soweit man sie im Lernpfad schon hatte und sie aus mindestens zwei Wörtern bestehen, je Runde höchstens sechs in neuer Auswahl und Reihenfolge, dazu die Lücken (`drills`) dieser Sätze. Jeder Satz wird einmal verstanden und nach der Übersetzung gebaut; solange Zeit ist (etwa vier Minuten), kommen nach dem Gehörten bauen, auf die andere Art verstehen und Lücken dazu. Keine Wortabfragen und keine Sprechübungen. Bilden kommt höchstens doppelt so oft wie Verstehen und nie mehr als zweimal am Stück (`interleave`); beim Verstehen stehen zuerst die anderen Sätze desselben Punkts zur Wahl, man muss also genau lesen. Die Runde zählt wie eine freie Wiederholung (XP, Tagesserie, Lernkartei). Im Testmodus „Alle Lektionen freischalten“ stehen alle Punkte bereit. Die Inhaltsprüfung plant für jeden Punkt die Runde gleich nach dem Teil, der ihn erklärt, und für Punkte mit weiteren Übungssätzen noch einmal mit dem ganzen Pfad geschafft (`scripts/content/plan-rules.ts`): Sie darf nicht leer sein und hält die Regeln für Satzbau in den Runden ein.

**Pinyin in den Texten.** Mit eingeschalteter Pinyin-Anzeige steht über dem Chinesischen in Titel, Kurzfassung, Erklärung, Mustern und Stolperfallen Pinyin, wie überall in der App über den Zeichen (`src/lib/zh-text.ts`). Es kommt der Reihe nach aus:

1. Pinyin in Klammern direkt hinter der Stelle: „关系 (guānxi)“. Mit Pinyin über den Zeichen blendet die App die Klammer aus. Als Lesung zählt nur reines Pinyin mit Tonzeichen und genau einer Silbe je Zeichen (Erhua-r bei 儿: „哪儿 (nǎr)“); „们 (men, neutraler Ton)“ bleibt Text und wird angezeigt.
2. Ein Satz des Kurses mit denselben Zeichen: Pinyin wie beim Satz.
3. Wörter der geprüften Listen: möglichst wenige Wörter, bei Gleichstand Wörter des Kurses (HSK-Listen bis zur Stufe des Punkts und Zusatzwörter), sonst die übrigen HSK-Listen. Wie bei Sätzen mit den gesprochenen Tönen von 一 und 不 und dem leichten 个, ohne 3.-Ton-Sandhi.

Lässt sich das Pinyin nicht eindeutig bestimmen (ein Zeichen steht in keiner Liste, ein Wort hat mehrere Lesungen, bei 一点 hängt der Ton von der Bedeutung ab), ist das ein Fehler der Inhaltsprüfung; Abhilfe ist Pinyin in Klammern dahinter. Ausgenommen ist 儿 allein: Gemeint ist das Zeichen als Endung (Erhua), es bleibt ohne Pinyin. Ein Wort bricht dabei nicht über zwei Zeilen, und alle Zeilen haben denselben Abstand, ob mit Pinyin oder ohne.

## grammar-practice.json

Weitere Übungssätze je Grammatikpunkt für die Runde unter „Üben“ → Grammatik. Die `examples` in `grammar.json` stammen aus dem Teil, der den Punkt erklärt, und reichen für ein paar Runden; später im Pfad kommen viele Lern- und Übungssätze, die denselben Punkt wieder nutzen. Diese Datei ordnet sie den Punkten zu (Typen `GrammarPracticeFile` in `src/lib/content.ts`):

```json
{
  "level": 1,
  "practice": [
    { "grammar": "h1-g05", "sentences": ["h1-l03-s09", "h1-l03-s10"], "reviewed": { "by": "Claude", "date": "2026-12-01" } }
  ]
}
```

- Jeder Eintrag nennt einen Grammatikpunkt und seine weiteren Sätze, jeder Punkt höchstens einmal. Der Satz muss den Punkt wirklich üben (bei 呢 etwa „und du?“ oder „wo ist …?“ oder „gerade“, bei 了 Änderung oder Abschluss); Zweifelsfälle bleiben weg. Das ist eine sprachliche Entscheidung und steht im Prüfvermerk des Eintrags, ohne Vermerk erscheint er nicht.
- Die Sätze kommen nicht vor dem Teil, der den Punkt erklärt (sonst nutzten sie ihn, bevor er erklärt ist), stehen nicht schon unter seinen `examples` und bestehen aus mindestens zwei Wörtern.
- In eine Runde kommen nur Sätze aus Teilen, die man schon geschafft hat (`learnedContent` in `src/lib/grammar.ts`). Ein Satz aus Lektion 20 übt den Punkt also erst, wenn man dort war, und bringt keine unbekannten Wörter mit. Zuerst stehen die `examples`, dann die weiteren Sätze; die Runde wählt daraus wie gewohnt höchstens sechs.
- Auch der Lernpfad nutzt die Zuordnung für Abwechslung: Teile neuer Lektionen bringen Sätze zu Regeln früherer Lektionen mit, „Wiederholen“ einer Lektion Sätze zu ihren Regeln aus anderen, schon geschafften Lektionen (siehe „Wie eine Lektion abläuft“).

## word-parts.json

Auf der Karte „Neues Wort“ gibt es jedes Zeichen nur einmal: Es schreibt sich beim Erscheinen selbst (Strichfolge, das ganze Wort in etwa 1,5 s) und geht dann weich in die Druckschrift über, die man überall sonst sieht; das geschriebene Zeichen liegt dabei genau auf dem gedruckten (`src/lib/ink-fit.ts`). Ein Tipp auf ein Zeichen schreibt es ruhig noch einmal, die Pinsel-Taste neben dem Lautsprecher das ganze Wort. Bei „Bewegung reduzieren“ und wenn in den Optionen „Strichfolge bei neuen Wörtern“ aus ist (Einstellung `strokeIntro`, standardmäßig an) steht gleich die Druckschrift da, die Strichfolge kommt nur auf Tipp oder über die Pinsel-Taste. Bei Wörtern aus mehreren Zeichen steht unter den Zeichen klein, was jeder Teil im Wort bedeutet. Das schlägt die Brücke zu „Wörtlich: …“ in der Rückmeldung und hilft beim Merken (电脑 Strom + Gehirn).

```json
{ "level": 1, "reviewed": { "by": "Claude", "date": "2026-11-30" },
  "words": {
    "你好|ni3 hao3": [["你", "du"], ["好", "gut"]],
    "出租车|chu1 zu1 che1": [["出租", "vermieten"], ["车", "Wagen"]],
    "一点儿|yi4 dian3 r5": [["一", "eins"], ["点", "Punkt"], ["儿", "(r-Endung)"]] } }
```

- `words`: Wortschlüssel → Teile in Wortfolge, je Teil `[Zeichen, Bedeutung]`. Zusammen ergeben die Teile genau die Zeichen des Wortes. Ein Teil ist meist ein Zeichen, kann aber ein Teilwort sein, das man als Ganzes kennt (出租 vermieten, 朋友 Freund, 星期 Woche); seine Kästchen stehen dann zusammen.
- Die Bedeutung sagt, was der Teil in diesem Wort bedeutet, kurz (höchstens 18 Zeichen, passt unter ein Kästchen), ohne chinesische Zeichen. Reine Funktion steht ganz in Klammern und erscheint kursiv: `(Mehrzahl)` (们), `(Zählwort)` (个), `(Nachsilbe)` (子 in 桌子), `(r-Endung)` (儿 in 哪儿), `(Vorsilbe)` (老 in 老师).
- Nur Wörter, bei denen die Zerlegung hilft und nicht in die Irre führt. Undurchsichtige Wörter (对不起, 什么, 知道) und Verdopplungen (哥哥, 妈妈) bleiben ohne Eintrag; ihre Karte zeigt nur die Strichfolge.
- `npm run check:content` prüft: Wort aus den HSK-Listen oder Zusatzwörtern mit mehreren Zeichen, mindestens zwei Teile, Teile ergeben das Wort, Bedeutungen kurz und deutsch, Prüfvermerk (`scripts/content/parts-rules.ts`). Ob eine Bedeutung stimmt, prüft der Mensch.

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
- Die App zeigt beim neuen Wort die eigentliche HSK-Stufe, bei einem vorgezogenen Wort mit dem Zusatz „vorgezogen“ (HSK 2 · vorgezogen), sonst „Zusatzwort“. Die Wortsuche unter „Zeichen üben“ (Lupe oben) findet Zusatzwörter mit dem Abzeichen „Zusatzwort“, getrennt vom ungeprüften Wörterbuch. Namen (`k: name`) stellt die App beim ersten Vorkommen vor, fragt sie aber nie als eigenes Wort ab (auch nicht als Ablenker oder in „Finde die Paare“); geübt werden sie nur in Sätzen. XP zählen pro Teil einer Lektion, Zusatzwörter ändern daran nichts. Ein vorgezogenes Wort gilt ab seiner Lektion als bekannt und wird in seiner eigenen Stufe nicht noch einmal eingeführt.
- Aufnahmen: Alle HSK-Wörter haben schon eine; neue Zusatzwörter brauchen eine eigene in der Audiodatenbank.

## toene.json

Die Töne werden im Tab „Üben“ unter „Töne“ erklärt und geübt; daneben steht „Zeichen üben“. In den Lektionen stehen nur die konkreten Regeln am Beispiel der Wörter, die gerade dran sind (etwa warum 你好 ní hǎo klingt).

```json
{ "reviewed": { "by": "Claude", "date": "2026-11-28" },
  "intro": ["Im Chinesischen trägt jede Silbe …"],
  "tones": [ { "tone": 1, "title": "1. Ton", "mark": "ā", "text": "hoch und gleichbleibend …", "examples": ["他|ta1", "书|shu1"] } ],
  "marks": ["Auf a oder e, wenn eines davon in der Silbe ist: hǎo, xiè, mài."],
  "pitfalls": ["Die Satzmelodie darf die Töne nicht überdecken. …"],
  "contrasts": [ { "words": ["买|mai3", "卖|mai4"] } ],
  "rules": [ { "title": "Zwei 3. Töne", "text": "… 你好 klingt ní hǎo …", "examples": ["你好|ni3 hao3"] } ],
  "practice": ["八|ba1", "茶|cha2", "好|hao3", "是|shi4"] }
```

- `tones`: die vier Töne und der neutrale Ton (`tone` 5), jeder genau einmal, mit Beispielwörtern zum Anhören. Spielt ein Beispiel, läuft auf der Tonkurve der Karte ein Punkt mit, solange die Stimme klingt (ohne die Stille am Rand der Aufnahme, `contourMotion` in `src/lib/tones.ts`); beim neutralen Ton tippt der Punkt einmal an, wenn die leichte Silbe kommt. Bei „Bewegung reduzieren“ bleibt die Kurve still.
- `contrasts`: Wörter, die sich nur im Ton unterscheiden. `rules`: Tonänderungen mit Beispielen, deren Aufnahme die Änderung mitspricht.
- `marks` und `pitfalls` (optional): wo das Tonzeichen steht, typische Fehler.
- `practice`: einsilbige Wörter im 1. bis 4. Ton für die Hörübung (`#/toene-ueben`). Eine Runde nimmt 10 Wörter mit Aufnahme, die Töne möglichst gleich oft; falsch erkannte Wörter kommen am Ende der Runde noch einmal. Die Hörübung zählt für die Tagesserie, gibt aber keine XP.

Ohne Prüfvermerk zeigt die App den Bereich nicht. Typen und Rechenlogik: `src/lib/tones.ts`.

## pinyin.json

„Pinyin üben“ im Tab „Üben“ (`src/views/pinyin/`) hat zwei Reiter: **Lernen**, ein kurzer eigener Pfad in Etappen, und **Tabelle**, die große Silbentabelle zum Anhören. Die Töne erklärt der Bereich „Töne“; der Pinyin-Pfad verweist nur dorthin.

```json
{ "reviewed": { "by": "Claude", "date": "2026-11-30" },
  "intro": ["Pinyin schreibt Chinesisch mit lateinischen Buchstaben, …"],
  "units": [ { "id": "anlaute", "title": "Anlaute", "text": "Der Konsonant am Anfang der Silbe.", "focus": "initial",
    "stages": [ { "id": "b-bis-l", "title": "b p m f d t n l", "glyph": "b p", "goal": "Der Hauch unterscheidet b von p und d von t.",
      "sounds": [ { "sound": "b", "text": "Ohne Hauch, wie p in „Spiel“", "more": "Stimmlos und ohne Luftstoß, …", "examples": ["ba1", "bai2"] } ],
      "listen": [ ["bai2", "pai2"], ["bao1", "pao1"] ],
      "spell": [ { "say": "ju3", "wrong": ["jv3"] } ] } ] } ] }
```

- Silben mit Ton stehen als Schlüssel wie im Abschnitt `syllables` der Audiodatenbank: klein, Tonziffer 1–4, ü als v nur dort, wo die Punkte geschrieben werden (`ba1`, `lv4`, `nve4`, aber `ju3`, `yue4`). Erlaubt sind nur Silben der Silbentabelle (`src/lib/pinyin-table.ts`).
- `units`: die Teile des Pfads. `focus` sagt, was sie üben: `initial` (Anlaute), `final` (Auslaute) oder `spelling` (Schreibregeln). Zusammen erklären die Anlaut- und Auslaut-Etappen jeden Anlaut und Auslaut der Tabelle (`-i` darf bei den Schreibregeln stehen).
- `stages`: lieber wenige Etappen mit mehreren Lauten als viele kleine (Wunsch des Nutzers vom 30.11.2026). `glyph` ist das Kürzel im Knoten (höchstens 5 Zeichen), `goal` ein Satz unter dem Titel, `intro` und `tip` optional. `sounds` sind die Laute oder Regeln mit Beispielsilben zum Antippen; in Anlaut- und Auslaut-Etappen enthält jedes Beispiel genau diesen Laut.
- Wenig Text auf den ersten Blick: `text` ist die kurze Aussprachehilfe für Deutschsprachige, die immer zu sehen ist; `more` (optional) erklärt genauer und erscheint erst auf Antippen. Höchstgrenzen: `text` 45 Zeichen, `goal` 90, `text` eines Teils 60, `intro` zusammen 260, höchstens 3 Beispielsilben je Laut (eine Zeile auf dem Handy).
- `listen`: Gruppen von zwei bis vier Silben im selben Ton. Eine erklingt, man wählt, welche („Welche Silbe hörst du?“). In Anlaut-Etappen unterscheiden sie sich nur im Anlaut, in Auslaut-Etappen nur im Auslaut.
- `spell` (optional): „Wie schreibt man, was du hörst?“: `say` erklingt, daneben stehen falsche Schreibweisen im selben Ton, die keine gültigen Silben sind (`jv3` für jǚ).

Eine Etappe zeigt erst ihre Laute, dann eine Runde von höchstens 10 Aufgaben, reihum aus den Gruppen gezogen; nur Silben mit Aufnahme erklingen (`drillItems` in `src/lib/pinyin-course.ts`), jede Etappe braucht dafür mindestens 6 verschiedene. Falsche Antworten kommen am Ende der Runde noch einmal. Die Runde zählt für die Tagesserie, gibt keine XP und hakt die Etappe ab (meta `pinyin` in IndexedDB; Einträge zu Etappen, die es nicht mehr gibt, zählen nicht). Alle Etappen sind offen; die erste noch nicht geschaffte trägt „Als Nächstes“. Der Weg zum Bereich „Töne“ steht klein am Ende des Pfads.

Die Silbentabelle (`src/lib/pinyin-table.ts`) leitet sich aus der Silbenliste `src/lib/syllables.ts` ab, ohne die silbischen Nasale (m, n, ng, hm, hng) und ohne lo, yo und cei: 410 Silben, Anlaute als Spalten, Auslaute als Zeilen. Eine Silbe antippen spielt sie einmal, normal gesprochen; die vier Töne übt der Bereich „Töne“ (Wunsch des Nutzers vom 30.11.2026). Gespielt wird der gleichbleibende 1. Ton, solange die Aufnahme wenigstens die Silbe sicher trifft, sonst ein anderer Ton mit sicherer Aufnahme (`plainSyllableKey` in `src/lib/pinyin-table.ts`, Güte aus `w` und `q` im Abschnitt `syllables`). Silben ohne Aufnahme stehen blass.

Ohne Prüfvermerk zeigt die App den Bereich nicht. Prüfregeln: `scripts/content/pinyin-rules.ts`.

## momo.json

Momo, das Maskottchen der App (ein kleiner Roter Panda), erklärt Neues genau dann, wenn es zum ersten Mal drankommt, und jeden Hinweis nur einmal. In den Lernsätzen kommt er nicht vor. Wann welcher Hinweis kommt, legt die App fest (`src/lib/momo/hints.ts`); die Datei enthält die Texte.

```json
{ "reviewed": { "by": "Claude", "date": "2026-11-30" },
  "hints": [
    { "id": "lena", "where": "Lena wird zum ersten Mal vorgestellt (Lektion 1, Teil 2).", "pose": "erklaert", "word": "丽娜|li4 na4",
      "pages": [ { "title": "Das ist Lena", "text": "… heißt dort 丽娜 Lìnà … Mehr über chinesische Namen erfährst du in Lektion {lektion:h1-g80}." } ] } ] }
```

- `id`: einer der Hinweise der App, jeder genau einmal: `hallo` (allererstes Öffnen, oben im Lernpfad; Momo stellt sich vor, siehe unten), `grammatik` (erste Grammatikkarte, keine Kultur-Karte), `lena` (Lena wird vorgestellt), `lesen` (erste Geschichte, sobald der Text kommt), `pruefung` (Startseite des Abschlusstests), `pinyin` (erste Übung, in der bei der Pinyin-Stufe „Automatisch“ Pinyin fehlt), `sprechen` (erste Sprechübung), `zeichen`, `zeichenueben` und `woerterbuch` (unter „Zeichen üben“, siehe dort) sowie `einstieg` (auf Wunsch, siehe unten).
- `where`: wo und wann der Hinweis kommt, für die Durchsicht; erscheint nicht in der App.
- `pose`: Haltung `sitzt`, `erklaert` oder `freut` (Zeichnung: `src/lib/momo/figure.ts`). `wave`: Momo winkt beim Landen (beim ersten Hinweis und beim Einstieg). `word` (nur bei `lena`): das Wort, bei dessen Vorstellung Momo kommt.
- `pages`: eine oder zwei Seiten, ein Tipp blättert weiter. Die erste hat eine Überschrift `title` (höchstens 40 Zeichen); jeder `text` hat höchstens 420 Zeichen, damit die Sprechblase auf dem Handy Platz hat. Eine Seite kann eine eigene `pose` haben.
- Platzhalter halten Zahlen aktuell: `{lektion:<Grammatik-ID>}` (Nummer der Lektion, die den Punkt einführt), `{sprechpause}` (Minuten Pause nach „Gerade nicht“), `{bestehen}` (Prozent zum Bestehen des Abschlusstests), `{stufe}` (HSK-Stufe des Tests, nur im Hinweis `pruefung`). Lässt sich ein Platzhalter nicht füllen, kommt der Hinweis nicht.
- Chinesisch in den Texten sind Wörter aus den HSK-Listen oder `extra-words.json`; Pinyin mit Tonzeichen direkt dahinter passt zu den Zeichen.

Jeder Hinweis kommt bei seinem ersten Anlass, in einer Lektionsrunde also auch mehrere nacheinander (etwa erst die Sprechübung, dann die erste Grammatikkarte), aber nie zwei auf einmal und nie mitten in eine Antwort: Er kommt, wenn die Übung erscheint. Früher kam je Runde höchstens einer, und Sprechen und Pinyin ließen der ersten Grammatikkarte und Lena den Vortritt; so kam die Erklärung der Sprechübung erst in Teil 3 von Lektion 1, nach vier Sprechübungen ohne Erklärung. Im Einstufungstest kommt Momo nicht. Welche Hinweise schon kamen, merkt sich das Gerät. Einen Schalter zum Ausschalten gibt es bewusst nicht: Ein Tipp schließt den Hinweis, und er kommt nicht wieder. Zum Testen stehen in den Optionen neben „Alle Lektionen freischalten“ der Schalter „Momo jedes Mal zeigen“ (bei jedem Anlass, in einer Lektionsrunde jeder Hinweis einmal) und „Momos Hinweise zurücksetzen“. Ohne Prüfvermerk bleibt Momo weg. Auftritt: `src/components/momo/MomoLayer.svelte`.

Beim allerersten Öffnen stellt Momo sich kurz vor (`hallo`), damit er nicht überraschend mitten in Lektion 1 auftaucht: Er kommt oben im Lernpfad, solange er noch gar keinen Hinweis gezeigt hat (`greetDue` in `src/lib/momo/hints.ts`; nach „Momos Hinweise zurücksetzen“ also wieder) und weniger als drei Lektionen geschafft sind. Scharf bleibt nur die Wahl der HSK-Stufe oben, auf die er für alle hinweist, die schon etwas können; die Karte „Neu im Chinesischen?“ erklärt sich selbst und braucht keinen Hinweis. Eine Einführungstour gibt es bewusst nicht, auch keine Abfrage der Vorkenntnisse: Wer schon etwas kann, wechselt selbst die Stufe oder springt weiter.

Auf Wunsch erklärt Momo den Einstieg (`einstieg`): Bis 3 neue Lektionen geschafft sind (`beginnerPhase` in `src/lib/progress.ts`), steht oben im Lernpfad dezent die Karte „Neu im Chinesischen?“. Ein Tipp darauf ruft Momo, jedes Mal (`ON_DEMAND` in `src/lib/momo/hints.ts`): Seite 1 Zeichen und Pinyin, und warum man Pinyin zuerst lernt; Seite 2 die Töne und wo man Pinyin und Töne übt. Auf der zweiten Seite bleibt der Tab „Üben“ scharf (was scharf bleibt, kann je Seite verschieden sein). Ohne Text führt die Karte wie früher zu den Tönen.

## Inhaltsprüfung

`npm run check:content` prüft alle Dateien unter `content/`. Abschnitt „Töne“ (`scripts/content/tone-rules.ts`): Alle Wörter stehen in einer Wortliste oder in `extra-words.json`; Beispiele eines Tons sind einsilbige Wörter in genau diesem Ton (beim neutralen Ton Wörter mit einer leichten Silbe nach der ersten); Tonpaare klingen bis auf den Ton gleich und haben verschiedene Töne; die Hörübung hat nur einsilbige Wörter im 1. bis 4. Ton, keine doppelten und mindestens 5 je Ton. Abschnitt „Momos Hinweise“ (`scripts/content/momo-rules.ts`): die Regeln aus dem Abschnitt „momo.json“. Abschnitt „Lernpfad“:

- Form: erlaubte Felder, IDs in Kleinbuchstaben mit Bindestrich, Pflichtfelder, Satzzeichen, Symbole der Einheiten (`icon`) aus `src/lib/icons.ts`, Länge der Lernziele (`goal` einer Lektion höchstens 130, einer Einheit höchstens 160 Zeichen).
- Sätze: Die Wörter ergeben genau die Zeichen; jedes Wort steht in einer Wortliste. `spoken` passt Silbe für Silbe zu den Wörtern; jeder Ton ist der Grundton, der neutrale Ton, eine belegte Lesung oder eine erlaubte Tonänderung (3.-Ton-Sandhi vor einem 3. Ton oder bei Verdopplung, 一 und 不 vor dem folgenden Ton). Satzzeichen in `spoken` passen zu `zh`. `alt` nutzt dieselben Wörter in anderer Folge.
- Keine doppelten Sätze und keine zwei Sätze mit derselben deutschen Übersetzung, sonst wäre beim Satzbauen unklar, welcher gemeint ist.
- Pfad: Jedes Wort, jeder Satz und jeder Grammatikpunkt wird genau einmal eingeführt. Sätze nutzen nur Wörter, die bis dahin eingeführt sind. `words` stammen aus der Stufe der Lektion, alles andere steht unter `extra`. `review` nennt nur frühere Sätze, `write` nur bekannte Wörter. Jeder Grammatikpunkt hat mindestens zwei eigene Lernsätze in seinem Teil (siehe grammar.json; ohne `parts` in seiner Lektion). Lücken zeigen auf einen Satz der Lektion, und ihre Ablenker sind bekannt und wirklich falsch.
- Teile: Form (Liste von Objekten mit den erlaubten Listen, kein Teil leer); die Teile ergeben zusammen genau die Listen der Lektion in derselben Reihenfolge. Lern- und Übungssätze eines Teils nutzen nur Wörter aus früheren Lektionen und aus diesem oder früheren Teilen, ebenso die Ablenker seiner Lücken. Kein Satz steht vor dem Teil, der seine Grammatik erklärt (der Satz steht unter den `examples` eines Grammatikpunkts eines späteren Teils). Jeder Teil hält die Grenzen aus dem Abschnitt „Übungsteile“ ein; ohne `parts` gilt die ganze Lektion als ein Teil.
- Zusatzwortschatz: Jedes Zusatzwort hat eine gültige Art (`k`). Die Grenzen aus dem Abschnitt „Zusatzwortschatz“ werden je Lektion und je Stufe eingehalten; Ausnahmen in `scripts/content/extra-exceptions.json` haben einen Grund, gehören zu einer vorhandenen Lektion und werden dort auch gebraucht. Der Stand je Stufe erscheint als Hinweis.
- Training, Geschichte, Gespräch und Podcast: Knoten ohne Listen; ein Training nur, wenn seit dem letzten Training oder Test eine neue Lektion kam. Jeder Text steht genau einmal im Pfad, mit passender Art und Stufe. Zeilen werden wie Sätze geprüft und nutzen nur Wörter, die an dieser Stelle bekannt sind; auch die Zeichen der Sprechernamen sind dort schon gelernt. Im Gespräch und im Podcast hat jede Zeile einen Sprecher aus `speakers`. Ein Gespräch hat mindestens zwei Sprecher; `role` gibt es nur dort, sie steht in `speakers` und spricht mindestens eine Zeile. Eine Geschichte hat keine Sprecher und keine Zeile mit `who`. Jeder Text hat mindestens eine Verständnisfrage mit 2 bis 4 verschiedenen Antworten und gültiger Lösung; `at` zeigt auf eine Zeile desselben Texts, und Fragen mit `at` folgen dem Text. Lücke, Reihenfolge und Wortpaare halten die Regeln unter `questions` ein (Feld `type` nur mit diesen drei Werten); die Ablenker einer Lücke sind an der Stelle des Knotens schon gelernt.
- Abschlusstest: höchstens einer je Stufe, als letzte Lektion der Stufe, ohne `review`, `parts` und `drills`. Die Lesetexte in `exam.json` haben die Form oben und nutzen nur Wörter, die bis zum Test gelernt sind. Lesetexte ohne Abschlusstest der Stufe sind ein Fehler, ein Abschlusstest ohne Lesetext ein Hinweis.
- Grammatik-Texte: Pinyin in Klammern hinter einer chinesischen Stelle muss zu den Zeichen passen (wie `spoken` bei Sätzen). Jede Stelle hat eindeutiges Pinyin, außer 儿 allein (Abschnitt grammar.json).
- Prüfvermerke: Eine geprüfte Lektion braucht geprüfte Grammatik und, wenn sie Zusatzwörter nutzt, eine geprüfte `extra-words.json`; ebenso ein geprüfter Text, und ein geprüfter Knoten braucht einen geprüften Text. Lektionen, Knoten und Texte ohne Vermerk ergeben einen Hinweis; ungenutzte Sätze, Grammatikpunkte und Texte (Geschichten, Gespräche, Podcasts) sind Fehler.
- Satzbau in den Runden (`scripts/content/plan-rules.ts`): Die Prüfung plant jeden Teil jeder Lektion, die gemischte Runde jeder Lektion mit Teilen (bei neuen Lektionen auch mit dem ganzen Pfad geschafft, also mit Sätzen zu ihren Regeln aus anderen Lektionen) und jedes Training so, wie die App es tut, mit und ohne Aufnahmen und mit sechs Startwerten. Jede Runde mit Sätzen aus mindestens zwei Wörtern enthält Satzbau, den ersten spätestens zur Hälfte ihrer geschätzten Dauer (`SECONDS` in `src/lib/lesson/plan.ts`; Sprechübungen zählen nicht mit). Sonst hätte, wer eine Runde nur halb schafft, nichts gebaut. Außerdem kommt Bilden (bauen, Lücken) in keiner Runde öfter als zweimal am Stück (`MAX_PRODUCE_RUN`), auch nicht in der Einführung. Den Abschlusstest jeder Stufe plant die Prüfung ebenfalls mit sechs Startwerten (mit Aufnahmen): Jeder Aufgabentyp muss voll werden.
- Grammatik üben (`scripts/content/practice-rules.ts`): die Regeln aus dem Abschnitt „grammar-practice.json“. Jeder Eintrag gehört zu einem geprüften Grammatikpunkt der Stufe, den der Lernpfad einführt; jeder Satz existiert, lässt sich bauen, wird im Pfad eingeführt, kommt nicht vor dem Teil der Regel und steht nicht schon unter ihren `examples`.

Die Tests dazu stehen in `scripts/content/course-rules.test.ts`, für die Grenzen der Übungsteile in `scripts/content/part-rules.test.ts`, für den Satzbau in den Runden in `scripts/content/plan-rules.test.ts`, für Momos Hinweise in `scripts/content/momo-rules.test.ts`, für die weiteren Übungssätze je Grammatikpunkt in `scripts/content/practice-rules.test.ts`.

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

Wiederholungen und Tests führen nichts Neues ein; ihre Teile haben je etwa 8 Wiederholungssätze. Dass kein Satz eine Regel vor ihrer Erklärung nutzt, prüft die Inhaltsprüfung über die `examples` (Abschnitt „Inhaltsprüfung“). Bei Regeln über die Wortstellung (Ort + 有, Verb 不 Verb, Zeit vor dem Verb, mehrere Verben hintereinander) steht nicht jeder passende Satz unter den `examples`; solche Sätze ordnet der Lehrplan beim Schreiben von Hand einem Teil nach der Regel zu.

## Wie eine Lektion abläuft

Eine Lektion besteht aus Teilen (`parts`), die man einzeln durchläuft; im Pfad zeigt ein Ring um den Lektionsknoten mit einem Abschnitt je Teil, wie viele geschafft sind. Ein Teil ist auf etwa 6 Minuten bei gemütlichem Tempo ausgelegt (wer schnell ist, braucht etwa die Hälfte). Die App schätzt dafür die Dauer je Übungsart (`SECONDS` in `src/lib/lesson/plan.ts`) und füllt den Übungsblock, bis die Richtzeit erreicht ist. Sie erzeugt die Übungen eines Teils aus seinen Inhalten (`src/lib/lesson/plan.ts`):

1. Neue Wörter des Teils in Dreiergruppen: vorstellen (Zeichen, Pinyin, Aussprache, Bedeutung), dann abfragen (Bedeutung wählen, Zeichen wählen, hören). Namen werden nur vorgestellt. Auf der Karte „Neues Wort“ steht unter der Bedeutung die Strichfolge: je Zeichen ein Kästchen, in dem das Wort sich beim Erscheinen einmal aufbaut, Zeichen nach Zeichen, zusammen etwa 1,5 s (`src/lib/stroke-pace.ts`; bei „Bewegung reduzieren“ gleich fertig); ein Tipp auf ein Kästchen spielt das Zeichen ruhig noch einmal ab. Weitere Bedeutungen (`x`) sind eingeklappt („Weitere Bedeutungen“), weil ihre Beispiele oft Zeichen enthalten, die man noch nicht kennt.
2. Paare finden mit den neuen Wörtern.
3. Je Grammatikpunkt des Teils (auch Kultur-Einschübe): die Karte, dann gleich seine Lernsätze aus Bausteinen übersetzen, erst danach der nächste Punkt. Gleich gebaut werden höchstens zwei Sätze am Stück (`MAX_PRODUCE_RUN` in `plan.ts`); weitere Lernsätze baut man sicher im Übungsblock, zwischen Übungen zum Verstehen, dort wie die übrigen Lernsätze auch verstehen und nach dem Gehörten bauen (vorher kamen nach einer Karte bis zu fünf Sätze hintereinander). Die Karte zeigt einen seiner Lernsätze als Beispiel zum Anhören. Die übrigen werden vorher nicht fertig gezeigt: Man knobelt sie aus der Übersetzung selbst zusammen, die Rückmeldung zeigt danach den Satz. Das Beispiel baut man erst im Übungsblock. Hat ein Punkt nur einen Lernsatz, ist er Beispiel und wird trotzdem gleich gebaut, damit nie zwei Erklärungen aufeinander folgen. Seine Lernsätze sind die Lernsätze des Teils unter seinen `examples`; ein Satz, der Beispiel mehrerer Punkte des Teils ist, kommt nach dem letzten davon, damit keine Regel vor ihrer Erklärung gebaut wird. Ein Baustein spricht beim Antippen sein Wort, nach der richtigen Lösung kommt der ganze Satz.
4. Übrige Lernsätze: ebenso gleich bauen, ebenso höchstens zwei am Stück.
5. Übungsblock: verstehen (Übersetzung zum gelesenen oder gehörten Satz wählen) und bilden (bauen nach der Übersetzung oder nach dem Gehörten, Lücken), angeordnet nach einer festen Logik, aber gemischt statt in Abschnitten je Übungsart (`arrange` in `plan.ts`): Der Block beginnt leicht (Wort erkennen, Satz lesen) und wird schwerer (hören, nach dem Gehörten bauen). Einen Satz versteht man zuerst und bildet ihn ein, zwei Übungen später selbst; Sätze, die man im Block nur bildet oder in der Einführung schon gebaut hat, verteilen sich über den ganzen Block. Nach dem Bilden kommt erst wieder etwas zum Verstehen, höchstens zweimal Bilden am Stück (wo es anders käme, rückt zum Schluss etwas zum Verstehen dazwischen), nie zwei Übungen zum selben Satz direkt hintereinander, und der Block beginnt nicht mit Bilden. So hat auch, wer eine Runde nur halb schafft, Sätze gebaut. Nach Vorrang, so viel in die Richtzeit passt: jeder Übungssatz einmal verstehen, jede Lücke, das Beispiel jeder Grammatikkarte und die in der Einführung zurückgestellten Lernsätze bauen (kommen immer), Übungssätze bauen und Lernsätze noch einmal verstehen, Lernsätze nach dem Gehörten bauen und die `review`-Sätze des Teils, bis zu vier Sätze aus früheren Teilen der Lektion im Wechsel mit bis zu zwei Sätzen zu Grammatikregeln früherer Lektionen (siehe unten) und Übungssätze in einer dritten Form, zuletzt Fälliges aus der Lernkartei und Wörter früherer Teile.

Sätze zu früheren Grammatikregeln (`grammarSentences` in `src/lib/lesson/setup.ts`): Damit der Pfad nicht nur die Sätze der eigenen Lektion wiederholt, bringt jeder Teil einer neuen Lektion bis zu zwei Sätze zu Regeln mit, die frühere Lektionen erklärt haben: zufällige Regeln, je Regel ein zufälliger Satz aus ihren Beispielen und weiteren Übungssätzen (`grammar-practice.json`), nur aus Lektionen vor dieser. Sie bringen also nur Bekanntes mit; Kultur-Einschübe zählen nicht. Sie kommen nur, wenn die Richtzeit reicht (im Durchschnitt gut einer je Teil).

Satzbau gibt es nur für Sätze aus mindestens zwei Wörtern: Ein Wort allein (你好！) ist kein Satz, und ein einzelner Baustein wäre nichts zu bauen. Solche Ausdrücke heißen in der App „Neuer Ausdruck“ und werden nur verstanden (gelesen oder gehört). Im Übungsblock liegen zusammengesetzte Wörter im Wechsel ganz oder in bekannte Wörter mit denselben Silben zerlegt als Bausteine (你好 oder 你 + 好); richtig ist der gebaute Satz, nicht die Bausteine. Beim ersten Bauen eines Lernsatzes bleiben die Wörter ganz, auch wenn er erst im Übungsblock drankommt.

Zu den Bausteinen des Satzes kommen Ablenker als Fallen: drei beim Bauen nach der Übersetzung, zwei nach dem Gehörten, zusammen höchstens neun Bausteine (`TILE_DISTRACTORS` in `plan.ts`, `MAX_TILES` in `distractors.ts`). Ablenker sind bekannte Wörter, zuerst solche, die im Kurs mit den Wörtern des Satzes vorkommen (他 statt 她, 德国 statt 中国, 买 statt 卖), dann kürzlich gelernte. Kein Ablenker darf eine zweite richtige Lösung ergeben. Deshalb fallen heraus: Füllwörter, die man oft auch zusätzlich einbauen könnte (的, 了, 很, 是, 这个 …), Wörter mit gleicher Bedeutung und austauschbare (想 und 要, 大家 und 你们), Wörter, die zu einem Wort des Satzes ebenso gut dazukommen dürften (吃 nach 喜欢, 天气 bei 冷, 现在 bei Uhrzeiten, 今年 bei Altersangaben), Pronomen in Sätzen ohne Pronomen (不要看手机 und 你不要看手机), alles, was der deutsche Satz ausspricht (吃 bei „Essen“), 吗 in Fragen, nach dem Gehörten Gleichklingendes (他 und 她) und jedes Wort, mit dem sich ein anderer Satz des Kurses mit derselben Übersetzung legen ließe; hat der Satz einen Hinweis in Klammern, genügt dafür schon ein gemeinsames Inhaltswort (谢谢您 „Ich danke Ihnen!“ für „Danke! (zur Lehrkraft)“). Die Regeln stehen in `src/lib/lesson/distractors.ts`.

Satzzeichen wählt man nicht selbst: Das Antwortfeld zeigt sie an ihrer Stelle, sobald die Bausteine bis dahin passen, am Ende das Schlusszeichen. Eine durch Komma abgetrennte Anrede darf auch am anderen Ende stehen (再见，丽娜 statt 丽娜，再见). In diesem Fall und bei einer weiteren Wortstellung (`alt`) heißt die Rückmeldung „Auch richtig!“: Sie nennt den Grund in normaler Schrift und zeigt den Satz des Kurses auf einer eigenen Karte. Was anders steht, ist dort und im Antwortfeld wie mit einem Textmarker markiert (`differingParts` in `src/lib/lesson/answer.ts`), damit man nicht nur das Grün sieht. Ein schnelles zweites Enter überspringt diesen Hinweis nicht.

Am Handy stehen die Antworten unten in Daumennähe: Die Aufgabe bleibt oben, die Antworten zum Antippen (Wort wählen, Satz verstehen, Lücke) und die Bausteine beim Satzbau rutschen nach unten über den Knopf, auch im Abschlusstest. In der Lektion bleibt unter den Antworten zum Antippen etwas Luft, damit das Fenster der Rückmeldung die gewählte Antwort nicht verdeckt (`.ex.thumb` in `src/app.css`). Auf breiteren Bildschirmen stehen die Antworten direkt unter der Aufgabe.

Sätze sind gleichmäßig gesetzt: Jedes Zeichen und jedes Satzzeichen steht in einem gleich breiten Kästchen, das Pinyin je Zeichen mittig darüber, zwischen Wörtern nur ein schmaler Zwischenraum (`src/components/SentenceText.svelte`). Eine breite Silbe ragt über ihr Kästchen hinaus, statt die Zeile auseinanderzuziehen; die Größen sind so bemessen, dass sich die Silben in keinem Satz und keiner Zeile von HSK 1 berühren (am knappsten: zhōng, chuáng).

Pinyin steht über den Zeichen. Wie viel davon, bestimmt die Pinyin-Stufe (`src/lib/pinyin-mode.ts`), einstellbar in den Optionen und während einer Lektion, Geschichte oder eines Gesprächs über das Zahnrad oben rechts:

- **Immer**: über jedem Wort.
- **Automatisch** (Standard): Über Wörtern, die man sicher kann, steht in Übungen, Geschichten und Gesprächen kein Pinyin mehr. Sicher ist ein Wort, wenn es in der Lernkartei mindestens in Fach 3 liegt (`SECURE_BOX`, also in mindestens drei Runden richtig) und beim letzten Mal richtig war (`isSecure` in `src/lib/memory.ts`). Es zählen nur Abfragen des Wortes selbst (Wort wählen, Paare), nicht die Sätze, in denen es vorkommt. Nach einem Fehler ist das Pinyin sofort wieder da: in der laufenden Runde ab der nächsten Übung, danach so lange, bis das Wort wieder richtig beantwortet ist (und noch mindestens in Fach 3 liegt). Bis drei neue Lektionen geschafft sind (`AUTO_AFTER_LESSONS`), steht es überall. Neue Wörter haben noch keinen sicheren Eintrag und zeigen es deshalb; Namen werden nicht abgefragt und behalten es.
- **Aus**: kein Pinyin in Übungen, Geschichten, Gesprächen und Grammatik-Erklärungen.

Das Zahnrad-Fenster (`src/components/QuickMenu.svelte`) bleibt knapp: die drei Stufen als Umschalter in einer Zeile, bei „Automatisch“ der Stand in wenigen Worten (`autoStatusShort`), darunter der Schalter „Töne farbig“. Die gewählte Stufe ist leicht in der Akzentfarbe hervorgehoben, wie die Auswahl in den Optionen. Ausführlich erklärt ist alles in den Optionen. Auf der Lektionsseite (Lektionen, Trainings, Wiederholungen, Einstufungstest) steht darunter „Gerade nicht hören“, mit einer kleinen Zeile, dass es nur für diese Runde gilt und eher ein Notbehelf ist (siehe unten); solange es an ist, trägt das Zahnrad einen durchgestrichenen Lautsprecher. Für Sprechübungen gibt es bewusst keinen Schalter (siehe unten).

„Töne farbig“ färbt die Schriftzeichen, nicht das Pinyin: jedes Zeichen in der Farbe seines Tons (1 rot, 2 grün, 3 blau, 4 lila, neutraler Ton grau). Das Pinyin bleibt grau. Auch wo es ausgeblendet ist, behalten die Zeichen ihre Farbe. Der Ton ist der des Pinyins an derselben Stelle, in Sätzen also mit den gesprochenen Tönen von 一 und 不 (不客气 bú kè qi). Das Erhua-儿 (哪儿 nǎr) ist keine eigene Silbe und steht in der Farbe der Silbe davor. Passen Zeichen und Silben nicht zusammen, bleibt das Wort ungefärbt. Hervorhebungen färben die Zeichen nie um, damit ihre Farben nur die Töne bedeuten (Rot, Grün und Lila sind auch Einheitenfarben und Farben für richtig und falsch): Das gerade gesprochene Wort bekommt einen grauen Marker mit Unterstrich, die bewertete Lücke einen grünen oder roten Marker mit Unterstrich, Nachgeschlagenes und was bei „Auch richtig“ anders steht den Textmarker. Die Sprechübung färbt die Zeichen nicht, ihr Urteil steht nur in Worten darunter (`src/lib/tone-colors.ts`, `src/components/Hanzi.svelte`).

In jeder Stufe zeigen die Vorstellung neuer Wörter und die Lösung nach einer Antwort das Pinyin. Grammatikkarten (Erklärung und Beispiel) erklären Neues und zeigen es außer bei „Aus“ überall. Bei Antworten zum Antippen (Wort wählen, Lücke) richtet es sich nach dem gesuchten Wort, für alle Antworten gleich: Hätten nur manche Pinyin, verriete das, welche neu ist. Satzbausteine und Paare zeigen es je Wort. Steht über einem Wort im Satz oder über dem abgefragten Zeichen kein Pinyin, zeigt Antippen es drei Sekunden lang in der Akzentfarbe (`PEEK_MS` in `src/lib/peek.svelte.ts`); hat das Wort eine Aufnahme, spricht es dabei. Fehlt die Pinyin-Zeile eines Satzes ganz (kein Wort hat Pinyin), erscheint es als kleines Schild über dem Zeichen, damit der Satz nicht springt.

Sprechübungen (`src/lib/lesson/speak.ts`): Nach der Planung streut die App höchstens zwei je Runde ein, eine je Hälfte, jeweils direkt nach der Abfrage eines Worts mit einer oder zwei Silben und mit Aufnahme. Man hört das Wort und spricht nach; die App prüft auf dem Gerät Ton, groben Laut und Hauch (`src/lib/speech/word-check.ts`, nachsichtiges Urteil `lessonOk`: bei Zweisilbern zählt nur die erste Silbe; bei Einsilbern fällt durch, wenn Ton und Laut beide nur knapp passen, `borderline`). Die Rückmeldung ist je Befund eine kurze Zeile (`lessonLines` in `src/lib/speech/feedback.ts`): beim Ton immer, nach welchem Ton es eher klang („Ton falsch, eher wie der 3. Ton“, bei Zweisilbern „Ton von 学 falsch, …“), beim Laut, dass er falsch war („Laut ganz anders“, „Anfang klang anders“, „Zu wenig Hauch am Anfang“), im Grenzfall wohin beides eher ging („Ton unklar, eher wie der 1. Ton“, „Laut klang eher anders“). Die Zeichen färbt sie nicht, weil ihre Farbe schon „Töne farbig“ gehören kann. Die Tonhöhen-Grafik mit der eigenen Kurve über der Soll-Kurve erscheint erst nach einem Versuch mit falschem oder unklarem Ton, als Hilfe für den nächsten; vorher wäre sie zu viel. Aufteilung: das Wort oben (ohne Grafik groß in der Mitte), darunter die Rückmeldung, die Tasten zum Anhören und Sprechen unten über den beiden Knöpfen, damit der Bildschirm gefüllt ist und alles im Daumenbereich liegt. Sprechübungen zählen nicht als Antwort und kommen nicht in die Lernkartei. Unten stehen zwei Knöpfe: links „Gerade nicht“, rechts „Weiter“. „Weiter“ ist ohne Funktion, bis man gesprochen hat; passte das Wort, wird er grün mit Häkchen, nach dem zweiten Fehlversuch heißt er grau „Trotzdem weiter“, damit Weitergehen nicht nach Erfolg aussieht. Das ist nur ein Ausweg (Lärm, es klappt gerade nicht): Sprechen darf man so oft man will, das Mikrofon wird nie gesperrt, und es zählt der letzte Versuch. „Gerade nicht“ („Ich kann gerade nicht sprechen“) streicht die übrigen Sprechübungen der Runde und blendet sie 20 Minuten aus (nur auf diesem Gerät). Einen Schalter zum dauerhaften Ausschalten gibt es bewusst nicht, weder in den Optionen noch im Zahnrad. Ohne Mikrofon im Browser kommen keine.

Hörübungen gibt es nur, wenn die Aussprache vorhanden ist und automatisch abgespielt wird (Optionen). Für eine einzelne Runde schaltet „Gerade nicht hören“ im Zahnrad sie ab (`src/lib/hearing.svelte.ts`): Jede Hörübung trägt schon aus der Planung eine stille Fassung mit demselben Wort oder Satz (`withSilent` in `plan.ts`), möglichst in einer Form, die die Runde dafür noch nicht hat (Zeichen zum Gehörten → zur Bedeutung, sonst Bedeutung zum Zeichen; Übersetzung zum Gehörten → zum gelesenen Satz, sonst bauen; nach dem Gehörten bauen → nach der Übersetzung, sonst übersetzen). Die Lektion zeigt sie an Stelle der Hörübung, auch die, die gerade dasteht, solange sie unbeantwortet ist; die Runde bleibt so lang, wie sie ist. Nichts spielt dann von selbst, auch nicht beim Antippen von Bausteinen, Paaren und Wörtern; die Lautsprecher-Tasten spielen weiter. Sprechübungen bleiben (sie haben „Gerade nicht“), der Abschlusstest hat den Schalter nicht, und die nächste Runde beginnt wieder mit Ton. Eine falsche Antwort kommt drei Übungen später noch einmal, höchstens zweimal, mit neu gemischten Antworten oder Bausteinen (keine an ihrer alten Stelle, `remixed` in `exercises.ts`); der Fortschrittsbalken hat ein festes Ziel. Paare finden löst man immer bis zum Ende; gab es dabei Fehler, endet es ruhig mit „Geschafft!“ statt „Nicht ganz.“, und die Wörter mit Fehler kommen über die Lernkartei bald wieder. Nach jeder Antwort kommt die Rückmeldung als Fenster von unten, in Lektionen, Geschichten, Gesprächen, „Töne üben“ und „Pinyin üben“ gleich (`src/components/FeedbackSheet.svelte`): grün mit „Richtig!“ und sich zeichnendem Häkchen, rot mit „Nicht ganz.“ und neutralem Knopf. Die gewählte Antwort ploppt kurz auf oder wackelt, und Häkchen und Kreuz in den Karten zeigen richtig und falsch auch ohne Farbe; „Bewegung reduzieren“ schaltet die Bewegung ab. Auf Android vibriert das Gerät kurz dazu (Optionen → Vibration, standardmäßig an, `src/lib/haptics.ts`; im Abschlusstest nur beim Antippen, ohne Muster für richtig oder falsch). Dazu kommt ein sehr kurzer Klang für richtig (zwei steigende Töne) oder falsch (ein dumpfer, fallender Ton, mit leiser Oktave darüber, damit Handy-Lautsprecher ihn wiedergeben), etwas leiser als die Aussprache (etwa ein Viertel), höchstens 0,15 s lang und ohne eigene Tondatei (`src/lib/cue-notes.ts`, `src/lib/cues.ts`): Optionen → Klänge bei Antworten, standardmäßig an, und nur, wenn die Aussprache von selbst spielt (nicht bei ausgeschaltetem „Aussprache automatisch abspielen“ oder „Gerade nicht hören“). Spielt danach die Aussprache, beginnt sie erst nach dem Klang. Im Abschlusstest gibt es keine Klänge. In Geschichten und Gesprächen bleibt es nach einer falschen Antwort bei derselben Aufgabe: Das Fenster bietet „Zurück zum Text“, dann versucht man es noch einmal. Beim Satzbau gleitet ein angetippter Baustein an seinen Platz im Antwortfeld und beim Zurücknehmen wieder in die Auswahl; im Antwortfeld lassen sich Bausteine an eine andere Stelle ziehen (eine Marke zeigt, wo sie landen) oder aus dem Feld heraus (`src/lib/lesson/reorder.ts`). In der Auswahl gibt es kein Ziehen, damit Wischen dort weiter die Seite bewegt. Am Ende eines Teils stempelt das Siegel 好, und Momo hüpft klein daneben und freut sich mit, ohne Sprechblase (`src/components/lesson/Done.svelte`; Momos Hinweise bleiben davon unberührt). Dieser Abschluss passt ohne Scrollen auf den Bildschirm, auch am kleinen iPhone im Browser: Abstände, Siegel, Momo und XP werden auf niedrigen Bildschirmen kleiner (`dvh`), und unten bleibt nur Platz für die Knöpfe. Ist damit eine ganze Einheit geschafft (alle Schritte außer „kommt später“, `unitJustDone` in `src/lib/progress.ts`), kommt dort einmal ein eigener Abschluss: das Siegel in der Farbe der Einheit mit ihrem Symbol, „Einheit N geschafft!“ mit ihrem Titel und ein kurzer Regen aus Papierschnipseln (sonst gibt es in der App kein Konfetti; ohne Bewegung entfällt er). Dort führt der hervorgehobene Knopf zum nächsten Schritt („Teil 2 starten“, „Nächste Lektion“, „Zur Geschichte“ …), daneben „Zum Lernpfad“. Teile von Wiederholungslektionen: jeden Satz des Teils verstehen und bauen, dazu Paare und Wörter (bevorzugt aus diesen Sätzen). Ist eine Lektion mit allen Teilen geschafft, bringt „Wiederholen“ eine gemischte Runde aus der ganzen Lektion, jedes Mal mit anderen Sätzen. Bis zu zwei davon ersetzt die Runde durch Sätze zu den Regeln der Lektion aus anderen Lektionen, je Regel einen, aber nur aus Teilen, die man schon geschafft hat (`learnedContent` in `src/lib/grammar.ts`): Wer nach Lektion 20 Lektion 5 wiederholt, übt deren Regeln auch an Sätzen aus den Lektionen danach. Die freie Wiederholung im Pfad und Wiederholungslektionen ohne Teile bestehen nur aus dem gemischten Block; nennt `review` mehr Sätze, als in eine Runde passen, wählt jeder Durchgang neu aus. Eine Lektion ohne `parts` ist ein einziger Teil mit einer Richtzeit von etwa 10 Minuten.

Gedächtnis (`src/lib/memory.ts`): eine Lernkartei für Wörter und Sätze. Nach jeder Lektion zählt für jedes Element der erste Versuch: richtig eine Stufe hoch, falsch zwei zurück. Abstände 1, 2, 4, 8, 16, 32, 64 Tage. „Wiederholen“ im Tab „Üben“ (`src/views/PracticeHub.svelte`) holt fällige und schwache Elemente zuerst; oben steht dort groß, wie viele Wörter und Sätze fällig sind (`dueSummary`), darunter Kacheln für Pinyin lernen (`#/pinyin`), Töne (`#/toene`), Zeichen üben (`#/zeichen`) und Sprechen (Versuch, `#/sprechen`). Dazu zählt die Kartei die richtigen Runden in Folge (`run`, ein Fehler setzt sie auf 0; ältere Einträge ohne das Feld zählen ihr Fach). Daraus ergibt sich „sicher gelernt“ für die Pinyin-Stufe.

XP (`src/lib/progress.ts`): 10 je geschafften Teil einer neuen Lektion oder eines Tests am Ende einer Einheit (`wiederholung`) und je Training, Geschichte oder Gespräch, 100 für den bestandenen Abschlusstest (`test`), die Hälfte beim erneuten Durchgang, 5 für eine freie Wiederholung und für einen nicht bestandenen Abschlusstest. Eine Lektion ist abgeschlossen, wenn alle Teile geschafft sind; die XP der ersten Durchgänge füllen den Balken der HSK-Stufe (Podcasts ohne Aufnahme zählen nicht mit). Dazu die Tagesserie (`src/lib/streak.svelte.ts`). Auf dem Abschlussbildschirm (Lektion, Training, Geschichte, Gespräch, Töne, Pinyin, Zeichen) steht sie nur nach der ersten Übung des Tages, wenn sie damit wächst; bei weiteren Übungen am selben Tag ändert sie sich nicht und fehlt dort. Wächst sie, zählt die Zahl sichtbar weiter (`streakStep`, `src/components/RollNumber.svelte`) und die Anzeige wird kurz größer und leuchtet in der Farbe der Flamme auf (`.streak-pop` in `src/app.css`); zurück im Lernpfad zählt die Anzeige oben einmal mit (`streakRiseFrom`). Bei „Bewegung reduzieren“ steht gleich der neue Wert da. Weitere Spielmechanik gibt es bewusst nicht.

Der Lernstand liegt nur im Browser (IndexedDB `momozi2`). In der Prototyp-Phase kann er bei Updates verloren gehen.

## Aussprache

Die Audiodatenbank liegt in einem eigenen Repository und erscheint unter `VITE_AUDIO_BASE` (Standard `https://biolehrer.github.io/momozi-audio/`). Die App liest dort `index.json`:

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
- `syllables` (optional): je Silbe der Pinyin-Tabelle mit Ton eine Datei (`"ma1": { "f": "…", "d": 520 }`, Schlüssel wie in `pinyin.json`); gibt es die Silbe schon als Einsilber, zeigt der Eintrag auf dessen Datei und nennt das Wort in `w` (`"我|wo3"`). Neu gebaute Silben können in `q` sagen, wie sicher die Prüfung sie erkannt hat: `ton` (Silbe und Ton), `silbe` (nur die Silbe) oder `nur_tonmass` (nur nach dem Tonverlauf ausgewählt); ohne `q` gelten sie als `silbe`. Die Silbentabelle wählt danach die eine Aufnahme, die sie je Silbe spielt. Fehlt eine Silbe, nimmt die App einen Einsilber aus `words` (ein Zeichen, eine Silbe) mit demselben Pinyin.
- `sentences`: je Satz-ID eine Datei. `p` ist genau der `spoken`-Text, aus dem sie entstand. Passt `p` nicht mehr zum Satz, gilt die Datei als veraltet und wird nicht gespielt. `t` (optional) gibt die Wortzeiten in Millisekunden, je Eintrag in `words` ein Paar; damit hebt die App das gesprochene Wort hervor.
- `variants` (optional): weitere Stimmen, je mit eigenem Index neben `index.json`. Bisher gibt es `m`, die Männerstimme. Ihr Index (`index-m.json`) hat `version`, `voice`, `voices`, `words` und, sobald es sie in der Stimme gibt, `sentences` (nur Lernsätze) und `syllables`, im selben Format und mit denselben Schlüsseln wie `index.json`. `scope` nennt, was die Variante abdeckt, durch Leerzeichen oder Komma getrennt (`words`, `sentences`, `syllables`; ohne Angabe nur `words`). Ohne `words` nimmt die App die Variante gar nicht, `sentences` und `syllables` aus ihrem Index nur, wenn `scope` sie nennt. Unter Optionen → Aussprache und im Zahnrad der Lektionen wählt man die Stimme (Einstellung `voice`, `src/lib/audio-voice.ts`); den Index der Variante lädt die App nur, wenn sie gewählt ist. Was die Variante nicht abdeckt oder was darin fehlt, spricht die Hauptstimme, ebenso einen Satz, dessen Aufnahme in der Variante nicht mehr zu `spoken` passt (`p`). Zeilen mit Sprecher (`who`: Gespräche, Podcasts) behalten immer die Stimmen ihrer Rollen; die Aufgaben danach spielen Wörter in der gewählten Stimme. Setzt die App einen Satz ohne eigene Aufnahme aus Wörtern zusammen, dann in der gewählten Stimme, wenn sie alle seine Wörter hat, sonst ganz in der Hauptstimme. Silben baut sie nie aus Einsilbern der Variante, damit die Silbentabelle nicht halb in der einen, halb in der anderen Stimme klingt.
- `sample` (optional): Hörprobe der Stimme, ein kurzer Satz (`{ "zh": "你好！我会说中文，你呢？", "p": "ni2 hao3 ! wo3 hui4 shuo1 zhong1 wen2 , ni3 ne5 ?", "f": "…", "d": 2600 }`), in `index.json` in der Hauptstimme, im Index einer Variante (`index-m.json`) in deren Stimme. Optionen → Aussprache spielt beim Umschalten die Probe der gewählten Stimme, nie die einer anderen; fehlt sie, das Wort 你好 in dieser Stimme (`sampleOf` in `src/lib/audio-voice.ts`).
- MP3 mono. Die App gleicht die Lautheit an und speichert abgespielte Dateien für den Offline-Modus.
- Dateinamen tragen eine Prüfsumme des Inhalts (`name.<8 Zeichen SHA-1>.mp3`), damit neu Gesprochenes einen neuen Namen bekommt: Die App speichert jede Datei dauerhaft unter ihrem Namen und fragt nicht nach, ob sie sich geändert hat. `version` ändert sich bei jeder Veröffentlichung. Die App lädt den Index am HTTP-Cache vorbei (GitHub Pages hält Dateien sonst 10 Minuten): beim Start, nach längerer Pause und wenn eine Datei fehlt (404); dann versucht sie die neue Adresse. Einmal je `version` entfernt sie gespeicherte Dateien, die der Index nicht mehr nennt (`src/lib/audio-cache.ts`); ist eine Variante gewählt, zählen deren Wörter mit, und aufgeräumt wird erst, wenn ihr Index geladen ist.

Vorläufig, bis die Datenbank online ist: Die App nimmt die Wort-Aufnahmen der Momozì-Seite (`VITE_PROVISIONAL_AUDIO_BASE`, leer schaltet das ab) und setzt Sätze ohne eigene Aufnahme aus den Wörtern zusammen (Stille gekürzt, kurze Pausen). Beides ist in der App als vorläufig gekennzeichnet. Wörter ohne Aufnahme (vor allem Namen) machen den Satz stumm; solche Sätze kommen nicht als Hörübung. Liegt die Datenbank vor, gelten ihre Dateien zuerst, ohne Änderung an der App. Zusammengesetzt wird auch, solange die Aufnahme eines Satzes veraltet ist (Text geändert, neue Aufnahme noch nicht im Index). Den Index holt die App bei jedem Start zuerst aus dem Netz und nur offline aus dem Speicher, damit neue Aufnahmen gleich gelten.

## Zeichen schreiben

Zeichen lernen gehört in dieselbe App und denselben Pfad, in zwei Teilen:

**In den Lektionen (Plan).** Jede Lektion nennt in `write` die Wörter, deren Zeichen sie schreiben lässt; das darf später sein als die Einführung des Wortes, damit eine Lektion nicht zu voll wird. Dafür kommt eine Übungsart „Schreiben“ in den gemischten Block: zuerst die Strichfolge ansehen und nachfahren, dann aus dem Gedächtnis schreiben. Die Aufgabe zeigt Bedeutung und Pinyin, die Aussprache läuft sofort, das gedruckte Zeichen erscheint erst nach dem Schreiben (sonst schreibt man ab). Ein Tipp-Knopf zeigt den nächsten Strich und zählt als Fehler. Mehrsilbige Wörter werden Zeichen für Zeichen geschrieben. In den Optionen lässt sich das Schreiben in Lektionen abschalten, etwa am Computer ohne Stift; die Lektion zählt trotzdem.

**Unter „Zeichen üben“ (Tab „Üben“, `src/views/zeichen/`, Logik in `src/lib/zeichen/`).** Der Funktionsumfang von Momozì als Grundgerüst, oben mit zwei Reitern (Zeichnen · Decks) und der Lupe für die Wortsuche:

- *Zeichnen:* eine Aufklapp-Auswahl, was „Üben starten“ übt: „Aus deinen Lektionen“ (die Zeichen aus den abgeschlossenen Lektionen, anfangs gewählt) oder „Meine Decks“ (die selbst eingeschalteten Decks, zum gezielten Lernen). Darunter der Lernstand (gelernte Wörter, aufgeteilt in sicher, am Lernen und noch neu; sicher heißt: jede Abfrageart mit mindestens 21 Tagen Stabilität), was heute fällig ist und neu dazukommt, und die Zeichen, die als Nächstes kommen. Ganz unten „Üben starten“ und klein „Frei zeichnen“. Zwischen Zeichnen und Decks wechselt man auch mit einem Wisch; der Wechsel läuft wie ein Folienwechsel, der alte Reiter schiebt sich hinaus, der neue herein und federt leicht nach (`src/lib/zeichen/slide.ts`, View Transitions; ohne sie gleitet nur der neue herein). Eine Übungsrunde (Vollbild) stellt neue Wörter vor und fragt fällige Karten ab: Schreiben, Pinyin, Töne, Bedeutung, jede Abfrageart als eigene Karte mit eigener Planung (FSRS, `ts-fsrs`). Bewertet wird mit „Nochmal“ oder „Gewusst“; „Nochmal“ bringt die Karte in derselben Runde wieder. Neue Wörter am Tag und die Abfragearten stellt das Zahnrad oben ein. Die Übung zählt für die Tagesserie, gibt aber keine XP. Freies Zeichnen zählt wie in Momozì nicht zum Lernstand.
- *Zeichen-Knoten im Lernpfad* (`#/zeichen/pfad?id=…`, dieselbe Übungsrunde in der Farbe der Einheit): die paar Wörter des Knotens mit Schwerpunkt Schreiben (`planPathRound` in `src/lib/zeichen/plan.ts`). Ein neues Wort kommt wie in der Übungsrunde (Strichfolge ansehen und nachzeichnen, dann jede eingeschaltete Abfrageart) und wird eine Gruppe später ein zweites Mal aus dem Kopf geschrieben; ein schon eingeführtes wird einmal geschrieben, dazu kommt, was sonst fällig ist. Schreiben ist immer dabei. Neue Wörter kommen in Gruppen von zwei, höchstens drei: erst ihre Kennenlern-Karten, dann ihre Abfragen, gemischt mit dem zweiten Schreiben der Gruppe davor und einem Teil der schon bekannten Wörter, möglichst nie zwei Karten zum selben Wort oder zweimal dieselbe Abfrageart hintereinander; erst danach die nächsten neuen Wörter (`orderPathRound` in `src/lib/zeichen/order.ts`). „Nochmal“ bringt die Karte nach etwa drei anderen wieder, ohne die Gruppen umzustellen (`requeueNear`). Die Bewertungen gehen in den Lernstand von „Zeichen üben“, die Wörter kommen dort also wieder. Am Ende der Abschluss wie nach einem Training (XP, Trefferquote beim ersten Versuch) mit einem Knopf zu „Zeichen üben“. Im ersten Zeichen-Knoten erklärt Momo auf der ersten Karte, wie das Schreiben geht und dass man die Zeichen unter „Zeichen üben“ selbst weiterüben sollte; beim ersten Öffnen von „Zeichen üben“ erklärt er kurz, was man dort tut. Die Runde wird nicht gespeichert, eine offene Runde unter „Zeichen üben“ bleibt stehen.
- *Suche (Lupe):* Nach dem Antippen der Lupe hat das Suchfeld gleich den Fokus, am Handy mit offener Tastatur (`src/lib/focus-bridge.ts`). Die Suche der App (Zeichen, Pinyin mit oder ohne Töne, Deutsch) läuft über die geprüften Wörter, auf Wunsch auch im Wörterbuch (dessen Treffer getrennt und als „ungeprüft“ gekennzeichnet, ohne Aussprache). Schaltet man das Wörterbuch zum ersten Mal ein, erklärt Momo das (Hinweis `woerterbuch`). Ein Wort öffnet die Wortseite (Strichfolge, selbst zeichnen, Bedeutungen, Lernstand, markieren oder ausblenden). „Auswählen“ legt mehrere Wörter in ein eigenes Deck, „Liste einfügen“ sucht die Wörter einer eingefügten Vokabelliste heraus.
- *Decks:* „Aus deinen Lektionen“ (die Wörter aus `write` der abgeschlossenen Lektionen, in der Reihenfolge des Pfads), „Markiert“ (alle Wörter mit ⚑, einzeln zu üben), eigene Decks und die HSK-Listen 1 bis 6. Der Schalter nimmt eine HSK-Liste oder ein eigenes Deck unter „Meine Decks“ auf; von sich aus ist keins eingeschaltet. Regeln: `src/lib/zeichen/settings.ts`. Kurze Eingaben (neues Deck, Deck umbenennen, Vokabelliste einfügen) kommen in ein kleines schwebendes Fenster: am Handy und iPad unten, mit offener Bildschirmtastatur direkt darüber, am Computer mittig (`src/components/KeyboardSheet.svelte`).

Der Lernstand hängt am Wort, nicht am Deck. Eigene Decks speichern eine Kopie jedes Worts; geprüfte Wörter liest die App trotzdem immer aus den aktuellen Wortlisten, Wörter aus dem Wörterbuch bleiben überall als „ungeprüft“ gekennzeichnet. Die Aussprache kommt nur aus der eigenen Audiodatenbank; Wörter ohne Aufnahme dort bleiben stumm. Noch nicht übernommen: Decks teilen und importieren, Sicherung, eigene Wörter anlegen und bearbeiten.

Technisch: Schreibfläche aus Momozì (Hanzi Writer mit Strichdaten aus hanzi-writer-data, Arphic Public License, samt den Anpassungen für Handballen und Apple Pencil). Die Strichdaten liegen unter `strokes/` auf der eigenen Seite (`vite.config.ts`), die der nächsten Zeichen werden vorgeladen und offline gespeichert. Die Inhaltsprüfung kontrolliert, dass es für jedes Zeichen in `write` Strichdaten gibt (`scripts/content/stroke-rules.ts`).
