# Mundskizzen für „Pinyin üben“ (content/pinyin.json, `sketches`; Anzeige: src/components/pinyin/MouthSketches.svelte).
# Zeichnet die Bilder als SVG von Hand aus Pfaden: Kopf im Schnitt (Zunge rosa, Luft hellblau), Lippen von vorn, Blatt
# vor dem Mund. Je Laut ein eigenes Bild; ein Pfeil = wenig Luft (unbehaucht), drei Pfeile = kräftiger Hauch
# (behaucht), Wellenlinie = Luft zischt durch einen Spalt; der gelbe Ring zeigt, wo die Zunge anliegt.
# Behauchte Laute (p, c, ch, q) bewegen den Hauch beim Erscheinen zweimal (Abschnitt „Hauch in Bewegung“).
# Neu schreiben: MUND_OUT=public/pinyin/mund python3 scripts/pinyin/mundskizzen.py
# Vorschau aller Bilder als HTML: MUND_PREVIEW=vorschau.html python3 scripts/pinyin/mundskizzen.py
SKIN='#f2dccb'; SKIN2='#ead0bd'; SKIN_LINE='#b08a74'
CAV='#b9878a'; CAV2='#9c6c71'; NOSE='#f0d6cd'; BONE='#fbf5ec'; BONE_LINE='#d6bda6'
VEL='#e2b4b2'; VEL_LINE='#c99594'; LIP='#dca39c'; LIP2='#c98c86'; LIP_LINE='#b77f78'
TOOTH='#fffdf9'; TOOTH_LINE='#c9bcae'; TONGUE='#eab3b5'; TONGUE2='#dd9ea3'; TONGUE_LINE='#c58a8f'
AIR='#7cc0ea'; RING='#f0c75e'; BG='#fffdf8'
def defs(i):
    return f'''<defs>
<marker id="air{i}" viewBox="0 0 12 12" refX="5" refY="6" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M2,2 L11,6 L2,10 Z" fill="{AIR}" stroke="{AIR}" stroke-width="1.5" stroke-linejoin="round"/></marker>
<clipPath id="frame{i}"><rect x="22" y="34" width="180" height="150" rx="14"/></clipPath>
<linearGradient id="fade{i}" x1="0" x2="1"><stop offset="0.75" stop-color="{BG}" stop-opacity="0"/><stop offset="0.94" stop-color="{BG}" stop-opacity="1"/></linearGradient>
<linearGradient id="fadeb{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{BG}" stop-opacity="0.85"/><stop offset="0.1" stop-color="{BG}" stop-opacity="0"/><stop offset="0.82" stop-color="{BG}" stop-opacity="0"/><stop offset="1" stop-color="{BG}" stop-opacity="0.9"/></linearGradient>
<linearGradient id="skin{i}" gradientUnits="userSpaceOnUse" x1="36" y1="0" x2="240" y2="60"><stop offset="0" stop-color="{SKIN}"/><stop offset="1" stop-color="{SKIN2}"/></linearGradient>
<radialGradient id="cav{i}" cx="0.45" cy="0.35" r="0.8"><stop offset="0" stop-color="{CAV}"/><stop offset="1" stop-color="{CAV2}"/></radialGradient>
<linearGradient id="tongue{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{TONGUE}"/><stop offset="1" stop-color="{TONGUE2}"/></linearGradient>
<linearGradient id="lip{i}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{LIP}"/><stop offset="1" stop-color="{LIP2}"/></linearGradient>
</defs>'''
# Profil: Stirn, Nase, Oberlippe, Mundspalt, Unterlippe, Kinn, Hals
HEAD=('M80,0 C72,14 67,26 65,36 C63,45 53,54 43,61 C36,66 37,73 45,74 C49,74.5 51,75.5 52,77.5 '
      'C51.6,80.5 50.2,83 49,85.2 C47.6,87.6 47.6,91.4 49.6,92.8 C51.8,93.3 53.4,93.4 55,93.4 '
      'L55,94.6 C52.4,94.7 50,95.2 48.8,97 C47.8,99 48.3,101.6 50.2,103 C52.4,105 53.2,108.6 52.2,113 '
      'C50.5,124 53.5,137 65,141.5 C85,148 105,152 119,160 L123,200 L240,200 L240,0 Z')
