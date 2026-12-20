# Figuren und Szenen im Lernpfad

Die Sätze des Lernpfads handeln von wenigen festen Figuren, und jede Lektion spielt in einer Alltagsszene. Das gibt den Sätzen Zusammenhang, ohne eine Geschichte zu erzählen, der man folgen muss. Diese Datei hält fest, was über die Figuren feststeht und in welcher Szene jede Lektion spielt, damit neue und geänderte Sätze dazu passen.

## Grundsätze

- Jede Lektion spielt in einer Alltagsszene. In `scene` der Lektion steht sie als ein kurzer Satz (höchstens 100 Zeichen, siehe `docs/lerninhalte.md`), den die App im Lehrplan (Optionen → Lehrplan) zeigt. Die ausführlichere Beschreibung in den Tabellen unten ist die Vorlage für neue und geänderte Sätze und erscheint nicht in der App.
- Alle Lern- und Übungssätze einer Lektion passen in diese Szene: Jemand in der Szene sagt sie, oder sie handeln von dem, worüber dort gesprochen wird. Kein Springen zwischen Themen innerhalb einer Lektion.
- Es gibt keine Handlung, der man folgen muss. Jede Lektion ist für sich verständlich. Die Einheiten folgen locker Lenas ersten Wochen in Peking.
- Die Tests am Ende der Einheiten, die Trainings und der Abschlusstest mischen Sätze aus mehreren Szenen.
- Wortschatz und Grammatik in der Reihenfolge des HSK-Lehrplans gehen vor. Die Szenen passen sich daran an, nicht umgekehrt.
- Was hier über die Figuren steht, gilt in allen Lektionen. Was nicht festgelegt ist, bleibt offen und wird erst festgelegt, wenn eine Lektion es braucht; dann kommt es hier dazu.
- Keine Spielelemente in den Sätzen: Die Figuren sind gewöhnliche Menschen in gewöhnlichen Situationen. Momo, das Maskottchen der App (ein kleiner Roter Panda), erklärt Neues, wenn es zum ersten Mal drankommt (`content/momo.json`), kommt aber in den Lernsätzen nicht vor.
- Namen aus anderen Lehrwerken werden nicht verwendet.

## Die vier Figuren

| | Lena Schulz | Chen Xinyi | Liu Haoran | Paul Weber |
| --- | --- | --- | --- | --- |
| Chinesisch | 舒丽娜 Shū Lìnà | 陈欣怡 Chén Xīnyí | 刘浩然 Liú Hàorán | 韦保罗 Wéi Bǎoluó |
| Herkunft | Deutsche, aus Hamburg | aus Peking | Chinese | Deutscher, aus München |
| Alter | 22 | 20 | 25 | 35 |
| Tätigkeit | lernt an einer Universität in Peking Chinesisch | studiert an derselben Universität | arbeitet in einer Firma | Arzt in einem Krankenhaus in Peking, spricht gut Chinesisch und kann Zeichen schreiben |
| Wohnen | im Wohnheim auf dem Campus | bei ihren Eltern, gleich hinter der Uni | in einer Wohnung hinter der Firma | in Peking |
| Familie | in Hamburg: Vater und Mutter (beide Lehrer, sprechen kein Chinesisch), älterer Bruder (25, studiert in Berlin, spricht ein bisschen Chinesisch, schreibt keine Zeichen; seine Freundin ist Chinesin, Familienname Wang), jüngere Schwester (16, Schülerin, mag Katzen); fünf Personen; dazu ein kleiner Hund | Vater, Mutter (Hochschullehrerin), jüngerer Bruder (8, Grundschüler); vier Personen | Vater (Taxifahrer), Mutter, ältere Schwester (30, hat einen festen Freund) | Sohn (12, Mittelschule), Tochter (7, Grundschule) |
| Sonst | bleibt auch nächstes Jahr in Peking; Eltern und Bruder wollen sie dann besuchen (die Eltern fahren mit dem Zug nach Frankfurt und fliegen von dort); spricht Englisch; fährt nicht Auto | Lenas Tandempartnerin, bald eine gute Freundin; lernt Deutsch und spricht schon ein bisschen, spricht Englisch; singt gern | ein Freund von Xinyi (kein Paar) und von Paul; hat eine Katze (drei Jahre alt) | hat einen großen Hund, fährt Auto (ins Krankenhaus etwa zwanzig Minuten, die Kinder bringt er mit dem Auto zur Schule); arbeitet tagsüber, lernt abends weiter Chinesisch; der Sohn ist dieses Jahr in die Mittelschule gekommen |

Aussehen: In den Gesprächen steht neben dem Namen klein ein Kopf im Aufkleber-Stil von Momo (`src/lib/momo/people.ts`), sonst erscheinen die Figuren nicht als Bild. Lena: halblanges, hellbraunes Haar mit Pony und gelber Spange, Ringelshirt. Xinyi: langes schwarzes Haar zum Pferdeschwanz mit rotem Haargummi, gerader Pony, Pulli in Flieder. Haoran: schwarzes Haar mit Mittelscheitel und längerem Pony, der zu beiden Seiten fällt (中分), hellblaues Hemd. Paul: kurzes dunkelbraunes Haar mit Tolle (deutlich dunkler als Lenas), kurzer Bart, grüner Pullover über weißem Kragen.

Weitere Personen:

- 王老师 (Wáng lǎoshī): Lenas Chinesischlehrer, ein Mann.
- 李女士 (Lǐ nǚshì): Frau Li, Pauls Kollegin im Krankenhaus.
- 李老师 (Lǐ lǎoshī): ein junger Lehrer, bei dem Lena außer dem Kurs bei Herrn Wang noch einen Kurs hat. Am ersten Tag hielt sie ihn für einen Mitstudenten (Gespräch „Der Sitznachbar“).
- Mitstudierende in Lenas Kurs kommen aus verschiedenen Ländern in Europa, Asien und Amerika (Lektion „Länder“) und bleiben ohne Namen. Einzige Ausnahme ist ein Mitstudent aus den USA, der mit Familiennamen auch Wang heißt (Geschichte „Zweimal Wang“).

Sprachliches:

- Die Namen werden immer in Familienname und Vorname zerlegt (`陈` + `欣怡`), beide stehen in `content/extra-words.json`.
- Die deutschen Übersetzungen nennen Lena und Paul bei ihren deutschen Namen („Lena“, „Paul Weber“, „Herr Weber“), Xinyi und Haoran beim chinesischen („Xinyi“, „Chen Xinyi“).
- Lena ist eine Frau: Sätze, die sie sagt, heißen auf Deutsch „Ich bin Studentin“, „Ich bin Deutsche“.
- Beim ersten Treffen reden Lena und Xinyi Paul und Frau Li mit 您 an. Paul duzt die Jüngeren.
- Lena redet Xinyis Eltern mit 叔叔 und 阿姨 an, wie man die Eltern von Freunden anspricht (Kultur-Karte „Wie man Menschen anredet“, `h1-g83`). Im Krankenhaus heißen Paul und Frau Li 韦医生 und 李医生.

## Szenen der Lektionen

Stand: Alle acht Einheiten von HSK 1 sind umgesetzt. Die Nummern sind die Lektionsnummern, die die App zeigt; gezählt werden nur Lektionen mit neuem Stoff, nicht Tests, Trainings, Geschichten, Gespräche und Podcasts. Sie weichen von den Kennungen in den Daten ab, weil dort die Tests mitgezählt sind und die Lektionen „Länder“ (`h1-l06a`) und „Im Unterricht“ (`h1-l35a`) nachträglich eingefügt wurden.

### Einheit 1: Begrüßen und vorstellen (Lenas erste Tage an der Uni)

| Lektion | Szene in der App | Hintergrund für neue Sätze |
| --- | --- | --- |
| 1 Hallo! | Lenas erster Tag an der Uni: Sie begrüßt den Lehrer und den Kurs. | Lenas erster Tag an der Uni in Peking: Sie begrüßt den Lehrer und die anderen im Kurs. Danach trifft sie ihre Tandempartnerin Xinyi. |
| 2 Danke! Entschuldigung! | Lena kommt zu spät in den Unterricht. | Im Unterricht: Lena kommt zu spät und stößt an ihrem Platz mit einer Mitstudentin zusammen. Man entschuldigt sich und bedankt sich. |
| 3 Ich bin Studentin | Erste Stunde im Chinesischkurs: Die Studierenden stellen sich vor. | Erste Stunde im Chinesischkurs: Lena lernt die anderen Studierenden und den Lehrer kennen. Wer ist Student, wer kommt woher? |
| 4 Nicht, auch und alle | In der Pause kommen chinesische Studierende in Lenas Kurs. | In der Pause kommen chinesische Studierende in Lenas Kurs. Sie fragen, wer hier Lehrer ist und wer woher kommt. |
| 5 Wie heißt du? | Nach dem Unterricht stellt Xinyi Lena ihren Freund Haoran vor. | Nach dem Unterricht wartet Haoran, ein Freund von Xinyi, vor dem Gebäude. Xinyi stellt ihm Lena vor. |
| 6 Freut mich! | Beim Abendessen lernen Lena und Xinyi Haorans Freund Paul kennen. | Am Abend gehen Xinyi und Lena mit Haoran essen. Dort lernen sie seinen Freund Paul kennen, einen deutschen Arzt, und Pauls Kollegin Frau Li. |
| 7 Länder | Im Kurs erzählen alle, woher sie kommen. | Am nächsten Tag im Chinesischkurs: Herr Wang fragt, woher alle kommen. Lenas Mitstudierende kommen aus vielen verschiedenen Ländern. |

### Einheit 2: Zahlen und Familie

| Lektion | Szene in der App | Hintergrund für neue Sätze |
| --- | --- | --- |
| 8 Zahlen bis zehn | Bei Xinyis Familie fragt Lena die Nachbarskinder nach ihrem Alter. | Lena besucht Xinyis Familie. Xinyis kleiner Bruder spielt gerade mit Kindern aus der Nachbarschaft, und Lena fragt sie nach ihrem Alter. |
| 9 Wie alt bist du? | Im Café fragen sich Lena, Xinyi und Haoran nach ihrem Alter. | Im Café fragen sich Lena, Xinyi und Haoran nach ihrem Alter und erzählen von ihren Geschwistern. |
| 10 Meine Familie | Beim Abendessen fragen Xinyis Eltern Lena nach ihrer Familie. | Abendessen bei Xinyis Familie: Xinyis Eltern erzählen von sich und fragen Lena nach ihrer Familie in Deutschland. |
| 11 Wer ist das? | Paul zeigt auf dem Handy Fotos von seiner Familie. | Paul zeigt Lena und Xinyi auf dem Handy Fotos von seiner Familie. |
| 12 Wie viele? | Xinyi zeigt Lena den Campus. | Rundgang über den Campus: Xinyi zeigt Lena die Uni und die Grund- und Mittelschule, die zur Uni gehören. |

### Einheit 3: Orte (Orientierung in Peking)

| Lektion | Szene in der App | Hintergrund für neue Sätze |
| --- | --- | --- |
| 13 Wo bist du? | Auf dem Campus suchen sich Lena, Xinyi und Haoran per Telefon. | Lena will mit Xinyi und Haoran zu Xinyi nach Hause. Auf dem Campus finden sie sich erst nicht und telefonieren. |
| 14 Arbeit und Studium | Am Wochenende erzählen die vier, wo sie wohnen und arbeiten. | Am Wochenende sitzen Lena, Xinyi, Haoran und Paul zusammen und erzählen, wo sie wohnen, was sie machen und woher sie kommen. |
| 15 In der Stadt | Lena ist allein in der Stadt und fragt nach dem Weg. | Lena ist zum ersten Mal allein in der Stadt unterwegs. Sie sucht einen Supermarkt und eine Buchhandlung und fragt Passanten. |
| 16 Vorne und hinten | Xinyi erklärt Lena, was es rund um die Uni gibt. | Xinyi erklärt Lena, was es rund um die Uni gibt: Läden, Restaurants, ein Kino und ein Krankenhaus. |
| 17 Im Zimmer | Xinyi besucht Lena in ihrem Zimmer im Wohnheim. | Xinyi besucht Lena zum ersten Mal in ihrem Zimmer im Wohnheim. |

### Einheit 4: Essen und Trinken

| Lektion | Szene in der App | Hintergrund für neue Sätze |
| --- | --- | --- |
| 18 Was isst du gern? | Mittags in der Mensa reden Lena und Xinyi übers Essen. | Mittags in der Mensa: Lena und Xinyi holen sich Essen und erzählen, was sie gern essen und trinken. |
| 19 Ich möchte … | Lena, Xinyi und Haoran bestellen Frühstück. | Sonntagmorgen in einem Frühstückslokal: Lena, Xinyi und Haoran bestellen bei der Bedienung. |
| 20 Mahlzeiten | Xinyis Mutter fragt Lena in der Küche, was sie morgens, mittags und abends isst. | Xinyis Mutter kocht für Xinyi und Lena. In der Küche fragt sie Lena, was sie morgens, mittags und abends isst. |
| 21 Lecker! | Lenas Kurs geht mit Herrn Wang ins Restaurant. | Lenas Kurs geht mit Herrn Wang ins Restaurant. Alle probieren, loben das Essen und reden über die Preise. |

### Einheit 5: Zeit und Alltag (Lenas Woche)

| Lektion | Szene in der App | Hintergrund für neue Sätze |
| --- | --- | --- |
| 22 Wie spät ist es? | Ein gewöhnlicher Tag: Lena schaut immer wieder auf die Uhr. | Ein gewöhnlicher Tag: Von morgens bis abends schaut Lena immer wieder auf die Uhr. In der Pause erzählen sie und Xinyi, wann sie aufstehen und schlafen gehen. |
| 23 Welcher Tag ist heute? | Samstag im Café: Lena und Xinyi planen die nächsten Tage. | Samstag im Café: Lena und Xinyi schauen in den Kalender und planen die nächsten Tage. (Heute ist Samstag, der 28. November.) |
| 24 Wann? | Früh am Morgen treffen sich Lena und Paul im Café. | Lena und Paul treffen sich früh am Morgen im Café. Paul erzählt von seiner Arbeit im Krankenhaus, Lena von ihren Plänen. |
| 25 Mein Alltag | Lena, Xinyi und Haoran vergleichen ihren Alltag. | Nach dem Unterricht treffen Lena und Xinyi Haoran. Sie vergleichen ihren Alltag zwischen Arbeit, Uni und Feierabend. |

### Einheit 6: Einkaufen

| Lektion | Szene in der App | Hintergrund für neue Sätze |
| --- | --- | --- |
| 26 Was kostet das? | Lena und Xinyi kaufen im Supermarkt ein. | Samstagvormittag: Lena und Xinyi kaufen im Supermarkt ein und schauen danach in die Buchhandlung nebenan. |
| 27 Kleidung | Lena und Xinyi probieren in einem Geschäft Kleidung an. | Lena und Xinyi suchen in einem kleinen Bekleidungsgeschäft neue Sachen aus und probieren an. |
| 28 Dinge und Tiere | Lena besucht Haoran und seine Katze. | Lena besucht Haoran zu Hause. Unter dem Tisch liegt seine Katze, und Haoran zeigt ihr sein neues Handy und Fotos von Tieren. |

### Einheit 7: Freizeit

| Lektion | Szene in der App | Hintergrund für neue Sätze |
| --- | --- | --- |
| 29 Was machst du gern? | Freitagabend im Wohnheim: Lena und Xinyi erzählen, was sie gern machen. | Freitagabend im Wohnheim: Lena und Xinyi erzählen sich, was sie gern machen. Sie hören chinesische Lieder, und Xinyi schreibt Lena ein paar Zeichen auf. |
| 30 Was kannst du? | Beim Tandem erzählen Lena und Xinyi, was sie können und welche Sprachen sie sprechen. | Tandem in der Unibibliothek: Lena und Xinyi erzählen, was sie, ihre Familien und Freunde können und welche Sprachen sie sprechen. Lena hat ein paar Fragen zu Zeichen. |
| 31 Im Unterricht | In Herrn Wangs Stunde versteht Lena ein Wort nicht. | Lenas Chinesischstunde bei Herrn Wang: Alle lesen im Buch, und Lena versteht ein Wort nicht. Sie fragt nach. |
| 32 Unterwegs | Paul fährt Lena mit dem Auto zu Haoran. | Paul holt Lena an der Uni ab, und sie fahren mit seinem Auto zu Haoran. Unterwegs reden sie darüber, wie man in Peking unterwegs ist und wie Lenas Eltern herkommen. |
| 33 Das Wetter | Lena und Xinyi wollen in den Park, doch es fängt an zu regnen. | Samstagmorgen: Lena und Xinyi wollen in den Park. In Lenas Zimmer schauen sie nach dem Wetter, doch draußen ist es kalt, und es fängt an zu regnen. |

### Einheit 8: Erlebnisse und Menschen

| Lektion | Szene in der App | Hintergrund für neue Sätze |
| --- | --- | --- |
| 34 Was hast du gemacht? | Sonntag in der Mensa: Was haben Lena und Xinyi am Wochenende gemacht? | Sonntagmittag in der Mensa: Lena und Xinyi erzählen beim Essen, was sie am Wochenende gemacht haben. Danach sucht Lena ihr Handy. |
| 35 Gerade jetzt | Lena ist krank und wartet im Krankenhaus, in dem Paul arbeitet. | Lena ist krank und wartet im Krankenhaus, in dem Paul arbeitet. Zwischendurch telefoniert sie mit Xinyi, die zu Hause beim Essen sitzt. |
| 36 Lass uns … | Bei Paul zu Hause planen alle einen Ausflug. | Lena ist wieder gesund. Am Sonntag sind sie und Xinyi bei Paul zu Hause. Die Kinder spielen, und die Erwachsenen planen einen Ausflug. |
| 37 Freunde und Familie | Beim Ausflug in den Park reden alle über Freunde und Familie. | Am Samstag machen Lena, Xinyi und Haoran mit Paul und seinen Kindern einen Ausflug in den Park. Dabei reden alle über Freunde und Familie. |

