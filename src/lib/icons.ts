// Symbole der App als Strichzeichnung: 24 × 24, Linie 2, runde Enden (gezeichnet von components/Icon.svelte). Eigene
// Datei, damit auch die Inhaltsprüfung die Namen kennt (Symbol einer Einheit in lessons.json).
export const ICONS = {
  home: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5',
  decks: 'M12 3.5 3.5 8 12 12.5 20.5 8 12 3.5ZM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5',
  search: 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM15.5 15.5 20.5 20.5',
  settings:
    'M4 7h8M16 7h4M4 17h3M11 17h9M14 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  // Zahnrad: kleines Menü mit Einstellungen während einer Übung (Pinyin-Stufe, Töne farbig)
  gear: 'M10.48 5.42L10.87 2.82A9.25 9.25 0 0 1 13.13 2.82L13.52 5.42A6.75 6.75 0 0 1 15.58 6.28L17.69 4.71A9.25 9.25 0 0 1 19.29 6.31L17.72 8.42A6.75 6.75 0 0 1 18.58 10.48L21.18 10.87A9.25 9.25 0 0 1 21.18 13.13L18.58 13.52A6.75 6.75 0 0 1 17.72 15.58L19.29 17.69A9.25 9.25 0 0 1 17.69 19.29L15.58 17.72A6.75 6.75 0 0 1 13.52 18.58L13.13 21.18A9.25 9.25 0 0 1 10.87 21.18L10.48 18.58A6.75 6.75 0 0 1 8.42 17.72L6.31 19.29A9.25 9.25 0 0 1 4.71 17.69L6.28 15.58A6.75 6.75 0 0 1 5.42 13.52L2.82 13.13A9.25 9.25 0 0 1 2.82 10.87L5.42 10.48A6.75 6.75 0 0 1 6.28 8.42L4.71 6.31A9.25 9.25 0 0 1 6.31 4.71L8.42 6.28A6.75 6.75 0 0 1 10.48 5.42ZM14.75 12a2.75 2.75 0 1 0 -5.5 0a2.75 2.75 0 1 0 5.5 0Z',
  back: 'M15 5 8 12l7 7',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5 9.5 17 19 7',
  play: 'M8 5.5v13l10.5-6.5L8 5.5Z',
  // Pause beim Podcast: zwei Balken
  pause: 'M8.5 5.5v13M15.5 5.5v13',
  trash: 'M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  // ausgeblendet: dasselbe Auge, schräg durchgestrichen
  eyeOff: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4 3.5l16 17',
  replay: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5V9H9',
  // Satz zurück und Satz vor (Podcast)
  prev: 'M6.5 6v12M18 6.5v11L9.5 12 18 6.5Z',
  next: 'M17.5 6v12M6 6.5v11l8.5-5.5L6 6.5Z',
  // Tuschpinsel („Zeichen schreiben“ unter „Üben“): Stiel, Zwinge, bauchige Spitze; bewusst anders als der Bleistift
  // der Lektionen
  brush: 'M15.97 8.03 20.5 3.5M14.49 6.54 17.46 9.51M13.36 7.68C11.45 7.89 8.12 11.63 4.94 19.06C12.37 15.88 16.11 12.55 16.32 10.64Z',
  chevron: 'M9 5l7 7-7 7',
  share: 'M12 3.5v11M7.5 8 12 3.5 16.5 8M5.5 11v8A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-8',
  shield: 'M12 3 5 5.8v5.5c0 4.3 3 8 7 9.2 4-1.2 7-4.9 7-9.2V5.8L12 3ZM9 12l2.2 2.2L15.5 10',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z',
  shieldEmpty: 'M12 3 5 5.8v5.5c0 4.3 3 8 7 9.2 4-1.2 7-4.9 7-9.2V5.8L12 3Z',
  shieldAlert: 'M12 3 5 5.8v5.5c0 4.3 3 8 7 9.2 4-1.2 7-4.9 7-9.2V5.8L12 3ZM12 8.5v4M12 15.8v.1',
  upload: 'M12 15.5V4M7.5 8.5 12 4l4.5 4.5M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15',
  // QR-Code: drei Eckquadrate und ein paar Module (Gerät hinzufügen unter Backup & Sync)
  qr: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2.5v2.5H14ZM20 14v.01M14 20v.01M17.5 17.5H20V20h-2.5Z',
  sync: 'M19.5 10A7.75 7.75 0 0 0 5.4 7.4M4.5 14a7.75 7.75 0 0 0 14.1 2.6M5 3.5v4.25h4.25M19 20.5v-4.25h-4.25',
  download: 'M12 4v11.5M7.5 11 12 15.5l4.5-4.5M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15',
  clipboard:
    'M9 3.5h6v3H9zM8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16M8.5 11.5h7M8.5 15.5h5',
  speaker: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5ZM15.5 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  // Lautsprecher durchgestrichen: „Gerade nicht hören“ ist an (Zahnrad in der Lektion)
  speakerOff: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5ZM16 9.5l5 5M21 9.5l-5 5',
  undo: 'M9 14 4.5 9.5 9 5M4.5 9.5H15a5 5 0 0 1 0 10h-3',
  // Löschtaste der Tastatur beim Zeichen tippen
  backspace: 'M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7 6-7ZM12.5 9.5l5 5M17.5 9.5l-5 5',
  flag: 'M6 21V4M6 4.5h11.5l-2.5 4.25 2.5 4.25H6',
  // Doktorhut (Tab „Üben“): Brett als Raute, Kappe mit runder Unterkante, Quaste an der rechten Ecke
  cap: 'M12 4 21.5 8.75 12 13.5 2.5 8.75ZM6.5 10.75v5.75c0 1.5 2.5 2.75 5.5 2.75s5.5-1.25 5.5-2.75v-5.75M21.5 8.75V15',
  flame:
    'M12 21.5c-3.6 0-6.5-2.7-6.5-6.3 0-2.6 1.4-4.4 2.9-6 .2 1.6.9 2.7 2 3.3-.4-3.3 1.2-6.4 3.6-9 .4 3 2.3 4.6 3.7 6.3 1.3 1.5 1.8 3 1.8 5.1 0 3.8-3 6.6-7.5 6.6ZM12 21.5c-1.7 0-3-1.2-3-2.9 0-1.6 1.1-2.6 2.3-3.6.1 1 .6 1.6 1.3 1.9.2-1.4.9-2.5 1.9-3.3.3 1.6 1.5 2.4 1.5 4.3 0 2.1-1.6 3.6-4 3.6Z',
  bulb: 'M8.6 14.2a6 6 0 1 1 6.8 0c-.8.6-1.4 1.6-1.4 2.8h-4c0-1.2-.6-2.2-1.4-2.8ZM9.5 20h5',
  lock: 'M7.5 11V8a4.5 4.5 0 0 1 9 0v3M5.5 11h13v9.5h-13V11Z',
  mic: 'M12 3.5a3 3 0 0 0-3 3V12a3 3 0 0 0 6 0V6.5a3 3 0 0 0-3-3ZM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3',
  stop: 'M7.5 7.5h9v9h-9z',
  // Knoten im Lernpfad: Lektion (Bleistift), Training (Hantel), Geschichte (Buch), Gespräch (Sprechblasen), Podcast
  // (Kopfhörer), Test am Ende einer Einheit (Klemmbrett mit Haken), Abschlusstest am Ende einer Stufe (Pokal)
  pencil: 'M7.05 12.71L15.36 4.4A1.75 1.75 0 0 1 17.83 4.4L19.6 6.17A1.75 1.75 0 0 1 19.6 8.64L11.29 16.95L5.28 18.72ZM7.05 12.71L11.29 16.95M13.77 5.99L18.01 10.23',
  dumbbell:
    'M8.5 12 15.5 12M6.5 5.5L7 5.5A1.5 1.5 0 0 1 8.5 7L8.5 17A1.5 1.5 0 0 1 7 18.5L6.5 18.5A1.5 1.5 0 0 1 5 17L5 7A1.5 1.5 0 0 1 6.5 5.5ZM17 5.5L17.5 5.5A1.5 1.5 0 0 1 19 7L19 17A1.5 1.5 0 0 1 17.5 18.5L17 18.5A1.5 1.5 0 0 1 15.5 17L15.5 7A1.5 1.5 0 0 1 17 5.5ZM3.5 8.5L4 8.5A1 1 0 0 1 5 9.5L5 14.5A1 1 0 0 1 4 15.5L3.5 15.5A1 1 0 0 1 2.5 14.5L2.5 9.5A1 1 0 0 1 3.5 8.5ZM20 8.5L20.5 8.5A1 1 0 0 1 21.5 9.5L21.5 14.5A1 1 0 0 1 20.5 15.5L20 15.5A1 1 0 0 1 19 14.5L19 9.5A1 1 0 0 1 20 8.5Z',
  // Alltagstexte (Geschichte mit form): Nachricht im Chat (Handy mit Zeilen), Aushang (Zettel mit Klebestreifen),
  // Zeitungsartikel (Blatt mit Schlagzeile und Spalten)
  phone: 'M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5ZM9.5 7.5h5M9.5 11h3M11 18.5h2',
  notice: 'M5 5.5h14V21H5ZM9.5 3.5h5v4h-5ZM8.5 11.5h7M8.5 14.5h7M8.5 17.5h4',
  newspaper: 'M4 4.5h16v15H4ZM7 8h10M7 11.5h4.5M7 14.5h4.5M7 17h4.5M14 11.5h3v5.5h-3Z',
  book: 'M12 7c-1.7-1.6-4.2-2.5-8-2.5V18c3.8 0 6.3.9 8 2.5 1.7-1.6 4.2-2.5 8-2.5V4.5c-3.8 0-6.3.9-8 2.5ZM12 7v13.5',
  chat:
    'M3.5 5.5A1.5 1.5 0 0 1 5 4h9a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 14 13H8.5L5 16v-3a1.5 1.5 0 0 1-1.5-1.5v-6ZM18 8.5h1.5A1.5 1.5 0 0 1 21 10v6a1.5 1.5 0 0 1-1.5 1.5H19v3l-3.5-3H11a1.5 1.5 0 0 1-1.5-1.5V15',
  headphones: 'M4.5 15v-3a7.5 7.5 0 0 1 15 0v3M4.5 14h3v6.5H6A1.5 1.5 0 0 1 4.5 19v-5ZM19.5 14h-3v6.5H18a1.5 1.5 0 0 0 1.5-1.5v-5Z',
  clipboardCheck:
    'M9 3.5h6v3H9zM8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16M9 13.5l2 2 4-4.5',
  trophy: 'M7.5 4h9v5a4.5 4.5 0 0 1-9 0V4ZM7.5 5.5H5v1a3 3 0 0 0 3 3M16.5 5.5H19v1a3 3 0 0 1-3 3M12 13.5V17M10.5 17h3l1 3.5h-5l1-3.5Z',
  // Vorspringen zu einer späteren Einheit (Lernpfad): ein Bogen mit Pfeil über drei Punkte, die man auslässt
  jump: 'M3.5 14.5C5.5 3.5 17.5 3.5 20 14M21.52 10.96L20 14L17.27 11.97M7.5 19.5h.01M12 19.5h.01M16.5 19.5h.01',
  // Einheiten im Lernpfad (Feld icon einer Einheit in lessons.json, im farbigen Kopf ihres Abschnitts). HSK 1:
  // Visitenkarte, Haus mit Tür, Ortsmarke, Schale mit Stäbchen, Uhr, Tasche, Drachen, Kamera
  card: 'M4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9A1.5 1.5 0 0 1 4.5 6ZM8.5 12a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5ZM5.8 15.5a2.8 2.8 0 0 1 5.4 0M13.5 10h4M13.5 13.5h3',
  house: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  pin: 'M12 21s6.5-5.8 6.5-11.5a6.5 6.5 0 0 0-13 0C5.5 15.2 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  bowl: 'M3.5 12h17a8.5 8.5 0 0 1-17 0ZM10 12l8-8.5M13 12l7-7.5',
  clock: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.5V12l3 2',
  bag: 'M5.5 8.5h13l-1 12h-11l-1-12ZM9 11V7.5a3 3 0 0 1 6 0V11',
  kite: 'M12 2.5 18 9l-6 8.5L6 9l6-6.5ZM6 9h12M12 2.5v15M12 17.5c-1.5 1.2 1.5 2.3 0 3.5',
  camera:
    'M4.5 7.5h3L9 5h6l1.5 2.5h3A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9a1.5 1.5 0 0 1 1.5-1.5ZM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  // Einheiten von HSK 2: U-Bahn-Wagen von vorn, Geschenk, Ball, Arzneifläschchen, Heft mit Stift, Laterne, Flugzeug,
  // Blütenzweig
  metro:
    'M7 3.5h10a2.5 2.5 0 0 1 2.5 2.5v9.5A2.5 2.5 0 0 1 17 18H7a2.5 2.5 0 0 1-2.5-2.5V6A2.5 2.5 0 0 1 7 3.5ZM4.5 11.5h15M8 14.75h.01M16 14.75h.01M8 18l-2 3M16 18l2 3M9.5 6.5h5',
  gift: 'M4 9.5h16v3.5H4zM5.5 13v7.5h13V13M12 9.5v11M12 9.5C10.5 5.5 6.5 5 7 7.75 7.4 9.6 12 9.5 12 9.5ZM12 9.5c1.5-4 5.5-4.5 5-1.75-.4 1.85-5 1.75-5 1.75Z',
  ball: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM3.5 12h17M12 3.5v17M6.2 5.8c2.8 2.8 2.8 9.6 0 12.4M17.8 5.8c-2.8 2.8-2.8 9.6 0 12.4',
  medicine:
    'M8.5 3.5h7v3h-7zM8 6.5h8A2 2 0 0 1 18 8.5v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2ZM12 10.5v6M9 13.5h6',
  notebook: 'M4 3.5h9.5A1.5 1.5 0 0 1 15 5v14.5a1.5 1.5 0 0 1-1.5 1.5H4ZM7 3.5V21M9.5 8h3M9.5 11.5h3M18 4.5h2.5V17l-1.25 3-1.25-3ZM18 7.5h2.5',
  lantern: 'M12 3v3.5M8.5 6.5h7M12 6.5c-5 0-8.5 2.4-8.5 5.5s3.5 5.5 8.5 5.5 8.5-2.4 8.5-5.5-3.5-5.5-8.5-5.5ZM10.5 6.7c-4 1.8-4 9.2 0 10.6M13.5 6.7c4 1.8 4 9.2 0 10.6M8.5 17.5h7M12 17.5v3.5M10.5 21h3',
  plane: 'M18.72 5.28 18.36 7.33 14.62 11.08 16.6 19.42 15.32 20.7 11.93 13.77 8.61 17.09 9.03 20.34 8.11 21.26 6.13 17.87 2.74 15.89 3.66 14.97 6.91 15.39 10.23 12.07 3.3 8.68 4.58 7.4 12.92 9.38 16.67 5.64Z',
  blossom:
    'M3.5 20.5C7 17.5 10.5 14 13.6 10.2M8.2 16.2c1.9.4 3.9.1 5.6-1M14.45 6.34A2 2 0 1 1 17.15 6.34 2 2 0 1 1 17.99 8.91 2 2 0 1 1 15.8 10.5 2 2 0 1 1 13.61 8.91 2 2 0 1 1 14.45 6.34ZM15.8 8.4h.01M18.5 15.5h.01',
  // Einheiten von HSK 3: Umzugskarton, Fahrrad, Aktentasche, Fieberthermometer, Melonenscheibe, Segelboot, zwei Ringe,
  // Rucksack, Mondkuchen, Medaille, Ahornblatt, Kalender
  box: 'M3.5 8 12 4l8.5 4v9L12 21l-8.5-4V8ZM3.5 8 12 12l8.5-4M12 12v9M7.75 6l8.5 4v3',
  briefcase:
    'M4 8h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8ZM9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M2.5 13h19M11 12.5v2h2v-2',
  thermometer: 'M10 14.6V5.5a2 2 0 0 1 4 0v9.1a4 4 0 1 1-4 0ZM12 10v7.5M17 6.5h2.5M17 9.5h2.5M17 12.5h2.5',
  sail: 'M11.5 3.5v13M11 4.5 4.5 15.5H11M12.5 6.5l5.5 9h-5.5M3 17.5h18l-2.5 3h-13Z',
  rings: 'M9 20.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM15 20.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM10.25 6 12 3.5 13.75 6 12 8Z',
  bike: 'M6 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM18 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM6 14.5 9.5 8.5H15.5L18 14.5M9 6.5 12 14.5H6M12 14.5 15.5 8.5M7.5 6.5h3M15.5 8.5 14.5 5.5H17',
  melon: 'M3 9.5h18a9 9 0 0 1-18 0ZM5.75 9.5a6.25 6.25 0 0 0 12.5 0M9 12.5h.01M12 14.25h.01M15 12.5h.01',
  backpack:
    'M7 10a5 5 0 0 1 10 0v9.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5ZM10 5.3V4.5a2 2 0 0 1 4 0v.8M7 11.5h10M9.5 14.5h5v4h-5ZM7 13 4.75 14v4.5L7 19.5M17 13l2.25 1v4.5L17 19.5',
  medal: 'M8 3.5 10.75 9.2M16 3.5 13.25 9.2M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM11 14.25 12.25 13v5',
  maple:
    'M12 21v-4.5M12 16.5 6.5 18l1-3.25L3.5 11.5l2-.75L4.5 6.5l3.25 1.25.75-2.5L11 8.25 12 3l1 5.25 2.5-3 .75 2.5L19.5 6.5l-1 4.25 2 .75-4 3.25 1 3.25Z',
  calendar:
    'M4.5 6h15A1.5 1.5 0 0 1 21 7.5v12a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5v-12A1.5 1.5 0 0 1 4.5 6ZM3 10.5h18M8 3.5v4M16 3.5v4M14.5 17.5l2.5-3.5M8 14h3M8 17.5h3',
  mooncake:
    'M12 3.8A2.2 2.2 0 0 1 16.1 4.9A2.2 2.2 0 0 1 19.1 7.9A2.2 2.2 0 0 1 20.2 12A2.2 2.2 0 0 1 19.1 16.1A2.2 2.2 0 0 1 16.1 19.1A2.2 2.2 0 0 1 12 20.2A2.2 2.2 0 0 1 7.9 19.1A2.2 2.2 0 0 1 4.9 16.1A2.2 2.2 0 0 1 3.8 12A2.2 2.2 0 0 1 4.9 7.9A2.2 2.2 0 0 1 7.9 4.9A2.2 2.2 0 0 1 12 3.8ZM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 10 14 12 12 14 10 12Z',
  // Einheiten von HSK 4: Zielscheibe, Koffer, Anker, Übersetzen (文/A), zwei Gläser, Herz, Schlüssel, Setzling, Mikrofon,
  // Bücherstapel, Prüfungsbogen, Maske der Peking-Oper, Reisebus, Fackel, Brief, E-Roller, Diagramm, Federball,
  // Preisschild, Langlebigkeitspfirsich
  target: 'M12 20.5a8.5 8.5 0 1 1 6-14.5M12 16a4 4 0 1 1 2.8-6.85M12 12l7.5-7.5M17 4.5h2.5V7',
  suitcase: 'M4 8h16v11.5H4ZM9 8V5.5h6V8M8 8v11.5M16 8v11.5M6.5 21v-1.5M17.5 21v-1.5',
  anchor:
    'M12 8.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM12 8.5v12M8 11.5h8M4.5 14c0 4 3.5 6.5 7.5 6.5s7.5-2.5 7.5-6.5M3 15.5 4.5 14 6 15.5M18 15.5l1.5-1.5 1.5 1.5',
  translate: 'M3.5 5.5h9M8 3.5v2M5.5 5.5c.8 3.5 3.5 6 6.5 7M10.5 5.5c-.8 3.5-3.5 6-6.5 7M13 20.5l4-10 4 10M14.5 17h5',
  cheers: 'M4.5 4h6l-1 6.5a2 2 0 0 1-4 0L4.5 4ZM7.5 12.5V19M5 19h5M13.5 4h6l-1 6.5a2 2 0 0 1-4 0L13.5 4ZM16.5 12.5V19M14 19h5',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.25 4.25 0 0 1 12 7.5 4.25 4.25 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z',
  key: 'M8 15.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 11.5h8.5M17.5 11.5v3M20.5 11.5v2.5',
  sprout: 'M12 21v-9M12 12c0-4-2.5-6.5-7.5-6.5 0 4.5 3 6.5 7.5 6.5ZM12 14.5c0-3.5 2.5-6 7-6 0 4-2.5 6-7 6ZM7 21h10',
  podcast:
    'M12 3.5a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0V6A2.5 2.5 0 0 0 12 3.5ZM7 10.5a5 5 0 0 0 10 0M12 15.5v5M9 20.5h6M4 7a9 9 0 0 0 0 7M20 7a9 9 0 0 1 0 7',
  books: 'M4 17.5h16v3H4ZM5 13.5h13v4H5ZM6.5 9.5l11-2.5.8 3.5-11 2.5ZM8 15.5h4',
  exam: 'M6 3.5h9l3.5 3.5v13.5H6ZM14.5 3.5v4h4M8.5 11.5h7M8.5 14.5h4M10 18l1.5 1.5 3-3',
  mask: 'M5 5c4.5-2 9.5-2 14 0 0 7-2.5 13-7 15-4.5-2-7-8-7-15ZM8 9.5l2.5 1M16 9.5l-2.5 1M9.5 15c1.5 1 3.5 1 5 0M12 5v5',
  bus: 'M5.5 4h13A1.5 1.5 0 0 1 20 5.5V18H4V5.5A1.5 1.5 0 0 1 5.5 4ZM4 12.5h16M4 8h16M8 18v2.5M16 18v2.5M7 15.5h.01M17 15.5h.01',
  torch: 'M9 10.5h6l-1.5 10h-3ZM12 3c-2 2-3 3.5-3 5a3 3 0 0 0 6 0c0-1.5-1-3-3-5Z',
  letter: 'M3.5 6h17v12.5h-17ZM3.5 6l8.5 7 8.5-7',
  scooter: 'M6 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM18 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 15.5h8.5L17 5.5h2.5M8.5 15.5l1-4h4',
  chart: 'M4 20.5h16M6.5 20.5v-6M11 20.5V9.5M15.5 20.5v-8M5 10l6.5-5 3.5 2.5 5-3.5',
  shuttle: 'M10 16.5h4l5-12-7 3.5-7-3.5ZM12 8v8.5M8.5 6.25 10 16.5M15.5 6.25 14 16.5M10 16.5v1a2 2 0 0 0 4 0v-1',
  tag: 'M3.5 12.5V4h8.5l8.5 8.5L12 21ZM8 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM12 12.5l3 3M10.5 15l2 2',
  peach: 'M12 18.5c-4 0-7-2.5-7-6.2 0-3.9 3.4-6.6 8-9.3.4 2.9 6 4.7 6 9.3 0 3.7-3 6.2-7 6.2ZM13 3c-2.2 3.5-2.6 9.5-1 15.5M12 18.5c-1.6 1.6-4 2.2-6.5 1.7 1.6-1.9 4-2.5 6.5-1.7ZM12 18.5c1.6 1.6 4 2.2 6.5 1.7-1.6-1.9-4-2.5-6.5-1.7Z',
  // Teeschale mit Dampf: Kultur-Karten (GrammarText.svelte), Hintergrund zum Lesen statt Lernstoff
  teacup: 'M8.5 3.5c-1 1.2 1 2.3 0 3.5M12.5 3.5c-1 1.2 1 2.3 0 3.5M4.5 10.5h12V13a6 6 0 0 1-12 0v-2.5ZM16.5 11.5h1.25a2.25 2.25 0 0 1 0 4.5H16M3 21h15',
  // Drei Bausteine: Grammatik unter „Üben“ (Regeln nachlesen und mit Sätzen aus Bausteinen üben)
  blocks: 'M3.5 13.5h7v6.5h-7zM13.5 13.5h7v6.5h-7zM8.5 4.5h7v6.5h-7z',
  // Bildschirm mit Abspielzeichen: Bereich mit echten Clips (lib/clips.ts, ruht)
  clip: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM10 9.25v5.5L14.5 12 10 9.25Z',
} as const

export type IconName = keyof typeof ICONS

export function isIconName(name: unknown): name is IconName {
  return typeof name === 'string' && Object.hasOwn(ICONS, name)
}