UPPER_LIP='M49,85.2 C47.6,87.6 47.6,91.4 49.6,92.8 C51.8,93.3 53.4,93.4 55,93.4 C56.4,92.6 56.8,90 56,88 C54.8,86.2 51.8,85 49,85.2 Z'
LOWER_LIP='M55,94.6 C52.4,94.7 50,95.2 48.8,97 C47.8,99 48.3,101.6 50.2,103 C52.8,103.2 55.8,101.5 56.5,99 C57,97 56.4,95.1 55,94.6 Z'
def base(i):
    return f'''<path d="{HEAD}" fill="url(#skin{i})"/>
<path d="M66,55 C84,48 120,46 154,51 C165,54 170,61 169,69 C150,66 122,66 98,68 C84,69 72,72 64,75 C61,68 61,59 66,55 Z" fill="{NOSE}"/>
<path d="M60,89 C78,81 106,78 134,77 C149,82 157,92 161,100 C164,92 167,82 172,77 C177,74 182,77 183,84 L185,200 L160,200 L158,150 C136,143 98,128 61,113 C58,105 57,96 60,89 Z" fill="url(#cav{i})"/>
<path d="M58,84 C62,78 72,75 86,73 C104,71 121,70 135,71 L135,77 C119,77 102,79 88,81 C75,83 67,86 62,90 C59,90 57,87 58,84 Z" fill="{BONE}" stroke="{BONE_LINE}" stroke-width="1.1" stroke-linejoin="round"/>
<path d="M135,71 C149,73 160,81 164,92 C166,99 162,103 159,98 C155,89 147,81 135,77 Z" fill="{VEL}" stroke="{VEL_LINE}" stroke-width="1" stroke-linejoin="round"/>'''
def front_parts(i):
    return f'''<path d="M56,94.8 C55.2,90 55.6,85 57.5,80 C58.6,77 59.6,75 60.8,73.5 C61.6,76.5 62.2,80 62.2,84 C62.2,88 61.2,92 59.6,95.6 C58.4,96.9 56.6,96.7 56,94.8 Z" fill="{TOOTH}" stroke="{TOOTH_LINE}" stroke-width="0.9" stroke-linejoin="round"/>
<path d="M56.2,98.6 C56.8,96.9 58.8,96.9 59.7,98.4 C61.5,102 62.3,106 62.1,110 C61.9,112.6 61.3,114.6 60.5,116.2 C59,113 57.6,109 56.8,105 C56.3,102.8 56,100.6 56.2,98.6 Z" fill="{TOOTH}" stroke="{TOOTH_LINE}" stroke-width="0.9" stroke-linejoin="round"/>
<path d="{UPPER_LIP}" fill="url(#lip{i})"/><path d="{LOWER_LIP}" fill="url(#lip{i})"/>
<path d="M49.2,88.2 C49.8,87.2 50.8,86.8 51.9,86.8" stroke="#fff" stroke-opacity="0.3" stroke-width="1" fill="none" stroke-linecap="round"/>
<path d="M49.5,99 C50,97.9 51,97.3 52.2,97.3" stroke="#fff" stroke-opacity="0.3" stroke-width="1" fill="none" stroke-linecap="round"/>
<path d="{HEAD}" fill="none" stroke="{SKIN_LINE}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>'''
def tongue(d,i):
    return f'<path d="{d}" fill="url(#tongue{i})" stroke="{TONGUE_LINE}" stroke-width="1.5" stroke-linejoin="round"/>'
def air(d,i,w=2.6):
    return f'<path d="{d}" fill="none" stroke="{AIR}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#air{i})"/>'