Die Tests am Ende der Einheiten, die Trainings und der Abschlusstest haben keine eigene Szene.

## Geschichten, Gespräche und Podcasts

Zwischen den Lektionen stehen drei Arten kurzer Texte mit den festen Figuren. Sie spielen in derselben Welt wie die Lektionen davor und sind bewusst kurz und einfach. Format und Regeln: `docs/lerninhalte.md`, Abschnitt „Training, Geschichte, Gespräch und Podcast“.

- Geschichten: kurze Erzähltexte nur zum Lesen, ohne Sprecherrollen und ohne wörtliche Rede, 3 bis 6 kurze Sätze, danach 2 Verständnisfragen und 3 Aufgaben am Text (Lücke, Reihenfolge oder zweite Lücke, Wortpaare). Je eine steht direkt vor dem Test jeder Einheit.
- Gespräche: Rollenspiele in Alltagsszenen. Die Lernenden spielen Lena und wählen ihre Antworten selbst, das Gegenüber ist ein Mann, damit eine Frauen- und eine Männerstimme sprechen. 5 bis 8 Zeilen, Lena spricht mindestens zwei davon, danach 6 Aufgaben. Je Einheit eines, hinter der Lektion, mit der die Wörter seiner Szene vollständig sind.
- Podcasts: Xinyi und Haoran im Gespräch, 6 bis 12 Zeilen, danach 6 Aufgaben vor allem zum Hören. Je Einheit einer, nach einem Training oder hinter der Lektion, mit der seine Wörter vollständig sind.

Gespräche und Podcasts sind mit einer Frauen- und einer Männerstimme vertont. Ein neuer Text kommt schon vor seiner Vertonung in den Pfad: Ein Gespräch ohne Aufnahmen liest man ohne Lautsprecher, einen Podcast ohne Aufnahmen als Text.

Die Texte sollen lebendig wirken, nicht wie Übungsdialoge. Dafür gilt auf jeder Stufe:

- Jeder Text hat eine kleine Begebenheit mit einer Wendung, die aus dem Vorherigen folgt. Die Figuren handeln aus ihren Eigenschaften: Haoran liebt Baozi, kocht nicht, kauft im Netz und singt schlecht; Xinyi ist fleißig und streng, läuft jeden Morgen und singt gut; Lena ist neugierig und macht alles mit; Paul ist Arzt, läuft und hat einen großen Hund.
- Jede Zeile antwortet auf die vorige. Kein Themenwechsel ohne Anlass und keine Zeile, die nur ansagt, worum es gleich geht.
- Kontrast statt Zufall: Zwei Figuren unterscheiden sich oder reiben sich aneinander. Dass beide zufällig dasselbe tun, trägt keinen Text.
- Jede Handlung hat einen erkennbaren Grund. Was im Alltag seltsam wäre, braucht im Text eine Erklärung oder bleibt weg.
- Das Ende ist eine Reaktion, ein Gefühl oder eine Pointe, gern ein Rückgriff auf eine frühere Zeile. Es fasst nicht zusammen und rechnet nicht nach.
- Im Podcast reagiert am Ende, wen die letzte Pointe trifft, und leitet den Abschied ein.
- Eine Geschichte zeigt eine Szene mit einer Überraschung, nicht mehrere lose Ausschnitte.
- Rollenspiele beim Einkaufen, im Hotel oder in der Apotheke bekommen einen kleinen menschlichen Moment.

Ab HSK 3 sind die Texte etwa doppelt so lang (Grenzen in `docs/lerninhalte.md`, „Wie lang ein Text ist“). Der Platz gehört der einen Begebenheit: mehr Wendung, mehr Reaktion, nicht ein zweites Thema. Eine Geschichte gliedert sich in zwei oder drei Absätze, jeder ein Schritt der Handlung. Dazu kommen einige Alltagstexte als Spielart der Geschichte: ein Aushang in der Wohnanlage oder eine Nachricht einer Figur. Auch sie haben einen Anlass und einen kleinen Dreh (der Aushang betrifft gerade Lenas Plan, die Nachricht verrät etwas über die Schreiberin), sind aber im Ton echt: knapp, höflich, mit Anrede und Gruß, wie man sie wirklich liest.

Gelungene Beispiele: die Podcasts „Haoran und der Sport“, „Heißes Wasser“, „Neujahr bei Haoran“ und „Nach dem Fest“ und die Geschichte „Morgens um sechs“ (HSK 2).

| Nach Lektion | Text | Worum es geht |
| --- | --- | --- |
| 5 Wie heißt du? | Podcast „Und wer bist du?“ | Xinyi und Haoran stellen sich vor. Haoran ist kein Student und kein Lehrer, er ist einfach Haoran. |
| 6 Freut mich! | Gespräch „Der Sitznachbar“ | Lena hält ihren Sitznachbarn im neuen Kurs für einen Studenten, doch er ist der Lehrer, Herr Li. |
| 7 Länder | Geschichte „Zweimal Wang“ | Lenas Lehrer heißt Wang, und ein Mitstudent aus den USA auch. |
| 10 Meine Familie | Podcast „Große Schwester, kleiner Bruder“ | Xinyi und Haoran erzählen von ihren Familien. Xinyi ist eine große Schwester, Haoran ein kleiner Bruder. |
| 12 Wie viele? | Gespräch „Chinesische Freunde“ | Beim Abendessen fragt Xinyis Vater Lena nach ihren chinesischen Freunden, und er wird der dritte. |
| 12 Wie viele? | Geschichte „Zwei große Schwestern“ | Xinyis kleiner Bruder hat zwei große Schwestern: Xinyi und seine „deutsche große Schwester“ Lena. So eine hat keiner seiner Mitschüler. |
| 15 In der Stadt | Podcast „Bei den Eltern wohnen“ | Haoran wohnt bei seiner Firma, das gefällt seiner Mutter nicht. Xinyi wohnt bei ihren Eltern, das gefällt ihrer Mutter, ihr selbst nicht. An der Uni wohnen will sie trotzdem nicht, das gefiele ihrer Mutter nicht. |
| 16 Vorne und hinten | Gespräch „Nach dem Weg fragen“ | Lena fragt einen Passanten nach einer Buchhandlung vor dem Krankenhaus, und das Krankenhaus steht direkt hinter ihr. |
| 17 Im Zimmer | Geschichte „Vorne oder hinten?“ | Lena und Xinyi warten aufeinander, jede in einer anderen Buchhandlung an der Uni. |
| 19 Ich möchte … | Gespräch „Frühstück bestellen“ | Haoran holt das Frühstück und fragt Lena, was sie möchte. Sie nimmt zwei Baozi, er bestellt acht: zwei für sie, sechs für sich. |
| 20 Mahlzeiten | Podcast „Immer Baozi?“ | Haoran isst morgens und mittags Baozi, abends Jiaozi, und kocht nie selbst. |
| 21 Lecker! | Geschichte „Jiaozi statt Hamburger“ | Lena kommt aus Hamburg, isst aber lieber Jiaozi, am liebsten bei Xinyis Mutter. |
| 23 Welcher Tag ist heute? | Podcast „Sieben Stunden“ | Abends um acht in Peking ist es in Deutschland 13 Uhr. Wenn Haoran am Montag um sechs aufsteht, ist dort noch Sonntagabend. |
| 24 Wann? | Gespräch „Viel zu früh!“ | Paul will sich um halb sieben mit Lena treffen, Lena lieber um neun, da ist Paul schon im Krankenhaus. Sie treffen sich um halb acht. |
| 25 Mein Alltag | Geschichte „Niemand da“ | Lena kommt pünktlich zum Unterricht, aber es ist Samstag. |
| 27 Kleidung | Podcast „Fünfhundert Yuan“ | Haoran hat für seine neue Kleidung 500 Yuan bezahlt. Xinyi hat dasselbe Teil für 100 Yuan aus dem kleinen Laden hinter der Uni, da will Haoran jetzt auch hin. |
| 28 Dinge und Tiere | Gespräch „Handeln im Kleiderladen“ | Im kleinen Laden hinter der Uni will der Verkäufer 300 Yuan. Lena sagt, dass Xinyi dasselbe für 100 hat, und weil er Xinyi kennt, bekommt sie es auch für 100. |
| 28 Dinge und Tiere | Geschichte „Besetzt!“ | Haoran will abends zu Hause am Computer arbeiten, doch seine Katze schläft darauf. Er arbeitet am Handy. |
| 31 Im Unterricht | Podcast „Wer schreibt schöner?“ | Haoran kann als Chinese natürlich Zeichen schreiben, aber Paul schreibt schöner: Er schreibt jeden Tag mit der Hand, Haoran am Computer. |
| 32 Unterwegs | Gespräch „Mit dem Taxi“ | Der Taxifahrer erzählt, dass sein Sohn mit einer Deutschen befreundet ist, und ist Haorans Vater. |
| 33 Das Wetter | Geschichte „Ein Lied für Regentage“ | Regen statt Kino: Xinyi singt, und Lena lernt mitzusingen. |
| 35 Gerade jetzt | Podcast „Wie war dein Wochenende?“ | Haoran war krank und hat zu Hause geschlafen. Xinyi war mit Lena im Kino und hat den halben Film verschlafen. |
| 37 Freunde und Familie | Gespräch „Ein neugieriger Herr“ | Ein älterer Herr im Park lobt Lenas Chinesisch und möchte sie mit seinem Sohn bekannt machen, einem dreißigjährigen Arzt. Lena entkommt zu ihren Freunden. |
| 37 Freunde und Familie | Geschichte „Ein Sonntag bei Paul“ | Lena sucht bei Paul ihr Handy. Pauls Tochter hat es und telefoniert gerade mit Lenas Mutter. |

Die Podcasts stehen nach dem Training, das auf die genannte Lektion folgt, nur „Immer Baozi?“ direkt hinter Lektion 20, mit der die Wörter für die Mahlzeiten da sind. Das Gespräch nach Lektion 19 steht ebenfalls nach dem Training.

Was die Texte über die Figuren festlegen (gilt auch für neue Lektionen):

- Xinyi und Haoran machen zusammen einen kleinen Podcast für Chinesischlernende. Sie begrüßen mit 大家好. Zum Schluss kommt noch ein letzter Gedanke oder Witz aus dem Gespräch, dann leitet einer den Abschied ein (mit 好 oder einem Dank), und sie verabschieden sich mit 再见 oder 大家再见. Die Hörer sprechen sie nur an, wo es zum Thema passt, nicht als feste Frage am Ende.
- Kinder sprechen junge Frauen wie Lena mit 姐姐 an; für Xinyis kleinen Bruder ist Lena seine „deutsche große Schwester“. So eine hat keiner seiner Mitschüler. Ausnahme: Das Kind der neuen Nachbarn in HSK 3 nennt Lena 阿姨, sehr zu ihrer Verwunderung (Rolle 1).
- Xinyis kleiner Bruder geht auf eine große Grundschule mit 800 Kindern.
- Lena hat freitags um acht Uhr Unterricht.
- Lena isst lieber Jiaozi als Hamburger. Morgens isst sie gern Brot und trinkt Milch (Lektion 20).
- Haoran hat eine Katze, die er sehr gern hat. Abends schläft sie auch mal auf seinem Computer. Paul hat einen großen Hund, Lenas Familie einen kleinen; Xinyi hat kein Haustier.
- Haorans Vater weiß von Lena, Haoran hat ihm von ihr erzählt.
- Lena verlegt öfter ihr Handy (Lektion 34 und Geschichte „Ein Sonntag bei Paul“, in der Pauls Tochter damit gerade mit Lenas Mutter telefoniert).
- Xinyi hat im Kino neben Lena den halben Film verschlafen.
- Der Verkäufer im kleinen Laden hinter der Uni kennt Xinyi. Darum bekommt Lena dort dasselbe Teil wie Xinyi auch für 100 Yuan.
- Lenas erste chinesische Freunde sind Xinyi (die erste) und Haoran. Xinyis Vater nennt sich seitdem im Scherz ihren dritten chinesischen Freund.
- Haoran wohnt nicht bei seinen Eltern, das gefällt seiner Mutter nicht. Xinyi wohnt bei ihren Eltern und wäre lieber selbstständig.
- Haoran isst am liebsten Baozi, auch mehrmals am Tag, und kocht nicht.
- Lena steht um sieben auf, Paul um fünf; um neun ist Paul im Krankenhaus.
- Paul schreibt jeden Tag Zeichen von Hand und schreibt schöner als Haoran, der meist am Computer schreibt.
- Lena hat keinen festen Freund.

### HSK 2

Gleiche Regeln wie bei HSK 1, nur hat jede Rolle ihren eigenen Rhythmus (`docs/lerninhalte.md`, „Wo die Knoten stehen“): Die Texte stehen hinter der Lektion, mit der ihre Wörter und ihre Grammatik vollständig sind, oder später, wenn die Handlung es verlangt. Die Reihenfolge folgt der Zeitlinie der Rolle.
- Rolle 12 (Dezember): Es ist Winter. Haoran ist jeden Winter erkältet, weil er nie einen Mantel anzieht; er sagt, Kälte mache ihm nichts. Lena hat sich einen neuen Mantel gekauft.
- Die Uni feiert Ende Dezember einen Neujahrsabend (新年晚会); Xinyi singt dort, Haoran auch. Der Abend geht bis Mitternacht.
- Zum Jahresende blickt Lena zurück: Ihr Chinesisch ist viel besser geworden, am Anfang verstand sie fast nichts, jetzt spricht sie fast jeden Tag Chinesisch. Sie möchte Peking nicht verlassen. Xinyi will im übernächsten Jahr zum Studium nach Deutschland.

