# Figuren und Szenen im Lernpfad

Die Sätze des Lernpfads handeln von wenigen festen Figuren, und jede Lektion spielt in einer Alltagsszene. Das gibt den Sätzen Zusammenhang, ohne eine Geschichte zu erzählen, der man folgen muss. Diese Datei hält fest, was über die Figuren feststeht und in welcher Szene jede Lektion spielt, damit neue und geänderte Sätze dazu passen.

## Grundsätze

- Jede Lektion spielt in einer Alltagsszene. Sie steht in `scene` der Lektion (ein bis zwei Sätze, siehe `docs/lerninhalte.md`) und wird in der App gezeigt.
- Alle Lern- und Übungssätze einer Lektion passen in diese Szene: Jemand in der Szene sagt sie, oder sie handeln von dem, worüber dort gesprochen wird. Kein Springen zwischen Themen innerhalb einer Lektion.
- Es gibt keine Handlung, der man folgen muss. Jede Lektion ist für sich verständlich. Die Einheiten folgen locker Lenas ersten Wochen in Peking.
- Wiederholungen und der Abschlusstest mischen Sätze aus mehreren Szenen.
- Wortschatz und Grammatik in der Reihenfolge des HSK-Lehrplans gehen vor. Die Szenen passen sich daran an, nicht umgekehrt.
- Was hier über die Figuren steht, gilt in allen Lektionen. Was nicht festgelegt ist, bleibt offen und wird erst festgelegt, wenn eine Lektion es braucht; dann kommt es hier dazu.
- Kein Maskottchen und keine Spielelemente: Die Figuren sind gewöhnliche Menschen in gewöhnlichen Situationen.
- Namen aus anderen Lehrwerken werden nicht verwendet.

## Die vier Figuren

| | Lena Schulz | Chen Xinyi | Liu Haoran | Paul Weber |
| --- | --- | --- | --- | --- |
| Chinesisch | 舒丽娜 Shū Lìnà | 陈欣怡 Chén Xīnyí | 刘浩然 Liú Hàorán | 韦保罗 Wéi Bǎoluó |
| Herkunft | Deutsche | aus Peking | Chinese | Deutscher |
| Alter | 22 | 20 | 25 | 35 |
| Tätigkeit | lernt an einer Universität in Peking Chinesisch | studiert an derselben Universität | arbeitet in einer Firma | Arzt in einem Krankenhaus in Peking, spricht gut Chinesisch und kann Zeichen schreiben |
| Wohnen | im Wohnheim auf dem Campus | bei ihren Eltern, gleich hinter der Uni | in einer Wohnung hinter der Firma | in Peking |
| Familie | in Deutschland: Vater und Mutter (beide Lehrer, sprechen kein Chinesisch), älterer Bruder (25, studiert, spricht ein bisschen Chinesisch, schreibt keine Zeichen; seine Freundin ist Chinesin, Familienname Wang), jüngere Schwester (16, Schülerin, mag Katzen); fünf Personen; dazu ein kleiner Hund | Vater, Mutter (Hochschullehrerin), jüngerer Bruder (8, Grundschüler); vier Personen | Vater (Taxifahrer), Mutter, ältere Schwester (30, hat einen festen Freund) | Sohn (12, Mittelschule), Tochter (7, Grundschule) |
| Sonst | bleibt auch nächstes Jahr in Peking; Eltern und Bruder wollen sie dann besuchen; spricht Englisch; fährt nicht Auto | Lenas Tandempartnerin, bald eine gute Freundin; lernt Deutsch und spricht schon ein bisschen, spricht Englisch; singt gern | ein Freund von Xinyi (kein Paar) und von Paul; hat eine Katze (drei Jahre alt) | hat einen großen Hund, fährt Auto (ins Krankenhaus etwa zwanzig Minuten, die Kinder bringt er mit dem Auto zur Schule); arbeitet tagsüber, lernt abends weiter Chinesisch; der Sohn ist dieses Jahr in die Mittelschule gekommen |

Weitere Personen:

- 王老师 (Wáng lǎoshī): Lenas Chinesischlehrer, ein Mann.
- 李女士 (Lǐ nǚshì): Frau Li, Pauls Kollegin im Krankenhaus.
- Mitstudierende in Lenas Kurs kommen aus verschiedenen Ländern in Europa, Asien und Amerika (Lektion „Länder“) und bleiben ohne Namen.

Sprachliches:

- Die Namen werden immer in Familienname und Vorname zerlegt (`陈` + `欣怡`), beide stehen in `content/extra-words.json`.
- Die deutschen Übersetzungen nennen Lena und Paul bei ihren deutschen Namen („Lena“, „Paul Weber“, „Herr Weber“), Xinyi und Haoran beim chinesischen („Xinyi“, „Chen Xinyi“).
- Lena ist eine Frau: Sätze, die sie sagt, heißen auf Deutsch „Ich bin Studentin“, „Ich bin Deutsche“.
- Beim ersten Treffen reden Lena und Xinyi Paul und Frau Li mit 您 an. Paul duzt die Jüngeren.

## Szenen der Lektionen

Stand: Alle acht Einheiten von HSK 1 sind umgesetzt. Die Nummern sind die Lektionsnummern, die die App zeigt (Position im Pfad). Sie weichen ab Lektion 7 von den Kennungen in den Daten ab, weil die Lektionen „Länder“ (`h1-l06a`) und „Im Unterricht“ (`h1-l35a`) nachträglich eingefügt wurden.

### Einheit 1: Begrüßen und vorstellen (Lenas erste Tage an der Uni)

| Lektion | Szene |
| --- | --- |
| 1 Hallo! | Lenas erster Tag an der Uni in Peking: Sie begrüßt den Lehrer und die anderen im Kurs. Danach trifft sie ihre Tandempartnerin Xinyi. |
| 2 Danke! Entschuldigung! | Im Unterricht: Lena kommt zu spät und stößt an ihrem Platz mit einer Mitstudentin zusammen. Man entschuldigt sich und bedankt sich. |
| 3 Ich bin Studentin | Erste Stunde im Chinesischkurs: Lena lernt die anderen Studierenden und den Lehrer kennen. Wer ist Student, wer kommt woher? |
| 4 Nicht, auch und alle | In der Pause kommen chinesische Studierende in Lenas Kurs. Sie fragen, wer hier Lehrer ist und wer woher kommt. |
| 5 Wie heißt du? | Nach dem Unterricht wartet Haoran, ein Freund von Xinyi, vor dem Gebäude. Xinyi stellt ihm Lena vor. |
| 6 Freut mich! | Am Abend gehen Xinyi und Lena mit Haoran essen. Dort lernen sie seinen Freund Paul kennen, einen deutschen Arzt, und Pauls Kollegin Frau Li. |
| 7 Länder | Am nächsten Tag im Chinesischkurs: Herr Wang fragt, woher alle kommen. Lenas Mitstudierende kommen aus vielen verschiedenen Ländern. |

### Einheit 2: Zahlen und Familie

| Lektion | Szene |
| --- | --- |
| 9 Zahlen bis zehn | Lena besucht Xinyis Familie. Xinyis kleiner Bruder spielt gerade mit Kindern aus der Nachbarschaft, und Lena fragt sie nach ihrem Alter. |
| 10 Wie alt bist du? | Im Café fragen sich Lena, Xinyi und Haoran nach ihrem Alter und erzählen von ihren Geschwistern. |
| 11 Meine Familie | Abendessen bei Xinyis Familie: Xinyis Eltern erzählen von sich und fragen Lena nach ihrer Familie in Deutschland. |
| 12 Wer ist das? | Paul zeigt Lena und Xinyi auf dem Handy Fotos von seiner Familie. |
| 13 Wie viele? | Rundgang über den Campus: Xinyi zeigt Lena die Uni und die Grund- und Mittelschule, die zur Uni gehören. |

### Einheit 3: Orte (Orientierung in Peking)

| Lektion | Szene |
| --- | --- |
| 15 Wo bist du? | Lena will mit Xinyi und Haoran zu Xinyi nach Hause. Auf dem Campus finden sie sich erst nicht und telefonieren. |
| 16 Arbeit und Studium | Am Wochenende sitzen Lena, Xinyi, Haoran und Paul zusammen und erzählen, wo sie wohnen und was sie machen. |
| 17 In der Stadt | Lena ist zum ersten Mal allein in der Stadt unterwegs. Sie sucht einen Supermarkt und eine Buchhandlung und fragt Passanten. |
| 18 Vorne und hinten | Xinyi erklärt Lena, was es rund um die Uni gibt: Läden, Restaurants, ein Kino und ein Krankenhaus. |
| 19 Im Zimmer | Xinyi besucht Lena zum ersten Mal in ihrem Zimmer im Wohnheim. |

### Einheit 4: Essen und Trinken