ring=lambda x,y:f'<circle cx="{x}" cy="{y}" r="6.5" fill="{RING}" fill-opacity="0.18" stroke="{RING}" stroke-width="2.4"/>'
n=[0]
def side(tg, extra=''):
    n[0]+=1; i=n[0]
    return (f'<svg viewBox="22 34 180 150" width="320" height="267">{defs(i)}<g clip-path="url(#frame{i})">'
            f'{base(i)}{tongue(tg,i)}{front_parts(i)}{extra.replace("{i}",str(i))}'
            f'<rect x="22" y="34" width="180" height="150" fill="url(#fade{i})"/><rect x="22" y="34" width="180" height="150" fill="url(#fadeb{i})"/></g></svg>')
def front(kind):
    n[0]+=1; i=n[0]
    g=f'''<defs><radialGradient id="fs{i}" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="{SKIN}"/><stop offset="1" stop-color="{SKIN2}"/></radialGradient>
<linearGradient id="lu{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{LIP2}"/><stop offset="1" stop-color="{LIP}"/></linearGradient>
<linearGradient id="ll{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{LIP}"/><stop offset="1" stop-color="{LIP2}"/></linearGradient>
<radialGradient id="mo{i}" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="{CAV}"/><stop offset="1" stop-color="{CAV2}"/></radialGradient></defs>'''
    face=f'<rect x="0" y="0" width="160" height="120" rx="16" fill="url(#fs{i})"/><path d="M70,14 C74,20 86,20 90,14" stroke="{SKIN_LINE}" stroke-opacity="0.45" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    if kind=='i':
        m=(f'<path d="M30,61 C46,55 62,53.5 72,55 C76,54 84,54 88,55 C98,53.5 114,55 130,61 C112,62 96,61.5 80,61.5 C64,61.5 48,62 30,61 Z" fill="url(#lu{i})"/>'
           f'<path d="M30,61 C48,62 64,62 80,62 C96,62 112,62 130,61 C114,69 98,71.5 80,71.5 C62,71.5 46,69 30,61 Z" fill="url(#ll{i})"/>'
           f'<path d="M38,61.5 C56,57.5 104,57.5 122,61.5 C104,65 56,65 38,61.5 Z" fill="url(#mo{i})"/>'
           f'<path d="M48,59.4 C64,58.2 96,58.2 112,59.4 C110,61.2 106,61.8 100,61.8 L60,61.8 C54,61.8 50,61.2 48,59.4 Z" fill="{TOOTH}"/>'
           f'<path d="M60,67 C68,68.4 92,68.4 100,67" stroke="#fff" stroke-opacity="0.35" stroke-width="2" fill="none" stroke-linecap="round"/>'
           f'<path d="M30,61 C28,60 27,61.5 28.5,62.5 M130,61 C132,60 133,61.5 131.5,62.5" stroke="{LIP_LINE}" stroke-width="1.2" fill="none" stroke-linecap="round"/>')
    else:
        m=(f'<ellipse cx="80" cy="63" rx="23" ry="21" fill="{SKIN2}" opacity="0.6"/>'
           f'<path d="M80,45 C94,45 99,54 99,63 C99,73 93,81 80,81 C67,81 61,73 61,63 C61,54 66,45 80,45 Z" fill="url(#ll{i})"/>'
           f'<path d="M80,45 C94,45 99,54 99,63 C93,59 87,57.5 80,57.5 C73,57.5 67,59 61,63 C61,54 66,45 80,45 Z" fill="url(#lu{i})"/>'
           f'<ellipse cx="80" cy="63.5" rx="10" ry="8" fill="url(#mo{i})"/>'
           + ''.join(f'<path d="M{80+dx},{y0} C{80+dx*1.05},{y0+dy} {80+dx*1.1},{y0+dy*1.6} {80+dx*1.12},{y0+dy*2}" stroke="{LIP_LINE}" stroke-opacity="0.45" stroke-width="1" fill="none" stroke-linecap="round"/>'
                     for dx,y0,dy in ((-11,48.5,2),(-4,46.5,2),(4,46.5,2),(11,48.5,2),(-11,78,-2),(-4,80,-2),(4,80,-2),(11,78,-2)))
           + f'<path d="M71,74.5 C75,76.5 85,76.5 89,74.5" stroke="#fff" stroke-opacity="0.35" stroke-width="2" fill="none" stroke-linecap="round"/>')
    return f'<svg viewBox="0 0 160 120" width="150" height="112">{g}{face}{m}</svg>'