| Nach | Text | Worum es geht |
| --- | --- | --- |
| Wie weit ist es? | Podcast „Fünf Minuten zu Fuß“ | Haoran wohnt fünf Minuten zu Fuß von der Firma, zu den guten Baozi fährt er aber eine Stunde U-Bahn. Neben das Restaurant ziehen hilft nicht: Von dort wäre es eine Stunde zur Firma. Am Samstag fahren Haoran und Xinyi zusammen hin. |
| Komm rein! | Gespräch „Wo bist du denn?“ | Paul lotst Lena am Telefon von der Haltestelle zu seiner Wohnung: links, am Supermarkt rechts, Haus 5, 三楼. |
| Komm rein! | Geschichte „Andersherum“ | Xinyi vertauscht Haus und Stockwerk und landet in Haus 3 im 五楼 statt in Haus 5 im 三楼. Ein Mädchen, das Pauls großen Hund kennt, bringt sie hin. Peinlich, denn Xinyi ist aus Peking. |
| Im Netz ist es billiger | Podcast „Im Netz oder im Laden?“ | Xinyi kauft lieber mit Freunden im Kaufhaus ein, Haoran alles im Netz, auch Äpfel, für 3000 Yuan im Monat. Dass das 36 000 im Jahr sind, stört ihn nicht: Im Netz ist es ja billiger. |
| Zu lang! | Gespräch „Eine Hose für den Bruder“ | Lena kauft eine Hose für ihren Bruder: Die schwarze ist zu lang, die weiße 200 Yuan teurer, die kleinere passt. |
| Ein Paket für Hamburg | Geschichte „Ein Apfel zu Heiligabend“ | Am 24. Dezember kostet im Kaufhaus ein Apfel 20 Yuan. Xinyi schenkt Lena einen, und Lena kauft auch einen und schenkt ihn Xinyi. |
| Jeden Morgen laufen | Podcast „Haoran und der Sport“ | Haoran spielt ab und zu mit Leuten aus der Firma Basketball, am liebsten isst er aber zu Hause Baozi und schaut Spiele. Xinyi läuft jeden Morgen und will morgen um sechs vor seiner Tür auf ihn warten. |
| Schneller als ich | Gespräch „Im Schwimmbad“ | Im Schwimmbad der Uni lobt ein Sportlehrer Lena. Lena findet sich zu langsam, Xinyi schwimmt viel schneller als sie. |
| Tanzen auf dem Platz | Geschichte „Morgens um sechs“ | Paul läuft jeden Morgen um sechs. Am Sonntag läuft Lena mit, ruht sich auf einem Platz aus und tanzt dort mit. Seitdem tanzt sie sonntagmorgens, statt zu laufen. |
| In der Apotheke | Gespräch „In der Apotheke“ | Lena holt in der Apotheke Medizin für Haoran, der erkältet ist. Er hat jeden Abend um zehn Feierabend; der Apotheker meint, er sei wohl zu müde, und gibt ein Mittel gegen Erkältung für morgens und abends. |
| Bleib im Bett! | Podcast „Heißes Wasser“ | Haoran ist erkältet. Mutter, Vater und Schwester raten ihm 多喝热水, Xinyi auch. Zehn Gläser hat er heute getrunken, der Kopf tut trotzdem weh. |
| Bleib im Bett! | Geschichte „Haoran bleibt im Bett“ | Haoran bleibt erkältet im Bett, seine Katze auch. Lena bringt grünen Tee statt Kaffee, und arbeiten soll er heute nicht. |
| Schon wieder vergessen | Podcast „Die Nacht vor der Prüfung“ | Xinyi hat ab Montag Prüfungen, lernt jeden Abend und geht um zwölf schlafen; gestern rief Haoran genau dann an. Er selbst ging als Schüler um zwei schlafen und war in der Prüfung sehr müde. |
| Fertig! | Gespräch „Eine Frage zur Prüfung“ | Lena hat in Aufgabe drei 忙 statt 忘 geschrieben, weil sie zu schnell war: Sie hat „vergessen“ vergessen, sagt Herr Wang. Er rät: erst fertig schreiben, dann noch einmal nachsehen. |
| Die große Prüfung | Geschichte „Die Beste der Klasse“ | Xinyi war in der Oberstufe Klassenbeste, ihre Mutter ließ sie jeden Abend lernen. Jetzt lässt sie Lena jeden Abend zehn Schriftzeichen schreiben und nicht ins Kino gehen. |
| Wer ist wer? | Podcast „Neujahr bei Haoran“ | Zum Frühlingsfest war Haoran bei seiner Familie, diesmal auch der Freund seiner Schwester: groß, lacht gern. Die Mutter fragt nach Haorans Freundin, und er sagt „nächstes Jahr“, wie schon im letzten Jahr. |
| Die Tür steht offen | Gespräch „Opa fragt“ | Am Neujahrsabend zeigt Xinyis Opa Lena den Fisch an der Tür und fragt, wann man in Deutschland Neujahr feiert. Er lobt ihr Chinesisch, Lena antwortet bescheiden. |
| Alle sind fröhlich | Geschichte „Der Fisch bleibt“ | Xinyis Oma hat einen großen Fisch gekocht. Lena möchte ihn aufessen, doch Oma sagt lachend, den Fisch isst man nicht auf. Lena hört auf und fragt, ob sie ihn morgen essen darf. Morgen ja, sagt Oma fröhlich. |
| Im Hotel | Gespräch „An der Rezeption“ | Lenas Eltern und ihr Bruder sind gelandet. An der Hotelrezeption übersetzt Lena: drei Personen, zwei Zimmer, eins für die Eltern und eins für den Bruder; sie kommen aus Deutschland und sind am Nachmittag angekommen. |
| Auf der Großen Mauer | Geschichte „Auf der Mauer“ | Lena und ihr Bruder laufen zwei Stunden auf der Mauer, die Eltern sind etwas müde und warten unten. Als die beiden zurückkommen, sitzen die Eltern mit einem chinesischen Opa zusammen: Sie sprechen Deutsch, er Chinesisch, und alle reden fröhlich. Er lädt sie zum Tee ein, und Lenas Vater hat jetzt auch einen chinesischen Freund. |
| Der letzte Abend | Podcast „Noch nie im Ausland“ | Haoran war noch nie im Ausland, Xinyi einmal in Japan. Haoran schlägt eine Reise nach Hamburg vor, wo Lena zu Hause ist, und fragt nach Baozi. Hamburger schmecken ihm nicht so gut, gekocht hat er noch nie. Also isst er in Hamburg eben Hamburger. |
| Kommt herein! | Gespräch „Alles Gute!“ | Lena kommt zu Paul, alle sind schon da und singen ihr das Geburtstagslied. Xinyi hat den Geburtstag verraten; den Kuchen hat Haoran im Netz gekauft, und Lena bedankt sich. |
| Frühling im Park | Geschichte „Lange Nudeln“ | Zu Lenas Geburtstag kocht Xinyi ihr eine sehr lange Nudel. Lena isst sie langsam, zehn Minuten lang, alle schauen zu und lachen, als sie es schafft; eine so lange Nudel hat Paul noch nie gesehen. |
| Frühling im Park | Podcast „Nach dem Fest“ | Lena ist 23 geworden, gefeiert wurde bei Paul. Haoran hat ihr vorgesungen, nicht gut, aber Lena hat sich gefreut. Am Tag danach waren Xinyi, Haoran und Lena im Park: etwas kalt, schöne Blumen, viele Vögel. Lena hofft, auch nächstes Jahr in Peking Geburtstag zu feiern. |
| Schon wieder Winter | Podcast „Schon wieder erkältet“ | Haoran ist wieder erkältet. Xinyi hat allen gesagt, dass heißes Wasser nicht hilft, und diesmal sagt niemand „viel heißes Wasser trinken“, auch seine Mutter nicht. Nach einem Tag Warten sagt Haoran es sich selbst und trinkt zehn Gläser. Geholfen hat es nicht, weil er es sich selbst gesagt hat, meint er. Xinyi gibt auf und sagt es ihm. |
| Wer macht mit? | Gespräch „Wer singt?“ | Ein Mitstudent organisiert den Neujahrsabend und sucht Programmpunkte. Lena singt nicht gut und schlägt Haoran vor. Der war schon da und wurde abgewiesen, weil er nicht von der Uni ist; als Freund von Lena und Xinyi darf er doch. Lena nennt seinen Gesang „interessant“, nicht „schön“. Haoran sagt sofort zu: zwei Stunden. Lena setzt sich dann ganz nach hinten. |
| Der Neujahrsabend | Geschichte „Haoran singt“ | Nach Xinyi singt Haoran ein Lied, das alle kennen, so schlecht, dass viele lachen; er singt immer fröhlicher. Xinyi singt mit, dann Lena, dann der ganze Saal, und Haoran ist nicht mehr zu hören. Er glaubt, allen habe sein Lied gefallen, und will nächstes Jahr wieder singen. Xinyi sagt ja, aber alle singen mit. |

Was die HSK-2-Texte über die Figuren festlegen:

- Paul wohnt in Haus Nummer 5 (五号楼) im 三楼, auf Deutsch im zweiten Stock. Von der Bushaltestelle geht man nach links und am Supermarkt nach rechts. In Haus 3 wohnt ein Mädchen, das Pauls großen Hund kennt. Xinyi hat bei ihrem ersten Besuch Haus und Stockwerk vertauscht.
- Haoran geht zu Fuß fünf Minuten zur Firma. Seine liebsten Baozi gibt es in einem kleinen Restaurant, eine Stunde mit der U-Bahn von seiner Wohnung und eine Stunde von der Firma.
- Haoran kauft fast alles im Netz, auch Äpfel, und gibt dort etwa 3000 Yuan im Monat aus; das findet er nicht viel, weil es im Netz billiger ist. Xinyi kauft lieber mit Freunden im Kaufhaus ein, Kleidung aus dem Netz hatte bei ihr schon die falsche Farbe.
- An Heiligabend haben sich Lena und Xinyi gegenseitig einen Apfel geschenkt, gekauft für je 20 Yuan im Kaufhaus.
- Haoran spielt ab und zu mit Leuten aus der Firma Basketball; am liebsten isst er zu Hause Baozi und schaut Ballspiele.
- Xinyi läuft jeden Morgen und schwimmt viel schneller als Lena.
- Paul läuft jeden Morgen um sechs. Lena tanzt sonntagmorgens mit einer Gruppe auf einem Platz.
- Haoran ist im Winter erkältet und hat jeden Abend um zehn Feierabend. Lena holt ihm Medizin aus der Apotheke und bringt ihm grünen Tee; er hätte lieber Kaffee.
- Xinyi hat im Januar selbst Prüfungen und geht dann um zwölf schlafen. Haoran ging als Schüler um zwei schlafen. Xinyi war in der Oberstufe Klassenbeste; jetzt lässt sie Lena jeden Abend zehn Schriftzeichen schreiben.
- Zum Frühlingsfest war der feste Freund von Haorans älterer Schwester bei Haorans Familie; er ist groß und lacht gern. Haorans Mutter fragt Haoran nach einer Freundin, und er sagt schon zum zweiten Mal „nächstes Jahr“. Xinyis Opa lobt Lenas Chinesisch. Am Neujahrsabend lässt Lena den Fisch von Xinyis Oma übrig und darf ihn am nächsten Tag essen.
- Lenas Eltern und ihr Bruder besuchen Lena in Peking: Die Eltern teilen sich ein Hotelzimmer, der Bruder hat eins für sich; er ist zum ersten Mal in China. Auf der Großen Mauer haben die Eltern unten einen chinesischen Opa kennengelernt; seitdem hat Lenas Vater auch einen chinesischen Freund. Als Kind mochte Lena kein Gemüse. Xinyi war einmal in Japan; Haoran war noch nie im Ausland und hat noch nie gekocht.
- Lena ist im Frühling 23 geworden. Gefeiert wurde bei Paul: Xinyi hat den anderen den Tag verraten, Haoran hat den Kuchen im Netz gekauft und ihr vorgesungen (nicht gut), Xinyi hat ihr eine lange Nudel gekocht, die Lena langsam in zehn Minuten gegessen hat. Lena hofft, auch nächstes Jahr in Peking Geburtstag zu feiern.
- Am letzten Abend des Besuchs essen Lenas Familie, Xinyi, Haoran und Paul in einem Restaurant, das Xinyi ausgesucht hat (Lektion „Der letzte Abend“). Lena bestellt, weil ihre Eltern kein Chinesisch sprechen; Paul fährt die Familie am nächsten Morgen zum Flughafen. Lena und Xinyi haben sich an der Uni kennengelernt, Lena und Paul in einem Restaurant. Am Abend davor hat die Familie bei Xinyi Jiaozi gegessen; Lenas Mutter möchte, dass Lena jeden Tag zu Hause anruft.
- Zu ihrem Geburtstag ist Lena mit dem Bus zu Paul gefahren, Pauls Tochter hat ihr ein Geschenk gegeben. Am Montag danach erzählt Lena im Kurs bei Herrn Wang davon (Lektion „Lena erzählt“).

### HSK 3

Gleiche Regeln wie bei HSK 2. HSK 3 erzählt Lenas zweites Jahr in Peking, von Mai bis Dezember, in zwölf Rollen. Die Texte der Rollen kommen in eigenen Paketen und werden hier nachgetragen.

Stockwerke zählen die Sätze wie in China, die Übersetzung nennt den deutschen Stock: 五层 ist auf Deutsch der vierte Stock, wörtlich (`lit`) das 5. Geschoss.

Was die HSK-3-Lektionen über die Figuren festlegen:

- Rolle 1 (Mai): Lena und Xinyi ziehen zusammen in eine Wohnung in einer Wohnanlage (小区) nahe der Uni, in Haus 3 (三号楼) im 五层, also im vierten Stock. Lena wohnte vorher im Wohnheim, Xinyi bei ihren Eltern. Jede hat ein eigenes Zimmer, beide sind damit zufrieden.
- Beim Umzug an einem Wochenende helfen Haoran und Paul, Paul kommt mit dem Auto. Der Aufzug ist kaputt, alle tragen die Kisten über die Treppe. Die meisten Kisten gehören Lena.
- Ein großes neues Sofa hat Haoran im Netz gekauft, ein älteres kam von Xinyis Eltern. Das alte schenken die beiden den neuen Nachbarn. Haoran duscht gern abends und hat einer der beiden seinen alten Computer geschenkt.
- Über ihnen im 六层 zieht eine Familie ein: 王叔叔 und 李阿姨, auf Deutsch Herr Wang und Frau Li (weder Lenas Lehrer noch Pauls Kollegin), ein Ehepaar mit einem kleinen Kind und einer Katze. Frau Li ist sehr herzlich und schenkt den beiden einen selbst gebackenen Kuchen. Das Kind sagt zu Lena 阿姨 statt 姐姐, wie Kinder sonst junge Frauen nennen; daran knüpft die Geschichte „Tante Lena“ an.
- Lena und Xinyi reden die Nachbarn mit 叔叔 und 阿姨 an, wie man Ältere aus der Nachbarschaft anspricht.
- Rolle 2 (Mai): Lena eröffnet ein Konto und bekommt eine chinesische Bankkarte, Xinyi hilft ihr dabei. Danach kauft Lena ein gebrauchtes Fahrrad. Xinyi fährt jeden Tag mit dem Rad zur Uni, Paul jeden Tag mit dem Auto ins Krankenhaus.
- Rund um die Wohnanlage: Die Uni liegt südlich der Wohnanlage, dazwischen erst der Supermarkt, dann die Bank; die U-Bahn-Station liegt südöstlich. Auf dem Weg zur Uni kommt man an zwei Kreuzungen vorbei. Zur Bank geht man zu Fuß, Bus oder Taxi braucht man nicht.
- Lenas Rad ist eines Tages vor dem Supermarkt verschwunden. Wer es genommen hat, erzählt erst die Geschichte nach Lektion 8: Haoran, weil seines kaputt war.
- Herr Wang (王叔叔) kommt aus dem Nordosten Chinas (东北).
- Rolle 3 (Juni): Haoran arbeitet in einem Büro im 八层, der Sitzungsraum ist im 三层. Sein Chef (经理) ist ein Mann und hat in den Sätzen keinen Namen. Der ältere Kollege 老李 ist ein alter Freund des Chefs und spielt gut Basketball. 老李 und der Chef nennen Haoran 小刘.
- Normalerweise ist Haoran um halb neun im Büro. An einem Montag ist um Viertel nach neun Sitzung, und er kommt eine Viertelstunde zu spät; der Chef war schon um halb acht da, 老李 um acht. Mittags schläft Haoran normalerweise ein bisschen im Büro, 老李 auf seinem Stuhl.
- Haorans Computer im Büro ist alt und geht eines Tages nicht an. Die E-Mail an den Chef schickt er mit dem Handy, aber an die falsche Adresse.
- Die Sitzungen sind zu lang. Haorans Idee: alle Stühle aus dem Sitzungsraum holen. Der Chef beschließt, dass am nächsten Montag keiner sitzt, und die Sitzung ist nach zwanzig Minuten vorbei.
- Im Juli will Haoran mit Lena und Xinyi verreisen, Xinyi hat dann Ferien. Haoran bittet um Urlaub; was der Chef sagt, erzählt erst die Geschichte nach Lektion 13, wohin die Reise geht, Rolle 6.
- Rolle 4 (Juni): Xinyis Opa (爷爷) hat wieder Fieber. Xinyis Vater bringt ihn in Pauls Krankenhaus, Paul (韦医生) untersucht ihn. Opa sagt immer, ihm fehle nichts, und will nie ins Krankenhaus; früher war er selten krank. Xinyi ist die ganze Zeit bei ihm, Xinyis Oma pflegt ihn jeden Tag.
- Pauls Rat: viel Ruhe, viel trinken, besser keinen Kaffee; die Medikamente vor dem Essen. Opa muss ein paar Tage im Krankenhaus bleiben.
- Lena, Xinyi und Haoran besuchen Opa um drei Uhr nachmittags und bringen Bananen und Äpfel mit; Haoran isst Opas Apfel. Opa will lieber nach Hause, der Arzt ist dagegen.
- Nach einigen Tagen wird Opa entlassen, Xinyi holt ihn ab. Kaum zu Hause, will er in den Park. Haoran ist ungefähr so groß wie sein Vater.
- Rolle 5 (Juli): Xinyis Prüfungen sind vorbei, danach hat sie Ferien. Sie hat zwei Wochen lang wiederholt und in jeder Prüfung sehr gute Noten, ist über eine Note aber trotzdem traurig. Haoran sagt, seine Noten in der Schule seien viel schlechter gewesen als Xinyis.
- In Peking ist es über 35 Grad heiß. Lena und Xinyi sitzen unter der Klimaanlage, essen Eis und Wassermelone und lassen sich Essen liefern. Xinyi mag den Sommer am liebsten, lieber als Lena. Lena trinkt fast nie heißes Wasser, aber gern Eiswasser; Xinyis Mutter sagt, Eiswasser sei nicht gut für den Körper. In Hamburg ist der Sommer nicht besonders heiß.
- Rolle 6 (Juli): Lena, Xinyi und Haoran fahren mit dem Schnellzug (高铁) von Peking nach Qingdao ans Meer, vier bis fünf Stunden. Das Hotel (宾馆) hat Haoran im Netz gefunden, der Service ist gut. Bei der Kontrolle braucht Lena ihren Pass. Haoran vergisst seine Zahnbürste, Lena hat zwei dabei; im Zug isst Haoran Instantnudeln.
- In Qingdao ist es kühler als in Peking. Am Strand sind viele Touristen, Haoran fotografiert mit seiner neuen Kamera die ganze Zeit, Xinyi will Boot fahren. Abends essen sie in einem bekannten Restaurant am Meer: Haoran bestellt viel Fisch und lädt ein, Lena und Haoran trinken Bier aus Qingdao, Xinyi trinkt keinen Alkohol.
- Beim Kleiderkauf findet Lena kaum etwas in ihrer Größe: Ein Rock ist ihr zu klein, passende Schuhe findet sie nicht, nur eine blaue Bluse passt. Xinyi probiert drei Oberteile an und kauft ein Paar Schuhe.
- Auf dem Markt kauft Lena Obst und Hühnerfleisch. Der Obsthändler rechnet in Jin (ein Kilo sind zwei Jin) und schenkt ihr einen Apfel.
- Rolle 7 (August): Haorans ältere Schwester heiratet ihren festen Freund, einen Maler. Haoran lädt Lena, Xinyi und Paul ein. In den Sätzen haben die Schwester und ihr Mann keinen Namen; vor der Hochzeit heißt er 姐姐的男朋友, danach 姐姐的爱人 (新郎, 新娘 und 姐夫 stehen in keiner Liste bis HSK 3).
- Der Bräutigam ist groß, hat kurze Haare und sieht auf Haorans Foto im weißen Hemd wie ein Lehrer aus; Lena hielt ihn dafür. Die Schwester ist viel kleiner als er.
- Auf der Feier wird gesungen und getanzt, sogar Paul tanzt. Haorans Mutter weint vor Freude. Gäste geben rote Umschläge mit Geld (Kultur-Karte). Am Tag danach schauen alle die Fotos an, und das Paar fliegt in die Flitterwochen.
- Rolle 8 (September): Das neue Semester beginnt, Lena ist seit einem Jahr in Peking und kennt Xinyi seit einem Jahr. In ihrem Kurs (班) sind Auslandsstudierende aus vielen Ländern, acht Männer und zehn Frauen; ihr Lehrer ist Herr Wang (王老师), der verlangt, dass sie jeden Tag Zeichen schreiben. Lena liest jeden neuen Text dreimal laut, Satz für Satz.
- Lena leiht in der Uni-Bibliothek Wörterbücher aus; Xinyi macht sich im Unterricht schöne Notizen.
- Pauls Sohn geht in die zweite Klasse der Mittelschule (初中二年级), ist klug und besonders gut in Mathe, spielt aber gern Computerspiele. Er hat sieben Stunden am Tag und um halb fünf Schulschluss.
- Lena hilft den neuen Auslandsstudierenden mit Tipps. Xinyi möchte in Deutschland studieren.
- Rolle 9 (September): Vor dem Mittherbstfest kaufen Lena und Xinyi Mondkuchen. Am Festabend sind Lena und Haoran bei Xinyis Eltern zu Gast; Opa, Oma und Xinyis kleiner Bruder sind auch da. Xinyis Vater kommt aus dem Norden und isst gern Nudeln, Xinyis Mutter aus dem Süden und isst lieber Reis.
- Nach dem Essen schauen alle in den Mond, und Oma erzählt die alte Geschichte von der Frau, die auf den Mond flog und dort mit einem Hasen lebt. Der kleine Bruder glaubt alles, was Oma erzählt.
- Rolle 10 (Oktober): Die Uni hat ein Sportfest. Xinyi läuft die 800 Meter und wird Erste, Lena spielt Badminton und wird es nicht; vorher trainiert sie jeden Abend, Haoran hilft ihr. Pauls Sohn treibt jeden Vormittag eine halbe Stunde Sport in der Schule (Pausengymnastik).
- Rolle 11 (November): Lena geht am Wochenende mit Pauls beiden Kindern in den Zoo; Pauls Tochter ist 1,25 m groß, sein Sohn 1,60 m. Auf dem Land steigen Lena, Xinyi und Haoran auf einen Berg, Haoran langsam. Haorans Vater fährt seit über zwanzig Jahren in Peking Taxi. Lena schreibt ihrer Schwester in Hamburg einen Brief mit fünf Herbstfotos; den letzten Absatz schreibt sie auf Chinesisch.