| Lektion | Szene |
| --- | --- |
| 21 Was isst du gern? | Mittags in der Mensa: Lena und Xinyi holen sich Essen und erzählen, was sie gern essen und trinken. |
| 22 Ich möchte … | Sonntagmorgen in einem Frühstückslokal: Lena, Xinyi und Haoran bestellen bei der Bedienung. |
| 23 Mahlzeiten | Xinyis Mutter kocht für Xinyi und Lena. In der Küche fragt sie Lena, was sie morgens, mittags und abends isst. |
| 24 Lecker! | Lenas Kurs geht mit Herrn Wang ins Restaurant. Alle probieren, loben das Essen und reden über die Preise. |

### Einheit 5: Zeit und Alltag (Lenas Woche)

| Lektion | Szene |
| --- | --- |
| 26 Wie spät ist es? | Ein gewöhnlicher Tag: Von morgens bis abends schaut Lena immer wieder auf die Uhr. In der Pause erzählen sie und Xinyi, wann sie aufstehen und schlafen gehen. |
| 27 Welcher Tag ist heute? | Samstag im Café: Lena und Xinyi schauen in den Kalender und planen die nächsten Tage. (Heute ist Samstag, der 28. November.) |
| 28 Wann? | Lena und Paul treffen sich früh am Morgen im Café. Paul erzählt von seiner Arbeit im Krankenhaus, Lena von ihren Plänen. |
| 29 Mein Alltag | Nach dem Unterricht treffen Lena und Xinyi Haoran. Sie vergleichen ihren Alltag zwischen Arbeit, Uni und Feierabend. |

### Einheit 6: Einkaufen

| Lektion | Szene |
| --- | --- |
| 31 Was kostet das? | Samstagvormittag: Lena und Xinyi kaufen im Supermarkt ein und schauen danach in die Buchhandlung nebenan. |
| 32 Kleidung | Lena und Xinyi suchen in einem kleinen Bekleidungsgeschäft neue Sachen aus und probieren an. |
| 33 Dinge und Tiere | Lena besucht Haoran zu Hause. Unter dem Tisch liegt seine Katze, und Haoran zeigt ihr sein neues Handy und Fotos von Tieren. |

### Einheit 7: Freizeit

| Lektion | Szene |
| --- | --- |
| 35 Was machst du gern? | Freitagabend im Wohnheim: Lena und Xinyi erzählen sich, was sie gern machen. Sie hören chinesische Lieder, und Xinyi schreibt Lena ein paar Zeichen auf. |
| 36 Was kannst du? | Tandem in der Unibibliothek: Lena und Xinyi erzählen, was sie, ihre Familien und Freunde können und welche Sprachen sie sprechen. Lena hat ein paar Fragen zu Zeichen. |
| 37 Im Unterricht | Lenas Chinesischstunde bei Herrn Wang: Alle lesen im Buch, und Lena versteht ein Wort nicht. Sie fragt nach. |
| 38 Unterwegs | Paul holt Lena an der Uni ab, und sie fahren mit seinem Auto zu Haoran. Unterwegs reden sie darüber, wie man in Peking unterwegs ist und wie Lenas Eltern herkommen. |
| 39 Das Wetter | Samstagmorgen: Lena und Xinyi wollen in den Park. In Lenas Zimmer schauen sie nach dem Wetter, doch draußen ist es kalt, und es fängt an zu regnen. |

### Einheit 8: Erlebnisse und Menschen

| Lektion | Szene |
| --- | --- |
| 41 Was hast du gemacht? | Sonntagmittag in der Mensa: Lena und Xinyi erzählen beim Essen, was sie am Wochenende gemacht haben. Danach sucht Lena ihr Handy. |
| 42 Gerade jetzt | Lena ist krank und wartet im Krankenhaus, in dem Paul arbeitet. Zwischendurch telefoniert sie mit Xinyi, die zu Hause beim Essen sitzt. |
| 43 Lass uns … | Lena ist wieder gesund. Am Sonntag sind sie und Xinyi bei Paul zu Hause. Die Kinder spielen, und die Erwachsenen planen einen Ausflug. |
| 44 Freunde und Familie | Am Samstag machen Lena, Xinyi und Haoran mit Paul und seinen Kindern einen Ausflug in den Park. Dabei reden alle über Freunde und Familie. |

Die Wiederholungen (Lektionen 8, 14, 20, 25, 30, 34, 40, 45) und der Abschlusstest (46) haben keine eigene Szene.