# ---- Hauch in Bewegung (p, c, ch, q) ----
# Behauchte Laute zeigen den Hauch zweimal als Stoß aus dem Mund (bei p weht er das Blatt weg), dann bleibt das Bild in
# der ruhenden Lage stehen, die es ohne Bewegung auch hat. Kein Dauer-Loop: Die Bewegung läuft beim Erscheinen des Bildes
# (Etappe, Rückmeldung) und beim Öffnen im großen Fenster je einmal. SMIL statt CSS, weil iOS-Safari den Pfad `d` nur so
# zwischen zwei Formen bewegt; bei „Bewegung reduzieren“ zeigt die Datei nur das ruhende Bild.
PUFF_DUR=3.2
PAPER_STRAIGHT='M12,50 C12,72 12.5,96 12.5,120 L9.5,120 C9.5,96 9,72 9,50 Z'
PAPER_SWUNG='M12,50 C10,64 4,78 -10,88 L-12,84 C1,75 7,62 9,50 Z'
PAPER_TIMES='0;0.14;0.3;0.42;0.6;0.7;0.86;1'
# Luft: unsichtbar am Mund, schiebt sich hinaus und verweht, beim zweiten Mal bleibt sie in der ruhenden Lage stehen
GUST_TIMES='0;0.08;0.12;0.3;0.42;0.56;0.6;0.76;1'
MOTION_STYLE='<style>.st{display:none}@media (prefers-reduced-motion: reduce){.mv{display:none}.st{display:inline}}</style>'
def splines(times):
    return ';'.join(['0.4 0 0.3 1'] * (len(times.split(';')) - 1))
def moving(still, moved):
    """ruhendes Bild für „Bewegung reduzieren“, sonst das bewegte"""
    return f'<g class="st">{still}</g><g class="mv">{moved}</g>'
def gust(inner, start, end):
    """Luftpfeile als Stoß: von `start` (am Mund, Verschiebung in x) nach `end`, zweimal, dann ruhend bei 0"""
    tx=f'{start} 0;{start} 0;{start*0.8:g} 0;{end*0.25:g} 0;{end} 0;{start} 0;{start*0.8:g} 0;0 0;0 0'
    op='0;0;1;1;0;0;1;1;1'
    return (f'<g opacity="1">{inner}'
            f'<animateTransform attributeName="transform" type="translate" dur="{PUFF_DUR}s" fill="freeze" keyTimes="{GUST_TIMES}" values="{tx}"/>'
            f'<animate attributeName="opacity" dur="{PUFF_DUR}s" fill="freeze" keyTimes="{GUST_TIMES}" values="{op}"/></g>')