| Nach | Text | Worum es geht |
| --- | --- | --- |
| Wohnung gesucht | Podcast „Ausziehen“ | Xinyi zieht mit Lena zusammen, zehn Minuten zu Fuß von ihren Eltern. Ihre Mutter war dagegen, ist jetzt einverstanden, bringt aber jeden Abend Essen, weil sie ihr Essen besser findet als Xinyis. Für Haoran ist das kein Ausziehen. Ein Zimmer für ihn gibt es nicht, aber er hilft am Samstag beim Umzug und bekommt dafür Jiaozi. |
| Umzugstag | Gespräch „Zehn Stockwerke zu hoch“ | Der Fahrer der Umzugsfirma kommt wegen des Verkehrs zu spät. Lena sagt 是五层, er hört 十五层 und trägt die erste Kiste über die Treppe zehn Stockwerke zu hoch. Holen soll sie Paul, der jeden Morgen läuft. |
| Neue Nachbarn | Geschichte „Tante Lena“ | Der vierjährige Sohn der Nachbarn nennt Xinyi 姐姐, Lena aber 阿姨. Xinyi meint, Lena gehe zu spät ins Bett, und nimmt ihr abends das Handy ab. Am nächsten Morgen nennt der Junge den Grund: Lena ist größer als seine Mutter. Seitdem setzt Lena sich hin, sobald sie ihn sieht. |
| In der Bank | Gespräch „Am Bankschalter“ | Der Angestellte am Schalter liest im Pass „Hamburg“, hat dort zwei Jahre studiert und will Deutsch sprechen. Lena will Chinesisch sprechen und fragt ihn nach Hamburg; er schwärmt vom Hamburger Brot und vergisst darüber Karte und Deutsch. Zum Abschied sagen beide „Auf Wiedersehen“ auf Deutsch. |
| Wo ist mein Fahrrad? | Geschichte „Wer hat das Fahrrad?“ | Lenas Rad ist vor dem Supermarkt weg. Abends steht es frisch gewaschen vor dem Haus: Haorans Rad war dort kaputtgegangen, er hatte es eilig und nahm Lenas. Er hatte dreimal angerufen, sie hat es nicht gehört. Lena hofft, dass sein Rad noch einmal kaputtgeht. |
| Wo ist Norden? | Podcast „Immer nach Norden“ | Lena hat nach dem Weg gefragt und nur „东边就是东边“ gehört. Haoran gibt zu, dass er nie weiß, wo Norden ist, obwohl sein Vater Taxifahrer ist. Einmal war sein Handy leer, und er hörte „北边就是北边“; sein Vater holte ihn mit dem Auto ab. |
| Montagmorgen | Podcast „Eine Viertelstunde“ | Haoran kommt zur Sitzung und abends zum Podcast eine Viertelstunde zu spät. Seine Uhr geht fünfzehn Minuten vor, damit er früher da ist, aber weil er das weiß, rechnet er sie zurück. Xinyi will ihm nächstes Mal eine frühere Zeit sagen, doch er hört mit; da droht sie, ihn im Büro abzuholen. |
| Eine gute Idee | Nachricht „Sitzung im Stehen“ | Der Chef schreibt in den Gruppenchat: Ab Montag wird nach Xiao Lius Idee im Stehen getagt, am Freitag kommen die Stühle aus dem Sitzungsraum. 老李 soll auch im Stehen nicht schlafen. Dauert die Sitzung nur eine halbe Stunde, gibt der Chef Kaffee aus; Xiao Liu soll diesmal nicht zu spät kommen. |
| Eine gute Idee | Gespräch „Besuch im Büro“ | Lena bringt Haoran das Handy, das er bei ihr und Xinyi vergessen hat. Der Chef hält sie für Haorans Freundin und freut sich für die Mutter. Anrufen kann er Haoran nicht: Das Handy hat Lena. |
| Urlaub nehmen | Geschichte „Urlaub im Juli“ | Haoran rechnet mit einem Nein, doch der Chef sagt sofort ja. Von 老李 erfährt er, dass der Chef im Juli selbst zwei Wochen Urlaub macht. 老李 bleibt im Juli lieber da: keine Sitzungen, längerer Mittagsschlaf. |
| Besuch am Krankenbett | Gespräch „Am Krankenbett“ | Xinyi und Haoran fragen Paul, wann Opa nach Hause darf. Allein mit Lena lobt Opa ihr Chinesisch und bittet sie dann, ihm ein Taxi zu rufen, weil er es mit dem Handy nicht kann. Lena erinnert ihn an Pauls Rat. Da sei ihr Chinesisch wohl nicht so gut, meint Opa, doch Lena hat alles verstanden, auch den Arzt. Opa bleibt, Xinyi soll nichts davon erfahren, und Lenas Chinesisch ist wieder wirklich gut. |
| Besuch am Krankenbett | Podcast „Viel heißes Wasser“ | Haoran hat Opa geraten, viel heißes Wasser zu trinken. Xinyi erinnert ihn an seine letzte Erkältung: zehn Gläser, trotzdem Kopfweh, am nächsten Tag im Bett. Paul habe nur „viel Wasser“ gesagt, und besser gehe es Opa wegen der Medikamente. Die hat Opa aber mit heißem Wasser genommen, und Haoran behält das letzte Wort. |
| Wieder zu Hause | Geschichte „Schneller als Haoran“ | Nach der Entlassung geht Opa jeden Morgen im Park spazieren, Xinyi geht mit, statt zu laufen. Am Samstag kommt Haoran mit, der Spazieren für leicht hält. Nach zehn Minuten muss er sich setzen, Opa und Xinyi gehen eine Stunde. Opa fragt besorgt, ob Haoran Fieber hat, und rät ihm, viel heißes Wasser zu trinken. Diesmal sagt Haoran nichts. |
| Die letzte Prüfung | Podcast „Neunundneunzig“ | Xinyi ist über 99 Punkte traurig, weil sie in der letzten Aufgabe ein Zeichen falsch geschrieben hat. Haoran erzählt, wie froh er in der Schule über 60 Punkte war, seine beste Note; seine Mutter lud ihn dafür zu Jiaozi ein. Xinyi will für 99 Punkte auch eingeladen werden. Haoran lädt sie ein, zu Baozi, weil die billiger sind. |
| Heiß! | Geschichte „Eis zum Trinken“ | An einem heißen Sonntag holt Lena zwei Eis aus dem Supermarkt. Unten vor dem Haus erzählt Frau Li ihr von ihrem Sohn, und Lena bleibt aus Höflichkeit eine halbe Stunde in der Sonne stehen. Zu Hause kann man das Eis nur noch trinken; Xinyi findet, es sei das beste Eis, das sie je getrunken hat. |
| Sommersachen | Aushang „Samstag ohne Strom“ | Im Aufzug hängt ein Zettel des Büros der Wohnanlage: An einem Samstag im Juli gibt es von 8 bis 18 Uhr keinen Strom, also weder Aufzug noch Kühlschrank noch Klimaanlage. Ältere und Kinder sollen ins Einkaufszentrum gehen; um 15 Uhr gibt es am Eingang Wassermelone für alle. |
| Auf dem Markt | Gespräch „Zwei Jin oder zwei Kilo?“ | Xinyi möchte zwei Jin Äpfel. Lena hält Jin und Kilo für dasselbe und bestellt zwei Kilo; der Preis verrät den Fehler, denn ein Kilo sind zwei Jin. Lena nimmt trotzdem alle vier Jin, die Hälfte bekommt Frau Li. Der Händler legt einen Apfel dazu, den bekommt Xinyi. |
| Wohin in den Ferien? | Podcast „Laufen im Regen“ | Haoran will in Qingdao jeden Tag bis neun schlafen und Fisch essen, Xinyi jeden Morgen laufen, denn Opa geht es wieder gut. Haoran handelt aus, dass bei Regen nicht gelaufen wird, und hofft auf Regen. Doch Xinyi hat schon zwei Regenmäntel gekauft: Bei Regen gehen sie eine Stunde spazieren. Haoran will ein Hotel weiter weg von Xinyi. |
| Mit dem Schnellzug | Gespräch „Am Bahnhof“ | Haoran ist spät dran und kauft in Ruhe ein, weil laut Internet „ihr“ Zug eine halbe Stunde Verspätung hat. Lena gibt ihm eine ihrer zwei Zahnbürsten. Verspätung hat aber der Zug um zehn, ihrer fährt um 9:50. Haoran schafft es knapp, die Instantnudeln hat er vergessen. |
| Am Meer | Geschichte „Hundert Fotos“ | Haoran hat am ersten Tag über hundert Fotos, auf jedem ist das Meer, auf keinem Xinyi, die auf dem Boot war. Lena findet sie doch, winzig auf Foto 67. Nächstes Mal soll Haoran näher herangehen. |
| Die Einladung | Gespräch „Zum dritten Mal“ | Haoran lädt Lena zur Hochzeit seiner Schwester ein; seine Mutter freut sich, Lena kennenzulernen. Am Morgen hat sie ihn wieder nach einer Freundin gefragt, und er hat zum dritten Mal „nächstes Jahr“ gesagt. Lena will zu seiner eigenen Hochzeit eingeladen werden: „Gut, nächstes Jahr.“ |
| Wer ist der Bräutigam? | Podcast „Der Maler“ | Lena hielt den Freund der Schwester auf dem Foto für einen Lehrer, er ist Maler; Xinyi dachte, Maler hätten lange Haare. Sein bestes Bild zeigt Haorans Katze, die bei seinem ersten Besuch die ganze Zeit neben ihm schlief. Das Bild hat die Schwester, und sie gibt es nicht her. |
| Die Feier | Geschichte „Kennen wir uns?“ | Auf der Hochzeit lächelt ein Mann im weißen Hemd Lena die ganze Zeit an. Er fragt, ob sie ihn noch erkennt, und erinnert sie an die Taxifahrt aus ihrem ersten Jahr: Haorans Vater. Als Haoran die beiden vorstellen will, lachen sie. |
| Neues Semester | Podcast „Ein Jahr Lena“ | Lena ist seit einem Jahr in Peking. Haoran meint, sie hätten sich zuerst im Restaurant getroffen; Xinyi weiß, dass er nach dem Unterricht vor dem Haus wartete. Haoran erinnert sich nur an das erste gemeinsame Frühstück: acht Baozi, zwei für Lena, sechs für ihn, und was Xinyi aß, weiß er nicht. Xinyi erlaubt ihm ab heute nur noch einmal die Woche Baozi; er bittet um „ab morgen“, heute hat er schon acht gegessen. |
| In der Bibliothek | Gespräch „Zu spät zurück“ | Lena bringt zwei Wörterbücher drei Monate zu spät zurück: Im Juli waren sie mit in Qingdao, im August half sie einer guten Freundin mit ihrem Auftritt. Der Bibliothekar sperrt sie einen Monat. Lena braucht die Bücher angeblich dringend, doch während des ganzen Gesprächs hat sie kein einziges Zeichen nachgeschlagen; da ist ein Monat ohne auch in Ordnung. |
| Pauls Sohn | Geschichte „Die letzte Reihe“ | Pauls Sohn macht in Mathe plötzlich viele Fehler und sagt, er sehe die Tafel nicht deutlich. Paul untersucht abends seine Augen: kein Befund. Der Mathelehrer verrät, dass er hinten neben seinem besten Freund sitzt und beide die ganze Stunde reden. Jetzt sitzt er ganz vorn, die Noten stimmen wieder, und nun sieht der Freund die Tafel nicht mehr. |
| Mondkuchen | Podcast „Süß oder salzig?“ | Xinyi isst nur süße Mondkuchen, Haoran mag sie mit Fleisch. Bei Haoran zu Hause werden geschenkte Mondkuchen nur weiterverschenkt, gegessen hat sie noch keiner. Xinyi lädt ihn zum Fest ein, bei ihr gibt es Mondkuchen zum Essen, aber nur süße. Er bringt einen von zu Hause mit. |
| Zu Gast | Gespräch „Noch einen?“ | Am Festabend legt Xinyis Vater Lena immer wieder nach. Haoran hat fünf Schalen gegessen, Lena ist nach drei satt. Ist ihre Schale leer, füllt er nach; lässt sie etwas darin, weiß er, dass sie satt ist. |
| Unter dem Mond | Geschichte „Der Hase im Mond“ | Oma erzählt vom Hasen im Mond. Der kleine Bruder legt dem Hasen einen Mondkuchen hinaus, am Morgen ist er weg. Der Vater sagt, er habe ihn gegessen, doch der Bruder glaubt ihm nicht: Papa mag nichts Süßes. |
| Anmeldung | Gespräch „Schwimmen oder Badminton?“ | Der Sportlehrer aus dem Schwimmbad will Lena fürs Schwimmen, auf der Liste stehen erst drei Leute. Lena spielt lieber Badminton, mit Haoran zweimal die Woche. Schwimmen „nächstes Jahr“: Er schreibt sie auf die Liste fürs nächste Jahr, die es bis eben nicht gab. |
| Training | Podcast „Um sechs vor der Tür“ | Xinyi läuft für die 800 Meter jeden Morgen um sechs, diesmal wartet Haoran vor ihrer Tür. Nach zehn Minuten bleibt er im Baozi-Laden und isst; Baozi nach dem Training seien Frühstück. Morgen laufen sie in der Sporthalle, und Xinyi holt ihn wieder ab. |
| Wer hat gewonnen? | Geschichte „Zehn Punkte“ | Lena verliert im Badminton 10 zu 21 gegen eine Studentin, die seit zehn Jahren spielt und im Vorjahr Erste war. Niemand sonst holt gegen sie so viele Punkte. Seitdem trainieren die beiden samstags zusammen in der Sporthalle. |
| Im Zoo | Geschichte „Die Pandas schlafen“ | Pauls Kinder warten eine Stunde vor den Pandas, die nur schlafen. Kaum sind sie weg, steht einer auf und frisst Bambus. Lena sieht es als Letzte und sagt den Kindern nichts. |
| Herbst auf dem Land | Podcast „Die beste Jahreszeit“ | Xinyi mochte bisher den Sommer am liebsten, nach dem heißen Sommer jetzt den Herbst. Haoran bleibt beim Sommer, wegen der Wassermelonen. Beim Bergsteigen brauchte er zwei Stunden, Xinyi und Lena eine: Oben verkaufte jemand Wassermelonen, und er aß eine halbe. |
| Die Stadt verändert sich | Gespräch „Im Taxi“ | Haorans Vater fährt Lena durch Peking: Früher fuhren auf der Straße nur Fahrräder, heute werden die Häuser höher, die U-Bahn wächst, der Himmel ist blauer. Am Ende fragt er, ob Haoran eine Freundin hat. Lena: „Er sagt, nächstes Jahr.“ Das sagt er jedes Jahr. |
| Wer macht mit? | Aushang „Höchstens fünf Minuten“ | Ein Zettel am Schwarzen Brett lädt zum Neujahrsabend am 31. Dezember um 19 Uhr in die Sporthalle der Uni. Mitmachen dürfen Studierende und Lehrkräfte der Uni, Programmpunkte meldet man bis zum 20. Dezember per E-Mail, jeder dauert höchstens fünf Minuten. Um Mitternacht sagen alle zusammen 新年快乐. |