def puff(p):
    n[0]+=1; i=n[0]
    face=(f'<path d="{HEAD}" fill="url(#skin{i})"/><path d="{UPPER_LIP}" fill="url(#lip{i})"/>'
          f'<path d="{LOWER_LIP.replace("C55,94.6","C55,94.6")}" fill="url(#lip{i})"/>'
          f'<path d="{HEAD}" fill="none" stroke="{SKIN_LINE}" stroke-width="1.6" stroke-linejoin="round"/>')
    if p:
        # p: Der Hauch kommt zweimal aus dem Mund und weht das Blatt weg, dann bleibt das Bild so stehen (moving)
        still=(f'<path d="{PAPER_SWUNG}" fill="#fbf7ef" stroke="#c9bba8" stroke-width="1.2" stroke-linejoin="round"/>')
        moved=(f'<path d="{PAPER_SWUNG}" fill="#fbf7ef" stroke="#c9bba8" stroke-width="1.2" stroke-linejoin="round">'
               f'<animate attributeName="d" dur="{PUFF_DUR}s" fill="freeze" calcMode="spline" keyTimes="{PAPER_TIMES}" keySplines="{splines(PAPER_TIMES)}" '
               f'values="{PAPER_STRAIGHT};{PAPER_STRAIGHT};{PAPER_SWUNG};{PAPER_SWUNG};{PAPER_STRAIGHT};{PAPER_STRAIGHT};{PAPER_SWUNG};{PAPER_SWUNG}"/></path>')
        a=''.join(air(f'M38,{y} C34,{y-2.5} 31,{y+2.5} 27,{y} C24,{y-2} 21,{y+1.5} 17,{y}', i, 2.2) for y in (88,95,102))
        return (f'<svg viewBox="-30 30 130 120" width="150" height="138">{defs(i)}{MOTION_STYLE}<clipPath id="pc{i}"><rect x="-30" y="30" width="126" height="120"/></clipPath><g clip-path="url(#pc{i})">{face}</g>'
                f'{moving(still, moved)}<circle cx="10.5" cy="49" r="2.6" fill="#9a8a76"/>{moving(a, gust(a, 10, -8))}'
                f'<rect x="-30" y="30" width="130" height="120" fill="url(#fade{i})"/><rect x="-30" y="30" width="130" height="120" fill="url(#fadeb{i})"/></svg>')
    else:
        paper=(f'<path d="M12,50 C12,72 12.5,96 12.5,120 L9.5,120 C9.5,96 9,72 9,50 Z" fill="#fbf7ef" stroke="#c9bba8" stroke-width="1.2" stroke-linejoin="round"/>'); a=''
    return (f'<svg viewBox="-30 30 130 120" width="150" height="138">{defs(i)}<clipPath id="pc{i}"><rect x="-30" y="30" width="126" height="120"/></clipPath><g clip-path="url(#pc{i})">{face}</g>{paper}'
            f'<circle cx="10.5" cy="49" r="2.6" fill="#9a8a76"/>{a}<rect x="-30" y="30" width="130" height="120" fill="url(#fade{i})"/><rect x="-30" y="30" width="130" height="120" fill="url(#fadeb{i})"/></svg>')

# ---- Entwurf 5: je Laut ein eigenes Bild, Zunge deutlich verschieden, Luftstärke als Pfeile ----
TEXT='#2a2420'; MUTED='#7a6f66'; RED='#b8432f'
LIPS_X=46
def puffs(count, i):
    # Luft vor dem Mund: 1 Pfeil = wenig Luft (unbehaucht), 3 Pfeile = kräftiger Hauch (behaucht)
    ys = (93.8,) if count == 1 else (88.5, 93.8, 99.1)
    w = 2.6
    length = 13 if count == 1 else 15
    return ''.join(air(f'M{LIPS_X-1},{y} C{LIPS_X-1-length*0.3},{y-1.6} {LIPS_X-1-length*0.6},{y+1.6} {LIPS_X-1-length},{y}', i, w) for y in ys)
def hiss(path, i):
    return air(path, i, 2.2)
def label(x, y, t, anchor='start'):
    return f'<text x="{x}" y="{y}" font-family="system-ui, sans-serif" font-size="6.4" font-weight="650" fill="{TEXT}" text-anchor="{anchor}">{t}</text>'
def lead(x1,y1,x2,y2):
    return f'<path d="M{x1},{y1} L{x2},{y2}" stroke="{TEXT}" stroke-width="0.7" opacity="0.7"/>'
def shift(d, dy):
    # Zungenoberseite für den Spalt nach unten schieben (nur y-Werte über der Grenze)
    import re
    out=[]
    for tok in re.findall(r'[A-Za-z]|-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?', d):
        if ',' in tok:
            x,y=map(float,tok.split(','))
            if y < 112: y += dy
            out.append(f'{x:g},{y:g}')
        else: out.append(tok)
    return ' '.join(out)

# z c s: Spitze vorn an den oberen Zähnen und am Zahndamm
T_ZCS='M62,113 C59.4,108 59,103 59.8,99 C60.4,95.6 61.4,92.4 63.2,89.8 C64.8,87.8 67,86.4 68.8,86.2 C71,87.6 73.4,91.6 78,95.4 C88,99.4 108,100 126,101.4 C142,103.6 153,110 156.4,122 C158.4,132 158.4,142 158,150 C136,143 98,128 62,113 Z'
# zh ch sh: Spitze hochgebogen hinter dem Zahndamm, darunter Platz
T_ZH='M70,121 C67.5,113 68,106 70.5,101 C72,97 72.6,92 73.4,88 C74.2,84.6 76,82.6 78.4,82.1 C80.6,82.1 81.4,84.4 81.2,86.8 C81,90 81.6,94 85,97 C94,101 112,101.4 128,102.6 C144,104.6 154,112 157,124 C158.6,134 158.4,144 158,150 C138,144 104,136 70,121 Z'
# j q x: Spitze unten hinter den unteren Zähnen, Zungenrücken hoch an den harten Gaumen
T_JQX='M62,112 C59.6,109 59.2,105.6 60.4,102.6 C61.8,99.4 63.6,96 66.4,92.4 C69.6,88 74,84 80,82 C88,80.2 98,78.9 106,79.1 C114,80 120,84 126,90 C134,97 146,102 152,110 C157,118 158.4,136 158,150 C136,143 98,128 62,112 Z'
GAP=4
panels = {
  'z':  (T_ZCS, 'contact', 1, (66.5,87)),
  'c':  (T_ZCS, 'contact', 3, (66.5,87)),
  's':  (shift(T_ZCS,GAP), 'gap', 0, (66.5,88.6)),
  'zh': (T_ZH, 'contact', 1, (78.5,82)),
  'ch': (T_ZH, 'contact', 3, (78.5,82)),
  'sh': (shift(T_ZH,GAP), 'gap', 0, (78.5,84)),
  'j':  (T_JQX, 'contact', 1, (90,80.4)),
  'q':  (T_JQX, 'contact', 3, (90,80.4)),
  'x':  (shift(T_JQX,GAP), 'gap', 0, (90,82.4)),
}
HISS = {
  's':  'M112,96 C104,94 98,97 90,95 C82,93 76,89.6 70,88.4 C66,88.2 63,90.4 60.5,92.8 C56,94.2 48,94 36,94',
  'sh': 'M124,98 C114,96 106,99 98,97 C92,95 87,89 83,85.4 C80.6,84 77,84 73.5,85.4 C69,87.6 64,91.6 59,93.6 C53,94.4 46,94 36,94',
  'x':  'M128,86 C122,84 116,82.6 110,81.6 C102,81 94,82 88,82.7 C83,83.4 78,84.6 73,87.4 C68,90.6 63,93.2 58,93.8 C52,94.2 46,94 36,94',
}
NOTES = {'contact': {1: 'liegt an · wenig Luft', 3: 'liegt an · kräftiger Hauch'}, 'gap': {0: 'Spalt · Luft zischt'}}
def panel(name):
    n[0]+=1; i=n[0]
    tg, kind, arrows, (rx,ry) = panels[name]
    extra = ring(rx,ry)
    if kind=='contact' and arrows==3: extra += moving(puffs(3, i), gust(puffs(3, i), 6, -12))
    else: extra += puffs(arrows, i) if kind=='contact' else hiss(HISS[name], i)
    return (f'<svg viewBox="22 34 180 150" width="320" height="267">{defs(i)}{MOTION_STYLE if arrows==3 else ""}<g clip-path="url(#frame{i})">'
            f'{base(i)}{tongue(tg,i)}{front_parts(i)}{extra}'
            f'<rect x="22" y="34" width="180" height="150" fill="url(#fade{i})"/><rect x="22" y="34" width="180" height="150" fill="url(#fadeb{i})"/></g></svg>')