Was die HSK-3-Texte über die Figuren festlegen:

- Die neue Wohnung liegt zehn Minuten zu Fuß von Xinyis Eltern. Xinyis Mutter war gegen den Auszug, ist jetzt einverstanden und bringt jeden Abend Essen vorbei, weil sie ihr Essen besser findet als Xinyis; Lena freut sich darüber.
- Das Kind von 王叔叔 und 李阿姨 ist ein Junge, vier Jahre alt. Lena ist größer als Frau Li.
- Lenas Rad ist rot, die Freunde finden es schön. Haoran hat auch ein Rad.
- Der Bankangestellte hat zwei Jahre in Hamburg studiert und findet Hamburger Brot besser als Pekinger.
- Haoran findet Norden nie und schaut auf jedem Weg auf die Karte im Handy, auch auf dem Weg zu seinen Eltern. Dass sie von ihm aus im Norden wohnen, weiß er.
- Haorans Armbanduhr geht fünfzehn Minuten vor; er hat sie so gestellt, um früher da zu sein. Weil er es weiß, rechnet er sie zurück und kommt weiter eine Viertelstunde zu spät, zur Sitzung wie zum Podcast. Der Podcast beginnt um sieben Uhr abends.
- Haoran hat im Büro erzählt, dass seine Mutter bei jedem Anruf fragt, ob er eine Freundin hat. Der Chef hält Lena seit ihrem Besuch im Büro für Haorans Freundin und verspricht, es niemandem zu sagen.
- Seit Haorans Idee tagt sein Team im Stehen; der Chef hat es im Gruppenchat angekündigt und gibt Kaffee aus, wenn die Sitzung nur eine halbe Stunde dauert.
- Der Chef macht im Juli zwei Wochen Urlaub und ist deshalb gut gelaunt. 老李 nimmt im Juli keinen Urlaub.
- Xinyis Opa lobt Lenas Chinesisch jedes Mal, wenn er sie sieht. Ein Taxi mit dem Handy rufen kann er nicht. Im Krankenhaus wollte er sich von Lena ein Taxi rufen lassen, blieb dann aber; Lena hat versprochen, Xinyi nichts davon zu sagen.
- Haoran rät Kranken zu viel heißem Wasser, obwohl es ihm bei seiner Erkältung im Winter nicht geholfen hat (am Tag danach blieb er im Bett und ging nicht zur Arbeit). Opa nimmt seine Medikamente mit heißem Wasser.
- Nach der Entlassung geht Opa jeden Morgen im Park spazieren, und zwar schnell. Xinyi geht vorerst jeden Morgen mit, statt zu laufen, und sagt ihm immer, er solle langsamer gehen. Haoran kam einmal mit und war nach zehn Minuten müde.
- In der Schule hatte Haoran meist etwas über 50 Punkte; 60 Punkte waren seine beste Note. Xinyi hatte in ihrer letzten Prüfung 99 Punkte, und Haoran hat sie dafür zu Baozi eingeladen.
- Frau Li (李阿姨) erzählt gern und lange, am liebsten von ihrem Sohn.
- Lena hielt Jin und Kilo anfangs für dasselbe und kaufte deshalb vier Jin Äpfel statt zwei; die Hälfte bekam Frau Li.
- Seit Rolle 6 läuft Xinyi wieder jeden Morgen, auch im Urlaub; bei Regen geht sie im Regenmantel spazieren. Für sich und Haoran hat sie zwei Regenmäntel gekauft. Im Urlaub schläft Haoran gern lange.
- Der Schnellzug nach Qingdao fuhr um 9:50 Uhr. Haoran ist knapp dran und vergisst gern etwas (Zahnbürste, Instantnudeln).
- Haoran fotografiert viel, doch auf seinen über hundert Fotos vom ersten Tag am Meer ist Xinyi nur einmal zu sehen, winzig auf einem Boot.
- Haorans Mutter fragt Haoran immer wieder nach einer Freundin; bis zur Hochzeit der Schwester hat er dreimal „nächstes Jahr“ gesagt. Lena kannte sie vor der Hochzeit nicht; Haorans Vater hatte sie seit der Taxifahrt in ihrem ersten Jahr nicht mehr gesehen und erkannte ihn auf der Feier erst nicht.
- Der Mann von Haorans Schwester ist Maler und so alt wie sie (dreißig). Sein bestes Bild zeigt Haorans Katze; es hängt bei der Schwester, und Haoran hätte es gern.
- Haoran hat Lena zum ersten Mal nach dem Unterricht vor dem Haus getroffen, nicht im Restaurant; vom ersten gemeinsamen Frühstück weiß er nur noch die acht Baozi. Seit Rolle 8 darf er nach Xinyis Willen nur einmal in der Woche Baozi essen.
- Lena brachte zwei Wörterbücher drei Monate zu spät in die Bibliothek zurück und durfte einen Monat lang nichts ausleihen.
- Pauls Sohn sitzt seit Rolle 8 ganz vorn, sein bester Freund weiter hinten. Paul hat als Arzt selbst die Augen seines Sohnes untersucht.
- Xinyi isst nur süße Mondkuchen, Haoran mag sie mit Fleisch. Haorans Familie verschenkt die Mondkuchen, die sie bekommt, weiter und isst keine.
- Xinyis Vater mag nichts Süßes. Als Gast isst Haoran viel (am Festabend fünf Schalen); Lena lernt, eine Schale nicht ganz leer zu essen, wenn sie satt ist.
- Lena und Haoran spielen Badminton, vor dem Sportfest zweimal die Woche. Lena schwimmt nach eigener Meinung zu langsam; der Sportlehrer der Uni hat sie für das Schwimmen im nächsten Jahr vorgemerkt.
- Beim Training für das Sportfest lief Haoran eine Woche lang mit Xinyi, aber nur zehn Minuten bis zu einem Baozi-Laden; Baozi nach dem Training zählen für ihn als Frühstück, nicht als die eine Baozi-Mahlzeit der Woche.
- Lena hat beim Sportfest im Badminton gegen die Vorjahressiegerin zehn Punkte geholt, mehr als alle anderen gegen sie; seitdem trainiert sie samstags mit ihr in der Sporthalle.
- Xinyi mochte bis zu diesem Sommer den Sommer am liebsten; seit dem heißen Sommer ist es der Herbst. Haoran mag den Sommer am liebsten, wegen der Wassermelonen; beim Bergsteigen im November aß er oben eine halbe.
- Pauls Kinder wissen nicht, dass einer der Pandas aufstand, als sie gegangen waren; Lena hat es ihnen nicht erzählt.
- Haorans Vater weiß, dass Haoran seiner Mutter jedes Jahr „nächstes Jahr“ sagt; Lena hat es ihm im Taxi bestätigt.
- Haoran sagt Kranken weiter „viel heißes Wasser“, auch sich selbst; in Rolle 12 hat Xinyi allen gesagt, dass es nicht hilft, und niemand sagt es ihm. Am Ende sagt sie es doch.
- Haoran durfte beim Neujahrsabend der Uni als Freund von Lena und Xinyi singen. Er singt schlecht und hält das Mitsingen aller für Begeisterung; nächstes Jahr singt er wieder, aber alle singen mit.

### HSK 4

Gleiche Regeln wie bei HSK 3. HSK 4 erzählt Lenas drittes Jahr in Peking, von Januar bis Dezember, in zwanzig Rollen (Plan: Lena überlegt, in Peking einen Master zu machen, fährt mit Xinyi nach Hamburg, arbeitet neben dem Studium, legt die HSK-4-Prüfung ab und beginnt im Herbst den Master).

Was die HSK-4-Lektionen über die Figuren festlegen:

- Rolle 1 (Januar): Das Semester endet mit den Prüfungen (Kultur-Karte „Das Studienjahr in China“). Lena und Xinyi haben sehr gute Noten; Herr Wang (王老师) ist streng, ruft in jeder Stunde die Namen auf, lässt jeden Tag Zeichen schreiben, lobt viel und kritisiert selten, und alle mögen seinen Unterricht. Lena kam einmal zu spät zum Namenaufrufen.
- Alle schreiben auf, was sie im neuen Jahr vorhaben. Xinyi schreibt jeden Abend Tagebuch und ihre Pläne hinein; Lena will auf Chinesisch Tagebuch schreiben, und Herr Wang lobt sie dafür. Haorans Pläne sind dieselben wie im Vorjahr, sein Traum ist ein eigener Baozi-Laden. Xinyis Traum ist ein Studium in Deutschland.
- Lena hat ihren Bachelor in Deutschland gemacht (das Fach bleibt offen) und überlegt, in Peking einen Master zu machen: einerseits für ihr Chinesisch, andererseits, um bei ihren Freunden zu bleiben. Für ein Stipendium zählen Noten und Chinesischniveau. Xinyi will auch einen Master machen. Entschieden hat sich noch keine von beiden.
- Xinyi will in den Winterferien mit Lena nach Hamburg, Hamburg ansehen und Lenas Familie kennenlernen. Für das Visum braucht sie Formular, Foto, eine Bescheinigung der Uni und der Bank; Lenas Eltern haben einen Brief geschrieben, dass Xinyi bei ihnen wohnen kann. Nach zwei Wochen ist das Visum fertig.
- Lena verlegt immer wieder ihren Studentenausweis, und Xinyi schimpft deshalb mit ihr.
- Rolle 2 (Winterferien): Xinyi packt viel zu viel ein, darunter zwei große Pakete Tee für Lenas Eltern und ein großes Paket Essen von ihrer Mutter; Lena nimmt nur einen Rucksack mit. Haoran muss arbeiten und kommt nicht mit zum Flughafen.
- Der Flug in Peking hat über eine Stunde Verspätung (Kultur-Karte „Reisen zum Frühlingsfest“). In Frankfurt bleiben zum Umsteigen nur vierzig Minuten; dreißig Sekunden vor dem Schließen der Tür sind sie am Flugzeug.
- In Hamburg warten Lenas Eltern und ihre Schwester (16) am Ausgang; Lenas Bruder ist nicht dabei. Die Schwester hält ein großes Blatt mit Xinyis Namen in Zeichen. Xinyi ist zum ersten Mal in Deutschland und spricht ein wenig Deutsch, Lenas Mutter lobt sie dafür; Lenas Eltern sprechen kein Chinesisch. Die Schwester mag Xinyi und will Chinesisch lernen.
- Vom Flughafen fahren sie gut eine Stunde mit Zug und U-Bahn, etwa fünfzehn Kilometer. Lenas Familie wohnt im dritten Stock ohne Aufzug und hat einen kleinen Hund. Xinyi trägt ihren Koffer selbst hinauf und lässt sich nicht helfen, auch nicht von Lenas Vater.
- Rolle 3 (Winterferien in Hamburg): Lenas Eltern sind beide Lehrer. Bei Lenas Familie zieht man an der Tür die Schuhe aus; Lenas Mutter hat für Xinyi ein Zimmer vorbereitet und gibt ihr ein neues Handtuch, Xinyi hat ihre Zahnpasta vergessen. Xinyi begrüßt die Eltern auf Deutsch und überreicht ihr Geschenk vor dem Essen. Am Wochenende kommen die Verwandten, und Lenas Bruder kommt nach Hause; die Verwandten stellen Xinyi alle dieselbe Frage.
- In Hamburg hat es etwa drei Grad, es regnet oft, ist windig und schneit selten; die Zimmer bei Lenas Familie sind kühl. Xinyi trägt zwei Pullover; Lenas Schwester trägt auch im Winter keine Mütze.
- Bei Lenas Familie isst man mittags warm und abends meist nur Brot; Lenas Vater öffnet zum Abendessen eine Flasche Wein. Xinyi isst nicht besonders gern Brot und findet deutschen Kuchen zu süß. Lenas Familie trinkt jeden Tag Tee, sonst kaltes Wasser, auch im Winter; jeder in der Familie hat ein Fahrrad.
- Lena zeigt Xinyi Hamburg: Hafen, Brücken, eine Fahrt mit dem Schiff (Kultur-Karte „Hamburg und Shanghai“). Xinyi ist überrascht, dass die Läden sonntags geschlossen haben. Nach zwei Wochen hat sie sich eingewöhnt, und ihr Eindruck von Deutschland wird immer besser.
- Rolle 4 (März, zurück in Peking): Lena sucht einen Nebenjob, um Geld zu verdienen und mehr Chinesisch zu sprechen; Xinyi hat früher in einem Café gejobbt. Haorans Firma stellt Fahrräder her und sucht eine Übersetzerin für Deutsch (100 Yuan pro Stunde, mindestens zwei Nachmittage pro Woche); Haoran schickt Lena die Anzeige. Ausländische Studierende fragen vorher ihre Uni (Kultur-Karte „Sich in China bewerben“), Lenas Uni stimmt zu.
- Im Vorstellungsgespräch hält der Chef Lena für Haorans Freundin; Lena sagt, sie seien nur befreundet. Lena hat noch keine Erfahrung im Übersetzen, spricht aber fließend Deutsch, Englisch und Chinesisch; ihre Stärke ist Gewissenhaftigkeit, ihre Schwäche Ungeduld. Sie arbeitet dienstags und donnerstags nachmittags in der Firma und fängt an einem Dienstag an.
- Lena übersetzt Unterlagen über Fahrräder aus dem Deutschen. Haoran und 老李 sitzen im selben Büro im 八层; 老李 kümmert sich ums Kopieren und Drucken. Lena liest alles zweimal durch und ist manchmal unachtsam.
- Nächste Woche kommen Gäste aus Deutschland; Haoran ist dafür verantwortlich, seine Abteilung bereitet die Unterlagen vor, alle machen Überstunden. Lena ist Studentin, der Chef lässt sie keine Überstunden machen; sie geht um sechs, Haoran um zehn. Wenn Haoran unter Druck steht, isst er Baozi.
- Lena findet in ihrer Übersetzung rechtzeitig einen Fehler (三千 statt 三万), Haoran klärt es mit der deutschen Seite, der Chef lobt Lena.
- Rolle 5 (März): Zwei Gäste einer deutschen Fahrradfirma kommen eigens nach Peking: eine Dame, Chefin der Firma und seit etwa zwanzig Jahren im Fahrradgeschäft, und ein Herr, der Wirtschaft studiert hat; beide haben keine Namen. Haoran hält zuerst den Herrn für den Chef. Haoran ist als Verantwortlicher für den Zeitplan zuständig, Lena übersetzt und ist die ganze Zeit bei den Gästen.
- Die Fabrik liegt am Stadtrand, vierzig Kilometer vom Büro, und hat über dreihundert Arbeiter. Die Gäste wollen etwa dreihundert Räder kaufen; am ersten Tag wird man beim Preis nicht einig, der Chef verhandelt am nächsten Tag weiter, am Nachmittag sehen sie die Große Mauer.
- Beim Abendessen (Kultur-Karte „Essen mit Gästen“) lädt der Chef ein und bietet Baijiu an. Der Herr trinkt viel und verträgt viel, Haoran ist nach zwei Gläsern fertig, Lena trinkt als Übersetzerin nur Tee.
- Am Ende ist das Geschäft gemacht. Der Chef dankt Lena, sie bekommt eine Prämie, obwohl sie nur aushilft, Haoran auch; er will davon als Erstes Baozi essen. Haoran fährt nächsten Monat auf Dienstreise nach Deutschland, der Chef will Lena beim nächsten Mal mitnehmen. Haoran ist hinterher etwas eingebildet.
- Rolle 6 (April): Lena spielt oft Badminton mit Song Xiaoyu (宋晓雨), etwa so alt wie Haoran, lebhaft, witzig und gutmütig; sie spielt seit zehn Jahren Badminton und kann auch schwimmen. Als Lena sie mitbringt, wird Haoran still und schüchtern; Xiaoyu findet ihn nett.
- Haoran traut sich lange nicht, Xiaoyu einzuladen. Beim ersten Date (Samstag, sechs Uhr, Restaurant) kommt er fünfzehn Minuten zu spät und sagt beim Essen, sie könne ganz schön viel essen; gemeint war, dass er Frauen mag, die gern essen. Xiaoyu geht früher und nimmt einen Tag lang seine Anrufe nicht an.
- Haoran entschuldigt sich mit Blumen, Xinyi rät ihm zu gutem Essen. Xiaoyu verzeiht ihm, aber nur, wenn er nie wieder zu spät kommt; sie findet ihn den schüchternsten Mann, den sie kennt (Kultur-Karte „Kennenlernen in China“).
- Als seine Mutter wieder nach einer Freundin fragt, sagt Haoran zum ersten Mal: noch dieses Jahr bringt er sie mit nach Hause. Einer seiner Vorsätze ist damit erfüllt, sagt Xinyi.
- Rolle 7 (April): Lena und Xinyi wohnen seit Mai letzten Jahres zur Miete (Haus 3, 五层). Der Vermieter (房东) ist ein Mann ohne Namen und wohnt nicht selbst dort. Der Vertrag läuft im Mai aus; ab Juni will er 500 Yuan mehr, 6500 statt 6000 Yuan im Monat, für jede 250 mehr. Sie zahlen die Miete pünktlich alle drei Monate (Kultur-Karte „Wohnung mieten in Peking“).
- Lena und Xinyi rechnen nach und sehen sich Wohnungen im Netz an; die billigen sind zu weit weg, die nahen doppelt so teuer. Pauls Freund ist Anwalt und sagt, nach Ablauf des Vertrags darf der Vermieter mehr verlangen. Sie bleiben: nah an der Uni und an Xinyis Eltern, zu Fuß zehn Minuten. Xinyis Mutter bringt jeden Abend Essen vorbei.
- Der Kühlschrank geht kaputt; ein Handwerker (师傅) kommt am nächsten Vormittag und repariert ihn, der Vermieter zahlt. Dann läuft in der Küche Wasser unter dem Spülbecken heraus; Haoran will helfen, Xinyi lässt ihn nicht.
- Lena kommt nachts um eins nach Hause und hat ihren Schlüssel vergessen. Xinyi geht jeden Abend um zehn schlafen und ist kaum wach zu bekommen. Lenas Rufen im Hof weckt Frau Li (李阿姨, 六层), die herunterkommt und an die Tür klopft.
- Vor dem Besuch des Vermieters putzen Lena und Xinyi die ganze Wohnung einen Tag lang; Haoran ist faul, wischt nur kurz über den Spiegel und schläft den Nachmittag auf dem Sofa, das er für das Wohnzimmer gekauft hat. Die meisten Möbel gehören dem Vermieter. Sie mieten noch ein Jahr.
- Rolle 8 (Mai): Lenas und Xinyis Wohnanlage macht neue Regeln für den Müll: vier Sorten, Tonnen nur noch am Haupttor und hinter Haus 3, Müll abends zwischen sieben und neun (Kultur-Karte „Müll trennen in China“). Zuständig ist eine strenge ältere Nachbarin direkt unter Lena und Xinyi (楼下的阿姨, ohne Namen, Haus 3, 四层); sie schaut in jede Tüte, sortiert falsch Getrenntes nach und lobt Lena, weil sie richtig trennt. Xinyi stellt in der Küche zwei Eimer auf. In Haorans Wohnanlage gibt es die Regel noch nicht.
- Xinyi kauft nur noch mit eigener Tasche ein. Haoran nimmt für alles eine Plastiktüte, sogar für eine Flasche Wasser, und hat über hundert zu Hause. Xinyi hat es ihm oft gesagt; Xiaoyu schenkt ihm eine große Einkaufstasche, und er hört sofort auf sie. Das ärgert Xinyi ein bisschen.
- Am Wochenende pflanzen alle vier bei einer Aktion der Uni Bäume am Stadtrand, dreißig Kilometer von der Uni. Xiaoyu kennt viele Pflanzen; Haoran trägt allein zwei Säcke Erde und setzt seinen Baum neben Xiaoyus. Lenas Mutter hat zu Hause viele Blumen.
- An einem Tag mit sehr schlechter Luft will Haoran trotzdem draußen laufen, sein Vorsatz für dieses Jahr; Xiaoyu lässt ihn nicht, er sieht den ganzen Tag fern. Haorans Chef hat früher geraucht.
- In der Umweltwoche der Uni ist Xinyi verantwortlich; beim Abend zum Umweltschutz erklärt sie, was an Plastik schlecht ist, Haoran kommt mit Xiaoyus Tasche, und am Ende bekommt Xinyi einen Preis der Uni.
- Rolle 9 (Mai): Ein Hörer macht aus einer Minute der April-Sendung, in der Haoran „für einen Freund“ fragt, wie man sich entschuldigt, ein Video. Es wird oft geteilt und über eine Million Mal abgespielt; danach hat der Podcast über zehntausend Hörer, ein Drittel aus dem Ausland, viele lernen Chinesisch. Auch Haorans Mutter sieht das Video (Kultur-Karte „Podcasts und Videos in China“).
- Jeden Tag schreiben viele Hörer, auch aus Deutschland. Xinyi liest jeden Abend die Nachrichten, Haoran verspricht, allen zu antworten. Nach dem Freund gefragt, lacht Haoran verlegen, und Xinyi antwortet für ihn: Er sei jetzt sehr glücklich.
- Eine Baozi-Firma will im Podcast werben; Xinyi ist dagegen, Haoran dafür. Sie nehmen nur eine Werbung ganz am Ende an, der Podcast bleibt kostenlos, und die Firma stellt Baozi für die Hörer.
- Eine Journalistin (ohne Namen) schreibt einen Artikel über den Podcast und fragt auch Lena. Haoran wollte früher selbst Journalist werden.
- Am Samstag treffen sich die Hörer in einem Café neben der Uni, wer nicht kommen kann, ist online dabei. Xiaoyu kommt auch und sagt, der „Freund“ sei heute pünktlich gewesen.
- Rolle 10 (Mai): Lena meldet sich im Netz für die HSK-4-Prüfung im Juni an (schriftlich, 80 Minuten; die mündliche Prüfung hat eine eigene Anmeldung). Xinyi schickt ihr die Adresse und sucht alte Prüfungsaufgaben heraus.
- Lena lernt jeden Tag im Lesesaal der Uni-Bibliothek, die um sieben öffnet. Haoran kommt ab und zu mit und schläft dort ein. Beim Üben mit alten Prüfungen wird ihr Hören besser, das Lesen bleibt zu langsam.
- Nach einem schlechten Übungsergebnis zweifelt Lena und will aufgeben; Xinyi und Haoran machen ihr Mut, Xinyi zeigt ihr die Aufgaben vom Januar. Am Abend liest Lena in ihrem chinesischen Tagebuch nach, was seit Januar passiert ist (Kultur-Karte „Lernen im Lesesaal“).
- Rolle 11 (Juni): Die Prüfung ist am Samstag, dem 6. Juni, an einer anderen Uni (Xueyuan-Straße 15, Gebäude 3): schriftlich ab neun, Einlass ab halb neun, nachmittags um zwei die mündliche Prüfung. Am Abend vorher sieht Lena Adresse und Weg nach (mit der U-Bahn etwa vierzig Minuten), Xinyi leiht ihr ihre Armbanduhr, Lena schläft vor Aufregung erst um zwölf. Haoran bringt sie am Morgen hin.
- Am Prüfungstag bringt Haoran ihr eine Youtiao und zwei Eier zum Frühstück. Die U-Bahn steht unterwegs fünf Minuten still; das Hören ist besonders schwer, beim Aufsatz wird Lena ruhiger. Haoran wartet den ganzen Vormittag am Eingang unter einem Baum, danach essen die beiden Baozi.
- Die Ergebnisse stehen nach drei Wochen im Netz, am Samstag, dem 27. Juni. Lena hat bestanden, im Hören mit weniger Punkten als im Lesen, und bekommt das Stipendium für den Master, der im September beginnt; das Fach ist noch offen und muss bis Freitag nächster Woche feststehen. Herr Wang, Lenas Mutter und Xinyis Mutter gratulieren, abends feiern alle bei Haoran (Kultur-Karte „Die HSK-Prüfung“). Haoran hat im Jahr seiner Hochschulaufnahmeprüfung jeden Tag nur fünf Stunden geschlafen.
- Rolle 12 (Juni): Xinyi hat ihren Bachelor geschafft. Die Fakultät hält die Abschlussfeier in der Sporthalle ab; Xinyis Eltern, Opa, Oma und ihr kleiner Bruder kommen, Lena und Haoran auch. Der Dekan (院长) begrüßt alle, Xinyis Professorin kommt, danach Fotos von Lehrenden und Studierenden. Haoran war am Tag davor beim Friseur und trägt neue Lederschuhe, die etwas zu klein sind. Opa meint, mit dem Abschluss seien die Prüfungen vorbei; Xinyi macht aber an ihrer Uni den Master.
- Beim Essen nach der Feier fragen alle nach ihren Plänen: Das Semester beginnt im September; von September bis Januar studiert sie ein Semester (fünf Monate) in Hamburg und wohnt bei Lenas Familie, den Podcast machen sie solange online. Lena bleibt für ihren Master in Peking, Haoran auch. Xinyis Mutter sorgt sich um Kälte und Essen in Hamburg.
- Zur Feier lädt Opa alle in die Peking-Oper ein (Kultur-Karte „Die Peking-Oper“); er mag sie seit seiner Jugend und geht jeden Monat einmal ins Theater. Lena versteht fast keinen Satz und achtet auf die Bewegungen, Xinyi versteht die Hälfte, Haoran sieht lieber Sprechtheater.
- Beim Abschlussabend der Fakultät singt Xinyi zwei Lieder, ein chinesisches und ein deutsches; Paul begleitet sie am Klavier. Er spielt seit seiner Kindheit, hat einen Monat lang jeden Abend geübt, und seine Kinder haben zugehört. Xinyis Mutter weint. Lena schenkt Xinyi ein Bild von Hamburg, Haoran eine Tüte Baozi. Haoran will nächstes Jahr Klavier lernen.
- Rolle 13 (Juli): In den Sommerferien fahren Lena, Xinyi und Haoran zwei Wochen nach Yunnan; Haoran nimmt zehn Tage Urlaub. Xiaoyu muss arbeiten und war letztes Jahr schon dort; Haoran soll ihr viele Fotos mitbringen. Sie fliegen von Peking nach Yunnan. Haoran bucht im Netz ein einfaches Hotel (achtzig Yuan das Zimmer, Einchecken erst ab zwei Uhr).
- Mit einem Reisebus (vierzig Leute, eine Reiseführerin ohne Namen aus Yunnan) fahren sie über Autobahn und Bergstraßen in ein Ausflugsgebiet im Westen, über fünf Stunden. Im Bus singen die Reiseführerin und Xinyi; alle finden, Xinyi singt besser. An der Raststätte kauft Haoran Mantou und Knabberzeug und kommt fast zu spät zurück.
- Am großen Fluss hat es fünfunddreißig Grad. Sie fahren Boot, Haoran fotografiert im Stehen und fällt fast ins Wasser; Xinyi fotografiert ihn, auf den Fotos ist er winzig.
- Rolle 14 (Anfang August): Die Reiseführerin aus Rolle 13 ist eine Yi (彝族) und lädt Lena, Xinyi und Haoran für ein paar Tage zu ihrer Familie in ein kleines Dorf in den Bergen ein. Sie arbeitet in der Stadt und spricht seit ihrer Kindheit Hochchinesisch und die Sprache der Yi. Ihre Mutter (阿姨) kocht, ihr Vater (叔叔) baut Tee an und verkauft ihn am Monatsende an Teeläden in der Stadt, die Großmutter (奶奶) pflückt seit sechzig Jahren Tee und spricht kein Hochchinesisch. Die meisten jungen Leute des Dorfs arbeiten in der Stadt und kommen zum Fackelfest (火把节) nach Hause (Kultur-Karte „Völker in China“).
- Im Dorf gibt es keine Bank, manche Läden nehmen nur Bargeld. Eines Abends laden die drei die Familie ins Restaurant ein (Grillfisch, sehr scharf); alle drei wollen bezahlen, doch die Mutter hat heimlich schon bezahlt. Haoran notiert die Reisekosten, die die drei teilen.
- Am Fackelfest tanzt das ganze Dorf bis Mitternacht, auch Haoran, der nicht gern tanzt, und er dreht sich nach rechts statt nach links. Er leitet Xiaoyu die Fotos weiter; die Großmutter sagt, er soll nächstes Jahr seine Freundin mitbringen. Mit Hin- und Rückreise dauert die Reise zwei Wochen.
- Rolle 15 (Ende August, September): Xinyi packt für ihr Semester in Hamburg, Lena erinnert sie an alles (Pass, Visum, Schirm, Bargeld, Studentenausweis). Ein Koffer darf höchstens dreiundzwanzig Kilo wiegen; allein die Bücher wiegen zehn Kilo, das Essen ihrer Mutter fünf, also nimmt sie zwei Koffer. Am Freitagabend vor dem Flug essen alle im Restaurant neben der Uni Jiaozi, auch Paul und Xiaoyu (Kultur-Karte „Abschied nehmen“). Paul, der nie zu spät kommt, kommt spät, weil er Xinyi noch einen Stadtplan von Hamburg gekauft hat, und bezahlt das Essen. Haoran erzählt einen Witz, über den nur Xiaoyu lacht.
- Am Samstag bringen alle Xinyi zum Flughafen, ihre Mutter weint, Haoran gibt ihr eine Tüte Baozi mit. Sie steigt in Frankfurt um und schreibt Lena um elf Uhr abends (Pekinger Zeit) „晚安“. In Hamburg wohnt sie bei Lenas Familie; Lenas Schwester zeigt ihr die Stadt und spricht jeden Tag Chinesisch mit ihr. Hamburg liegt im Sommer sechs Stunden hinter Peking; Lena und Xinyi telefonieren fast jeden Tag per Video. Im Januar kommt Xinyi zurück.
- Rolle 16 (September): Xinyi ist bis Januar in Hamburg, Lena wohnt allein in der Wohnung; Xinyis Mutter bringt ihr weiter abends Essen. Lena räumt Xinyis leeres Zimmer um und macht es zum Lernzimmer: Haoran holt unten den Schreibtisch ab, sie stellen ihn ans Fenster. Im Zimmer fehlt eine Klimaanlage, nur das Wohnzimmer hat eine. Wenn Xinyi zurückkommt, gehört das Zimmer wieder ihr.
- Lena kauft ein E-Bike (Xiaoyu begleitet sie in den Laden), um schneller zur Firma und in die Stadt zu kommen; ihr altes Fahrrad schenkt sie der Nachbarin von gegenüber. In Peking braucht ein E-Bike seit Mai 2026 ein Nummernschild, es fährt höchstens 25 km/h, fahren darf man ab 16 (Kultur-Karte „E-Bikes in China“).
- In ihrer ersten E-Bike-Woche fährt Lena an einer Kreuzung bei Rot, weil sie Angst hat, zu spät in die Firma zu kommen. Ein Verkehrspolizist hält sie an, sieht sich das Kennzeichen an und belässt es bei einer Ermahnung („法就是法，外国人也一样“). Seitdem hält sie an jeder Kreuzung zuerst an.
- Lena beginnt ihren Master und arbeitet weiter in Haorans Firma. Von dreißig neuen Masterstudierenden sind drei Ausländer; in ihrer Gruppe von sechs (zwei Männer) ist Lena die einzige Ausländerin. In der Mensa isst sie am liebsten Baozi. Abends telefoniert sie lange mit Xinyi.
- Rolle 17 (September): Lenas Masterfach ist Sprachdidaktik (语言教学), wie man Sprachen unterrichtet. Ihre Professorin Gao (高老师) forscht seit zwanzig Jahren dazu, ist streng, ruft die Namen auf, korrigiert sorgfältig, gibt immer zuerst Beispiele und hat viel Verständnis für ausländische Studierende. Lena sagt in der ersten Stunde 高教授, Frau Gao lacht: 高老师 genügt (Kultur-Karte „Lehrer und Professoren anreden“). Am 10. September (教师节) schenken Lena und ihre Kommilitonen ihr Blumen.
- Lenas Gruppe (vier Studentinnen, zwei Studenten) befragt 200 Studierende der Uni, wie sie Fremdsprachen lernen: 120 Frauen, 80 Männer; ein Drittel lernt jeden Tag mit dem Handy, 20 Prozent hören fremdsprachige Podcasts (doppelt so viele wie in Frau Gaos Umfrage vom Vorjahr), wer mit Freunden lernt, spricht doppelt so lange in der Fremdsprache; alle sagen „eine Stunde am Tag“, viele lernen nur zwanzig Minuten; nur fünf lernen Deutsch. Lena stellt die Ergebnisse an einem Montag im Seminar vor (Tabelle, drei Grafiken, fünfmal geändert): fünfzehn Minuten geplant, zehn gehalten; Frau Gao: sehr gut, nur etwas schnell.
- Frau Gao vermittelt Lena an eine ganz normale Mittelschule: Jeden Mittwochnachmittag nach Schulschluss unterrichtet sie eine freiwillige Deutschgruppe (fünfzehn Kinder von zwölf, dreizehn Jahren). Lenas Eltern sind beide Lehrer; Lena hatte nie daran gedacht, Lehrerin zu werden.
- Rolle 18 (Oktober): Xiaoyu war im Studium in der Badmintonmannschaft der Uni und deren Kapitänin; sie stellt Lena dem Trainer vor (früher Profi, streng, ohne Namen), der sie aufnimmt. Die Mannschaft hat zehn Leute, fünf Männer und fünf Frauen, alle jünger als Lena; sie wählen Lena zur Kapitänin. Haoran will auch mitspielen, aber die Mannschaft nimmt nur Studierende. Ende Oktober spielen an einem Samstag acht Pekinger Unis in der Sporthalle von Lenas Uni (Kultur-Karte „Tischtennis in China“).
- Lena trainiert jeden Morgen um halb sieben: drei Kilometer laufen, danach in den Fitnessraum. Haoran trainiert einmal mit und kann sich am nächsten Tag kaum bewegen.
- Am Freitagabend eine Woche vor dem Turnier springt Lena beim Training und verletzt sich den rechten Arm (die Haut aufgeschürft, etwas Blut). Der Arzt im Krankenhaus findet nichts Ernstes, aber zwei Wochen kein Badminton. Haoran gießt ihr Wasser ein, Xinyi ruft per Video an, Lena isst mit der linken Hand. Zum Turnier geht sie trotzdem, als Kapitänin am Rand.
- Im Turnier gewinnt die Mannschaft zwei Spiele und verliert das letzte zwei zu drei: zweiter Platz, der erste Preis seit fünf Jahren. Haoran bringt Kekse mit und isst sie vor Aufregung selbst, Xiaoyu kauft jedem in der Mannschaft einen Joghurt; die Fans halten Schilder mit „加油“ hoch. Die Mannschaft wählt Xiaoyu zum besten Fan, der Trainer lacht zum ersten Mal.

| Nach | Text | Worum es geht |
| --- | --- | --- |
| Gute Vorsätze | Podcast „Nur ein Zeichen“ | Haoran liest im Podcast seine drei Vorsätze vor: jeden Tag laufen, nur einmal in der Woche Baozi, eine Freundin finden. Es sind dieselben wie letztes Jahr, nur steht statt 明年 jetzt 今年 da. An Neujahr sagte seine Mutter: „现在是明年了。“ Sein Traum ist ein Baozi-Laden, auch wenn er dann selbst keine isst. Xinyi wettet, dass er nächstes Jahr wieder ein Zeichen ändert. |
| Weiterstudieren? | Gespräch „Alles interessant“ | Lena fragt im Büro der Fakultät, was man für einen Master braucht: Bachelor, eine gute HSK-Prüfung (sie macht sie im Juni). Welches Fach? Sie findet alles interessant, aber drei Master dauerten sechs bis neun Jahre. Sie will es sich überlegen und morgen wiederkommen, doch morgen ist Samstag; also heute Nachmittag. |
| Ein Visum für Xinyi | Geschichte „Achtzig Fotos“ | Für Xinyis Visum fehlt nur ein Foto. Haoran macht im Park über achtzig Fotos, auf allen ist ein großer Baum zu sehen und Xinyi winzig klein. Im Fotoladen dauert es fünf Minuten, das Visum kommt nach zwei Wochen. Lena schickt ihrer Mutter eins von Haorans Fotos, und die fragt, welche davon Xinyi ist. Haoran erfährt davon nichts. |
| Koffer packen | Podcast „Nur kleine Sachen“ | Am Abend vor dem Flug wiegt Xinyis Koffer achtundzwanzig Kilo, obwohl nur „kleine Sachen“ drin sind: Pullover, zehn Paar Socken, zwei große Pakete Tee. Am schwersten ist das Essen, das ihre Mutter eingepackt hat, weil sie das Essen in Deutschland nicht mag, ohne je dort gewesen zu sein. Haoran will helfen, es aufzuessen, und hat selbst noch ein Päckchen Baozi mitgebracht. |
| Umsteigen in Frankfurt | Gespräch „Jedes Jahr knapp“ | Ein älterer Herr aus Peking fragt Lena nach dem Flug nach Hamburg. Er besucht dort jedes Jahr zum Frühlingsfest seinen Sohn, kennt den Weg und bleibt ruhig, obwohl er langsam geht. Sie kommen dreißig Sekunden vor dem Schließen an; er steigt jedes Jahr als Letzter ein. |
| Angekommen | Geschichte „Ein halbes Zeichen“ | Lenas Schwester hat Xinyis Namen einen Abend lang geübt und auf ein großes Blatt geschrieben, daneben eine Katze. Beim zweiten Zeichen fehlt die linke Seite, weil sie sie für ein eigenes Zeichen hielt. Xinyi sagt nichts, lobt die Schrift, umarmt sie und nimmt das Blatt mit nach Peking. |
| Winter in Hamburg | Podcast „Achtzehn Grad“ | Xinyi ist seit fünf Tagen in Hamburg und macht den Podcast übers Internet mit Haoran in Peking. In Peking sind es minus acht Grad, in Hamburg drei, aber mit Regen und Wind; die Zimmer bei Lenas Familie haben nur achtzehn Grad, und Xinyi schläft mit Mütze und Pullover. Lena findet achtzehn Grad am angenehmsten. Haoran rät zu viel heißem Wasser, Lenas Mutter zu heißem Tee; für Haoran ist das dasselbe. |
| Abends nur Brot | Geschichte „Abendbrot“ | Abends gibt es bei Lenas Familie nur Brot, und Xinyi wartet vergeblich auf ein warmes Gericht. Um Mitternacht holt sie sich Instantnudeln aus dem Essenspaket ihrer Mutter; Lena sitzt schon am Tisch und isst auch welche. Am Morgen fragt Lenas Mutter nach dem Geruch, am Abend steht eine große Schüssel heiße Suppe neben dem Brot. Sie ist etwas salzig, Xinyi isst zwei Schalen. |
| Am Hafen | Gespräch „Nächstes Jahr bestimmt“ | Ein Herr aus Shanghai fragt Lena nach dem chinesischen Garten. Lena erklärt den Weg (U-Bahn, etwa zwanzig Minuten) und fotografiert ihn auf einer Brücke für seine Frau. Den berühmten Garten in Shanghai hat er in fünfzig Jahren nie besucht, dort seien zu viele Leute. „Nächstes Jahr bestimmt“, sagt er, und Lena kennt jemanden, der das auch immer sagt. |
| Ein Nebenjob | Aushang „Deutsch gesucht“ | Haoran schickt Lena die Stellenanzeige seiner Fahrradfirma: Übersetzer/in für Deutsch, mindestens zwei Nachmittage pro Woche, hundert Yuan pro Stunde, Bewerbung per E-Mail bis zum 10. März. Auslandsstudierende fragen zuerst ihre Uni. Ansprechpartner ist Herr Liu. |
| Vorstellungsgespräch | Gespräch „Nur Freunde“ | Der Chef erkennt Lena als „Xiao Lius Freundin“ wieder; Lena sagt, sie seien nur befreundet. Ihre Schwäche: Sie sei zu ehrlich, im Sitzungsraum gebe es keine Stühle. Das Tagen im Stehen war Haorans Idee. Lena bekommt die Stelle; dass Haoran ihr die Anzeige geschickt hat, will der Chef niemandem verraten. |
| Erster Arbeitstag | Geschichte „Fünfzig Seiten“ | Der Drucker im siebten Stock rührt sich nicht, Lena druckt zehnmal. 老李 merkt, dass ihr Computer im Sitzungsraum im zweiten Stock druckt. Dort liegen fünfzig Seiten, der Chef liest mitten in einer Sitzung ihre Übersetzung, lobt sie und verteilt die Blätter an alle. |
| Viel zu tun | Podcast „Strenger als der Chef“ | Haoran macht vor dem Besuch aus Deutschland jeden Tag Überstunden. In der Firma ist Lena strenger als der Chef: Unterlagen pünktlich, sie nennt ihn „刘先生“, Arbeit ist Arbeit. Abends kauft sie ihm Baozi und 老李 Kaffee. Der Chef hält sie weiter für Haorans Freundin und sagt, er solle sie keine Überstunden machen lassen; darum geht Lena um sechs und Haoran um zehn. |
| In der Fabrik | Geschichte „Nicht zu verkaufen“ | Vor der Fabrik steht ihr erstes Fahrrad. Ein alter Arbeiter, seit dreißig Jahren im Werk, fährt jeden Tag damit zur Arbeit. Die Dame fährt Probe und will es zu jedem Preis kaufen, um in Deutschland die Qualität zu zeigen. Der Arbeiter lacht: nicht zu verkaufen, die neuen Räder seien noch besser. Dann kauft sie eben neue. Haoran meint, der beste Verkäufer der Firma sei der alte Arbeiter. |
| Über den Preis reden | Gespräch „Heute bin ich die Kundin“ | Am Abend üben Lena und Haoran für die Verhandlung am nächsten Tag; Lena spielt die Dame. Haoran geht sofort fünfzig, dann hundert Yuan mit dem Preis herunter, „weil du es bist“. Lena kann als Übersetzerin nicht für ihn verhandeln, nur seine Worte schön klingen lassen. Beim zweiten Versuch bietet er gleich hundert Yuan Nachlass an. |
| Abendessen mit Baijiu | Podcast „Noch zwei Portionen“ | Haoran erzählt Xinyi vom Abendessen: zwei Gläser Baijiu, Lena nur Tee, ein Fisch, den der Koch extra gemacht hat. Haoran bestellt eine Portion Baozi, alle lachen; dann probiert die Dame, findet sie das beste chinesische Essen und bestellt zwei Portionen nach. Der Fisch bleibt halb liegen. Das nächste Firmenessen soll Haoran planen; Xinyi fürchtet, dann gibt es nur Baozi. |
| Die erste Verabredung | Gespräch „Einfach anrufen“ | In einer Kaffeepause in der Firma fragt Haoran Lena, ob Xiaoyu am Samstag Zeit hat. Er traut sich nicht, Lena rät zum Essen statt Blumen und dazu, nicht zu spät zu kommen. Seine Uhr geht fünfzehn Minuten vor, aber weil er das weiß, kommt er trotzdem zu spät. Zum Schluss verrät Lena: Xiaoyu hat sie gestern gefragt, ob Haoran eine Freundin hat. |
| Ein Missverständnis | Geschichte „Die richtige Zeit“ | Am Abend vor dem ersten Date stellt Xinyi Haorans Uhr heimlich richtig und vergisst, es ihm zu sagen. Haoran rechnet wie immer fünfzehn Minuten zurück und kommt genau fünfzehn Minuten zu spät; Xiaoyu glaubt, er habe es mit Absicht getan. Am Ende gesteht Xinyi; Haoran schaut seitdem nur noch aufs Handy. |
| Sich entschuldigen | Podcast „Ein Freund von mir“ | Haoran ist zum ersten Mal pünktlich im Podcast und fragt die Hörer, wie man sich entschuldigt, angeblich für einen Freund. Xinyi durchschaut ihn: erst entschuldigen, sagen, was falsch war, zu gutem Essen einladen und die Geschichte mit der Uhr weglassen, weil sie keiner glaubt. |
| Die Miete steigt | Podcast „Hundert Baozi“ | Xinyi erzählt im Podcast, dass die Miete um fünfhundert Yuan steigt. Haoran rechnet in Baozi: zweihundertfünfzig Yuan sind hundert Baozi. Umziehen lohnt sich nicht, denn auswärts essen kostet mindestens fünfzehnhundert im Monat, und Xinyis Mutter bringt jeden Abend Essen. Haoran will für zweihundertfünfzig im Monat mitessen; Xinyi: Das Essen ihrer Mutter wird nicht vermietet. |
| Ausgesperrt | Geschichte „Licht im fünften Stock“ | Lena kommt nachts um eins ohne Schlüssel nach Hause. Xinyi schläft und hört weder Klopfen noch Handy. Lena ruft im Hof dreimal nach ihr; ihr Fenster bleibt dunkel, dafür geht im fünften Stock Licht an, dann im sechsten, dritten und zweiten. Frau Li klopft, Xinyi wacht auf und bittet Lena, leiser zu sein. Am Morgen liegt der Schlüssel auf dem Kühlschrank. |
| Der Vermieter kommt | Gespräch „Fenster putzen“ | Der Vermieter sieht die Wohnung an und lobt, wie sauber sie ist; die Mieter davor waren faul. Weil alles so sauber ist, will er nur dreihundert Yuan mehr. Dafür sollen Lena und Xinyi bei ihm die Fenster putzen; Lena handelt noch einmal hundert Yuan herunter, „两百就两百吧“. |
| Neue Regeln | Aushang „Neue Regeln für den Müll“ | Im Aufzug hängt ein Zettel des Büros der Wohnanlage: Ab dem 1. Juni stehen die Tonnen nur noch am Haupttor und hinter Haus 3, Müll jeden Abend von sieben bis neun, in vier Sorten getrennt, nichts vor die Tür und nichts aus dem Fenster. Jeden Abend hilft eine Nachbarin aus Haus 3, dritter Stock, beim Trennen. |
| Plastiktüten | Podcast „Hundertdreißig Tüten“ | Haoran hat zu Hause hundertdreißig Plastiktüten gezählt und will sie alle für den Müll wiederverwenden. Xinyi hat ihm in drei Jahren drei Taschen geschenkt, ohne Erfolg; seit Xiaoyu ihm eine geschenkt hat, hat er sie immer dabei. Um die Tüten schneller aufzubrauchen, will er mehr Baozi essen, aber dafür braucht er wieder eine Tüte: hunderteinunddreißig. |
| Bäume pflanzen | Geschichte „Nächstes Jahr“ | Haoran trägt viel Erde, um Xiaoyu zu beeindrucken, und ist oben zu müde zum Reden; er pflanzt zwei Bäume, Xiaoyu fünf und seinen dritten. An seinen Baum schreibt er, dass er ihn nächstes Jahr besucht, und Lena und Xinyi lachen. Xiaoyu schreibt darunter: Sie kommt mit. Diesmal glaubt Lena an Haorans „nächstes Jahr“. |
| Schlechte Luft | Gespräch „Zwanzig Stockwerke“ | Haoran war wegen der Luft drei Tage nicht laufen. Lena schlägt das Treppenhaus vor, sein Haus hat zwanzig Stockwerke. Er will gleich alle zwanzig laufen, sie rät zu fünf. Dann fragt er, ob er hinauf den Aufzug nehmen und nur hinunterlaufen darf. |
| Ein Video geht herum | Geschichte „Die neue Hörerin“ | Eine alte Kollegin leitet Haorans Mutter das Video weiter. Sie weiß nicht, was ein Podcast ist, erkennt aber ihren Sohn, schickt es allen Verwandten und fragt abends, ob der Freund er selbst ist. Sie freut sich über Xiaoyu, ist aber traurig, dass so viele Leute es vor ihr wussten. Seitdem hört sie jede Woche zu, und Haoran will in der Sendung vorsichtiger reden. |
| Post von den Hörern | Podcast „Zu schnell“ | Die erste SMS kommt von Lenas Schwester aus Hamburg: Sie lernt Chinesisch, hört jede Woche zu und findet, Haoran spricht zu schnell. Hörer fragen nach dem Freund („sehr glücklich“) und nach seiner Uhr (keine Antwort); einer meint, der Freund sei Haoran selbst. Haorans Mutter schreibt, er solle weniger Baozi essen und früh schlafen, und nach der Sendung noch einmal: Er spreche zu schnell. |
| Eine Reporterin kommt | Gespräch „Kein Wort“ | Die Journalistin fragt Lena aus: Am meisten reizen sie Xinyis Fragen, Xinyi spricht langsam, Haoran schnell. Wer der Freund ist, verrät Lena nicht; Haoran sagt, er sei es nicht, also glaubt sie ihm. Den Artikel will sie ihrer Schwester übersetzen, nur die Stelle über den Freund nicht. |
| Eine Reporterin kommt | Zeitungsartikel „Zwei junge Leute und ein Podcast“ | Der Artikel vom 20. Mai: kostenloser Podcast über den Alltag, über zwanzigtausend Hörer, ein Drittel aus dem Ausland, Xinyis Fragen und Haorans Humor, das Video aus dem April. Die beiden wollen kein Geld, lesen jeden Tag die Nachrichten der Hörer, und zum Freund sagt Haoran bis heute nichts. |
| Anmeldung zur Prüfung | Gespräch „Erst das Jahr“ | Lena meldet sich am Computer an, Xinyi sitzt daneben. Die Seite meldet einen Fehler, weil Lena das Datum deutsch geschrieben hat, Tag vor Monat und Jahr; jetzt liegt ihr Geburtstag „im dreiundzwanzigsten Monat“. Fürs Foto soll sie keins von Haoran nehmen: Auf seinen achtzig Fotos von Xinyi ist sie überall winzig. |
| In der Bibliothek | Podcast „Ein Platz mit Baozi“ | Haoran ist um halb sieben an der Bibliothek, um Lena einen Fensterplatz freizuhalten, legt eine Tüte Baozi darauf und holt Kaffee. Nach über einer Stunde ist der Platz nach der Regel der Bibliothek weg und die Baozi am Eingang. Die beiden warten eine halbe Stunde draußen, Lena bekommt das letzte Baozi, das teuerste ihres Lebens. |
| Mut machen | Geschichte „Drei Zeichen“ | Lena zweifelt nach einem schlechten Übungstest. Haoran will zeigen, wie leicht die Prüfung ist, und macht sie selbst: Hören und Lesen schnell, aber beim Schreiben mit dem Stift hat er drei Zeichen vergessen, die Lena gerade geübt hat. „Willst du jetzt etwa auch aufgeben?“ Seitdem üben beide abends zehn Zeichen. |
| Prüflingshinweise | Aushang „Bitte beachten“ | Die Hinweise des Prüfungsbüros vom 28. Mai, die Lena am Abend vorher liest: Prüfung am Samstag, dem 6. Juni, Xueyuan-Straße 15, Gebäude 3; schriftlich ab neun, da sein vor acht, Einlass ab halb neun; Pass oder Ausweis und Bleistifte; kein Handy; wer zu spät kommt, darf nicht mehr hinein; mündlich um zwei; das Ergebnis nach drei Wochen im Netz; am Abend vorher früh schlafen. |
| Der Prüfungstag | Podcast „Hundert Punkte“ | Haoran war um sieben da und hat Youtiao und zwei Eier mitgebracht, weil das wie „100“ aussieht. Lena hat ein Ei dem nervösen jungen Mann vor ihr in der Reihe geschenkt; eine Youtiao und eine Null sind für Haoran nur „十分“. Am Eingang suchte sie minutenlang ihren Pass, den sie in der Hand hielt. Nächstes Mal bringt Haoran drei Eier mit. |
| Warten aufs Ergebnis | Geschichte „Das Passwort“ | Lena schaut in drei Wochen über sechzigmal nach. Am Tag der Ergebnisse hat sie ihr Passwort vergessen; der Zettel damit steckte im Studentenausweis, und der liegt in der Waschmaschine. Lesbar sind nur noch drei Zeichen: Xinyis Name, das Passwort ist Xinyis Geburtstag. Lena traut sich nicht und lässt Xinyi zuerst schauen, die nach einer Weile laut lacht. |
| Gute Nachrichten | Gespräch „Letztes Mal auch“ | Lena bedankt sich bei Herrn Wang. Er erinnert sie daran, dass sie im ersten Semester einmal zu spät kam. Ihr Masterfach steht noch nicht fest, bis nächsten Freitag muss sie es der Uni sagen; Herr Wang meint, sie könnte Lehrerin werden, weil sie Grammatik so klar erklärt. Sie verspricht, nie mehr zu spät zu kommen, und er sagt, das habe sie letztes Mal auch gesagt. |
| Wie geht es weiter? | Gespräch „Zwei Mütter“ | Xinyis Mutter sorgt sich um Xinyis Semester in Hamburg: achtzehn Grad im Zimmer, deutsches Essen. Lenas Mutter kocht jeden Tag, aber nicht chinesisch, und Restaurantessen findet Xinyis Mutter nicht sauber. Sie will Lenas Mutter jedes Wochenende per Videoanruf chinesisch kochen beibringen. Übersetzen soll Lena, denn Xinyi soll lernen. |
| In der Peking-Oper | Geschichte „Vorher gelesen“ | Lena liest am Abend vorher im Netz eine deutsche Beschreibung des Stücks. In der Oper versteht sie keinen Satz, Haoran schläft ein, Xinyi versteht die Hälfte. Danach erzählt nur Lena die ganze Geschichte. Opa lobt ihr Chinesisch und kauft ihr sofort eine Karte für nächsten Monat. |
| Ein Konzert | Podcast „Mitgesungen“ | Xinyi und Haoran erzählen vom Abschlussabend. Haoran hat Xinyis Lieder gefilmt, aber vor Rührung laut mitgesungen: Auf dem Video hört man nur ihn. Nächstes Jahr lernt er bei Paul Klavier, und Pauls erste Lektion lautet: beim Spielen nicht singen. |
| Wohin im Sommer? | Podcast „Ein Zimmer fürs Essen“ | Xinyi und Haoran erzählen von der Reise nach Yunnan. Haoran hat drei Zimmer gebucht (achtzig Yuan je Nacht); Stornieren kostet fünfzig Yuan, also behält er sie: Lena und Xinyi teilen sich eins, Haoran nimmt eins zum Schlafen und eins für das Essen. Einchecken geht erst ab zwei, der Flug landet um zehn: Dann gehen sie zuerst essen. |
| An der Raststätte | Gespräch „Einundvierzig Mantou“ | Der Bus hält eine halbe Stunde, Haoran fehlt nach achtundzwanzig Minuten und geht nicht ans Telefon. Er kommt mit einem großen Beutel zurück: Mantou für alle vierzig im Bus, einundvierzig, denn er selbst isst zwei. Die Reiseführerin kauft nächstes Mal selbst. |
| Am großen Fluss | Geschichte „Wo ist Haoran?“ | Bei fünfunddreißig Grad fahren die drei Boot. Haoran fotografiert für Xiaoyu im Stehen und fällt fast ins Wasser. Xinyi fotografiert nur Haoran, winzig vor Fluss und Bergen, und schickt ein Foto seiner Mutter: „Welcher ist Haoran?“ Er findet sich selbst nicht. Xinyi hat sieben Monate auf diese Rache gewartet (Fotos vom Januar). |
| Im Dorf | Gespräch „Was die Großmutter fragt“ | Die Großmutter fragt Lena über die Reiseführerin aus: woher, warum so gut Chinesisch, ob Haoran ihr Freund ist. Haoran hat schon eine Freundin, Lena noch keinen Freund. Die Großmutter will ihr ihren Enkel vorstellen, der zum Fackelfest heimkommt; Lena lenkt ab: Xinyi hat auch keinen Freund. |
| Auf dem Teeberg | Geschichte „Haorans Tee“ | Haoran pflückt eine Stunde lang sehr gewissenhaft eine große Tüte voll, aber nur alte Blätter. Den Tee daraus findet Xinyi so bitter wie keinen je zuvor; Haoran trinkt ihn aus und nennt ihn den besten, weil er ihn selbst gepflückt hat. Zum Abschied schenkt ihm die Großmutter frischen Tee und gibt ihm seine Tüte zurück. |
| Das Fackelfest | Podcast „Nach rechts“ | Xinyi und Haoran senden aus dem Dorf: Haoran hat getanzt, weil die Großmutter es wollte, nur in die falsche Richtung. Der Bruder der Reiseführerin hat neben Xinyi getanzt und nach ihrer Nummer gefragt; dass sie im September nach Hamburg geht, stört ihn nicht. Xiaoyu will nächstes Jahr mitkommen, und die Sendung zum Fackelfest soll wieder im Dorf entstehen. |
| Vor dem Abflug | Podcast „Dreißig Punkte“ | In der letzten Sendung vor Hamburg liest Haoran aus seiner Liste mit dreißig Punkten für Xinyi vor: keine fremden Uhren verstellen, Leute nicht winzig fotografieren, keinem fremden jungen Mann die Nummer geben. Der wichtigste Punkt: samstags um acht nicht zu spät kommen. Das gilt eher für ihn, doch jetzt ruft Xiaoyu ihn jeden Samstag um zehn vor acht an. |
| Am Flughafen | Geschichte „Erst zu Hause lesen“ | Xinyi gibt Lena und Haoran je einen Brief, den sie erst zu Hause öffnen sollen. Haoran öffnet ihn schon in der U-Bahn, und der erste Satz lautet: „Ich wusste, dass du ihn in der U-Bahn aufmachst.“ Lenas Brief enthält zwanzig Erinnerungen, auch an den Studentenausweis in der Waschmaschine. Um elf Uhr abends kommt Xinyis „晚安“. |
| Ein Videoanruf | Gespräch „Getauschte Mütter“ | Xinyi ist seit einer Woche in Hamburg. Lenas Mutter kocht jedes Wochenende chinesisch, nicht so gut wie Xinyis Mutter, aber besser als Xinyi. Xinyis Mutter bringt Lena weiter jeden Abend Essen und isst mit ihr, weil allein essen keinen Spaß macht; sie mag Lena lieber, weil sie mehr isst. Lena sagt „晚安“, Xinyi verbessert: „下午好“. |
| Ein leeres Zimmer | Geschichte „Zwei kleine Teile“ | Lena baut den Schreibtisch in zwei Stunden nach der Anleitung auf, zwei kleine Teile bleiben übrig. Haoran, der nie Anleitungen liest, baut ihn in drei Stunden noch einmal auf, wieder bleiben zwei Teile. Der Tisch steht trotzdem fest. Per Video aus Hamburg schaut Xinyi in die Anleitung: Die Teile gehören zum Stuhl, der noch im Karton liegt. Den baut Lena lieber selbst. |
| Im Verkehr | Podcast „Aus dem Taxi gesehen“ | Xinyi sendet aus Hamburg, Haoran aus Peking. Haoran erzählt, dass Lena an einer Kreuzung bei Rot gefahren ist; sein Vater stand mit dem Taxi im Stau genau dort und hat alles gesehen. Selbst wenn Lena an jeder Ampel wartet, ist sie schneller als sein Taxi. In Hamburg wartet Xinyi inzwischen auch nachts an der Ampel. Lena soll nichts davon erfahren, aber sie hört jede Sendung. |
| Erster Tag im Master | Gespräch „Nur ein Freund“ | Eine Studentin aus Lenas Gruppe setzt sich in der Mensa zu ihr. Lena hat die Gruppe absichtlich gewählt, um mehr Chinesisch zu sprechen; die Studentin lernt Deutsch, und die beiden wollen voneinander lernen. Sie hört den Podcast und will wissen, wer der „Freund“ aus dem Video ist. Da ruft Haoran an; er sei ein Freund von ihr, sagt Lena, mehr verrät sie nicht. |
| Eine Umfrage | Podcast „Zum Einschlafen“ | Xinyi sendet aus Hamburg, Haoran aus Peking. Haoran erzählt von Lenas Umfrage und glaubt, die vierzig Podcast-Hörer unter den Befragten hörten ihre Sendung. Ein Student hat sie tatsächlich genannt: einer der fünf, die Deutsch lernen. Er hört wegen Xinyis deutscher Sätze zu; wenn Haoran redet, schläft er ein. |
| Ein Referat | Gespräch „Eine Zahl falsch“ | Lena probt ihr Referat bei Paul. Er rät ihr, nicht aufs Blatt zu schauen und langsamer zu reden. Bei seinem ersten Vortrag im Krankenhaus hat er eine wichtige Zahl falsch gesagt; alle lachten, und alle erinnern sich bis heute daran. Sie soll keine Angst vor Fehlern haben. Wie Studierende in Deutschland Chinesisch lernen, hat die Gruppe nicht untersucht; also nächstes Jahr noch eine Umfrage. |
| Deutsch unterrichten | Geschichte „Nur auf Deutsch“ | In Lenas erster Deutschstunde sind fünfzehn Kinder ganz still, bis ein Mädchen fragt, ob sie die Lena aus dem Podcast ist. Danach wollen alle wissen, ob Haoran eine Freundin hat. Lena antwortet nur auf Fragen auf Deutsch; bald können alle die Frage, sogar der schüchternste Junge. Die Antwort gibt es erst nächsten Mittwoch. Abends bekommt der Podcast mehrere Nachrichten auf Deutsch mit derselben Frage. |
| In der Mannschaft | Podcast „Fünfzig zu eins“ | Haoran erzählt, dass Lena Kapitänin der Badmintonmannschaft ist. Weil die Mannschaft nur Studierende nimmt, soll der Podcast auch eine Kapitänin oder einen Kapitän wählen. Von einundfünfzig Nachrichten der Hörer sind fünfzig für Xinyi, eine für Haoran; Xinyi hat gesehen, dass er die ganze Zeit am Handy getippt hat. Haoran: Er ist auch ein Hörer. |
| Verletzt | Geschichte „Mit links“ | Mit links schafft Lena in einer Stunde nur drei Sätze Tagebuch. Haoran kommt mit Baozi und schreibt für sie, vergisst aber viele Zeichen; Lena schreibt sie ihm mit der linken Hand auf dem Tisch vor. Am Morgen stehen zwei Sätze mehr im Tagebuch: „浩然今天写对了二十三个字。“ und „明天还来。“ Lena findet, ihr Arm muss nicht so schnell heilen. |
| Das Finale | Gespräch „Ein Jahr Joghurt“ | Auf dem Heimweg gibt Haoran zu, die Kekse der Mannschaft vor Aufregung gegessen zu haben. Der zweite Platz bekommt von einer Joghurtfirma ein Jahr lang jeden Tag einen Joghurt für jeden, der erste tausend Yuan. Haoran rechnet nach und findet den zweiten Platz besser. Lena: „还球迷呢！“ Haoran hält zu Lenas Mannschaft und zum Joghurt. |