W,H,G=180,150,10
def labeled(name, x=0):
    # ein Laut: Bild, darunter der Laut und kurz, was Zunge und Luft tun
    import re
    tg, kind, arrows, _ = panels[name]
    svg=re.sub(r' width="\d+" height="\d+"', f' x="{x}" y="0" width="{W}" height="{H}"', panel(name), count=1)
    return (svg + f'<text x="{x+W/2}" y="{H+22}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="750" fill="{RED}">{name}</text>'
            f'<text x="{x+W/2}" y="{H+40}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" fill="{MUTED}">{NOTES[kind][arrows]}</text>')
def single(name):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H+48}">{labeled(name)}</svg>'
def strip(names):
    # drei Laute nebeneinander, nur für die Vorschau; die App zeigt jeden Laut als eigenes Bild (single)
    w=len(names)*W+(len(names)-1)*G
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {H+48}">{"".join(labeled(nm, k*(W+G)) for k,nm in enumerate(names))}</svg>'
STRIPS = {'zcs': ['z','c','s'], 'zh': ['zh','ch','sh'], 'jqx': ['j','q','x']}

zcs = strip(['z','c','s'])
zh = strip(['zh','ch','sh'])
jqx = strip(['j','q','x'])

import os, re
iue = None; bp = None
def pair(a, b, la, lb, vb_w, vb_h):
    def place(svg, x):
        return re.sub(r' width="\d+" height="\d+"', f' x="{x}" y="0" width="{vb_w}" height="{vb_h}"', svg, count=1)
    w = vb_w * 2 + 16; h = vb_h + 30
    lab = lambda x, t: f'<text x="{x + vb_w/2}" y="{vb_h + 24}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="{RED}">{t}</text>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{place(a, 0)}{place(b, vb_w + 16)}{lab(0, la)}{lab(vb_w + 16, lb)}</svg>'
iue = pair(front('i'), front('u'), 'i', 'ü', 160, 120)
bp = pair(puff(False), puff(True), 'b', 'p', 150, 138)
FILES = {'bp': bp, 'iue': iue}
out = os.environ.get('MUND_OUT')
if out:
    for k, v in FILES.items():
        open(os.path.join(out, f'{k}.svg'), 'w').write(v + '\n')
    # einzelne Laute der Streifen: <id>-1.svg, <id>-2.svg, <id>-3.svg
    for k, names in STRIPS.items():
        for j, nm in enumerate(names, 1):
            open(os.path.join(out, f'{k}-{j}.svg'), 'w').write(single(nm) + '\n')
prev = os.environ.get('MUND_PREVIEW')
if prev:
    cards = [('j q x', jqx), ('zh ch sh', zh), ('z c s', zcs), ('i und ü', iue), ('b und p', bp)]
    html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;background:#f4ede3;font-family:Inter,system-ui,sans-serif;color:#2a2420;padding:28px;width:1130px}h1{font-size:22px;margin:0 0 4px}.sub{color:#7a6f66;margin:0 0 18px;font-size:14px}.card{background:#fffdf8;border:1px solid #e3d9cb;border-radius:18px;padding:16px 18px;margin-bottom:16px}.card h2{margin:0 0 8px;font-size:20px;color:#b8432f}.card img{display:block;width:100%;max-height:330px;object-fit:contain}.row{display:grid;grid-template-columns:1fr 1fr;gap:16px}.legend{display:flex;gap:18px;font-size:13px;color:#7a6f66;margin:0 0 16px}</style></head><body>'
    html += '<h1>Mundskizzen für „Pinyin üben“ (Entwurf 5)</h1><p class="sub">Je Laut ein Bild. Gelber Ring: wo die Zunge anliegt oder der Spalt ist. Ein Pfeil: wenig Luft, drei Pfeile: kräftiger Hauch, Wellenlinie: Luft zischt durch den Spalt.</p>'
    import base64
    def img(svg): return '<img src="data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode() + '">'
    for t, svg in cards[:3]:
        html += f'<div class="card"><h2>{t}</h2>{img(svg)}</div>'
    html += '<div class="row">' + ''.join(f'<div class="card"><h2>{t}</h2>{img(svg)}</div>' for t, svg in cards[3:]) + '</div></body></html>'
    open(prev, 'w').write(html)