Was die HSK-4-Texte über die Figuren festlegen:

- Haorans Vorsätze sind jedes Jahr dieselben; er ändert nur das Jahr. Seine Mutter erinnert ihn an Neujahr daran.
- Lena macht die HSK-4-Prüfung im Juni; ihr Masterfach ist noch offen, sie interessiert sich für vieles.
- Lenas Mutter hat ein Foto von Xinyi gesehen, auf dem man sie kaum erkennt.
- Xinyis Mutter findet das Essen in Deutschland nicht gut, ohne dort gewesen zu sein, und packt ihr ein großes Paket Essen ein.
- Ein älterer Herr aus Peking, den Lena beim Umsteigen in Frankfurt trifft, besucht jedes Jahr seinen Sohn in Hamburg.
- Das Blatt mit Xinyis halbem Namen und der Katze daneben hebt Xinyi auf.
- Lena fand die Zimmer in Peking immer zu warm; achtzehn Grad sind ihr am liebsten.
- Nach zwei Jahren in Peking hält auch Lena es ohne warmes Abendessen nicht mehr aus. Als Lenas Mutter merkt, dass beide nachts Nudeln essen, kocht sie am nächsten Abend eine heiße Suppe.
- Ein Herr aus Shanghai, den Lena am Hamburger Hafen trifft, sagt wie Haoran immer „nächstes Jahr“.
- Haorans Chef hält Lena für Haorans Freundin, sagt jedes Mal „明白，明白“ und will es niemandem verraten. Im Sitzungsraum wird im Stehen getagt, das war Haorans Idee.
- In der Firma nennt Lena Haoran „刘先生“; Arbeit ist für sie Arbeit, Freunde sind Freunde.
- Vor Haorans Fabrik steht ihr erstes Fahrrad; ein alter Arbeiter fährt seit dreißig Jahren damit zur Arbeit und verkauft es nicht.
- Haoran gibt beim Verhandeln schnell nach, besonders bei Lena. Lena übersetzt, verhandelt aber nicht selbst.
- Die deutsche Chefin mag Baozi; Haoran soll das nächste Firmenessen planen.
- Xiaoyu hat Lena vor dem ersten Date gefragt, ob Haoran eine Freundin hat.
- Haorans Uhr ging fünfzehn Minuten vor; Xinyi hat sie heimlich richtig gestellt. Seitdem richtet sich Haoran nach der Uhrzeit auf dem Handy.
- Lena und Xinyi zahlen ab Juni nur zweihundert Yuan mehr Miete, weil sie beim Vermieter die Fenster putzen.
- Xinyi schläft so fest, dass sie Klopfen und Handy nicht hört. Lenas Rufen hat in der Nacht fast das ganze Haus geweckt.
- Haoran rechnet Geld gern in Baozi um.
- Haoran wohnt in einem Haus mit zwanzig Stockwerken.
- Xinyi hat Haoran in drei Jahren drei Einkaufstaschen geschenkt, die er nie benutzt hat; Xiaoyus Tasche hat er immer dabei.
- Am Baum, den Haoran gepflanzt hat, hängt sein Zettel „明年一定来看“, darunter Xiaoyus Zusatz, dass sie mitkommt.
- Lenas Schwester lernt Chinesisch und hört seit Mai jede Woche den Podcast; Haoran spricht ihr zu schnell. Haorans Mutter hört seit dem Video auch jede Woche zu und schreibt in die Sendung.
- Lena verrät nicht, dass der „Freund“ aus dem Podcast Haoran ist, auch der Journalistin und ihrer Schwester nicht.
- Lena schreibt ein Datum aus Gewohnheit deutsch (Tag, Monat, Jahr).
- In der Uni-Bibliothek ist ein Platz nach einer Stunde ohne jemanden wieder frei. Haoran hat dort einmal mit Baozi einen Platz freigehalten und ihn verloren.
- Haoran tippt sonst nur auf dem Handy und vergisst beim Schreiben mit der Hand Zeichen. Seit Rolle 10 übt er jeden Abend mit Lena zehn Zeichen.
- Haoran glaubt, Youtiao und zwei Eier am Prüfungsmorgen bringen hundert Punkte.
- Lenas Passwort ist Xinyis Geburtstag; ihr Studentenausweis war diesmal in der Waschmaschine.
- Herr Wang hält Lena für eine gute künftige Lehrerin und glaubt ihr nicht, dass sie nie mehr zu spät kommt.
- Xinyis Mutter will Lenas Mutter per Videoanruf chinesisch kochen beibringen; Lena übersetzt jedes Wochenende.
- Seit der Oper geht Lena jeden Monat mit Opa ins Theater und liest die Geschichte vorher auf Deutsch.
- Haoran singt bei Konzerten laut mit; Paul gibt ihm ab nächstem Jahr Klavierunterricht.
- Auf Reisen ist für Haoran das Essen das Wichtigste; an Raststätten kauft er für den ganzen Bus ein.
- Im Juli hat Xinyi sich für Haorans Januarfotos gerächt: Haoran ist auf ihren Flussfotos kaum zu finden.
- Der Bruder der Reiseführerin ist 26, arbeitet in der Stadt und hat beim Fackelfest Xinyi nach ihrer Nummer gefragt.
- Haoran hat im Dorf Tee gepflückt (nur alte Blätter) und den bitteren Tee trotzdem ausgetrunken; die Großmutter hat ihm frischen Tee geschenkt. Er will in Peking üben, sich beim Tanzen nach links zu drehen.
- Haoran hat Xinyi eine Liste mit dreißig Punkten für Hamburg geschrieben. Damit er pünktlich zum Podcast kommt (samstags um acht Uhr abends Pekinger Zeit, während Xinyis Semester übers Internet), ruft Xiaoyu ihn jeden Samstag um zehn vor acht an.
- Zum Abschied hat Xinyi Lena und Haoran Briefe geschrieben. Haoran hat seinen in der U-Bahn geöffnet, wie Xinyi es vorhergesagt hat, und soll beim nächsten Treffen alle zu Baozi einladen.
- Während Xinyi in Hamburg ist, bringt ihre Mutter Lena jeden Abend Essen und isst mit ihr; sie mag Lena, weil sie mehr isst als Xinyi. Lenas Mutter kocht jedes Wochenende chinesisch, Lenas Vater liest einen chinesischen Schriftsteller, der in Deutschland viele Leser hat.
- Paul kommt nie zu spät, nur zum Abschiedsessen für Xinyi, weil er noch ein Geschenk gekauft hat.
- Haorans Vater kennt Lena aus seinem Taxi und hat gesehen, wie sie bei Rot über die Kreuzung fuhr; Lena weiß nicht, dass Haoran davon im Podcast erzählt hat.
- Eine Studentin aus Lenas Mastergruppe hört den Podcast, lernt Deutsch und will in Deutschland studieren; sie und Lena lernen voneinander (beim Essen Chinesisch, beim Kaffee Deutsch). Wer der „Freund“ ist, verrät Lena weiter nicht.
- Im Podcast ist Xinyi seit Oktober „Kapitänin“, fünfzig zu eins gewählt; die eine Stimme für Haoran kam von ihm selbst.
- Solange Lenas Arm verletzt war, kam Haoran abends und schrieb ihr Tagebuch nach Diktat; Lena zeigte ihm die vergessenen Zeichen mit der linken Hand.
- Jeder in der Badmintonmannschaft bekommt ein Jahr lang jeden Tag einen Joghurt; Haoran isst, wenn er nervös ist.
