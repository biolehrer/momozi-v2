// Landschaften der HSK-5-Rollen 1–8 (Januar bis April von Lenas viertem Jahr), gezeichnet mit dem Werkzeugkasten aus
// ink.ts und den Häuserreihen aus scenery-hsk4.ts; Liste, Zusammenführung und Regeln in scenery-hsk5.ts.

import {
  add,
  archBridge,
  archMirror,
  archRail,
  bareTree,
  bareWillow,
  barePoplar,
  bicycle,
  crestAt,
  between,
  circle,
  cloudStroke,
  coatPerson,
  type Ctx,
  type InkClass,
  type InkShape,
  f,
  festiveDoor,
  figure,
  firecrackers,
  firework,
  flakes,
  hangLantern,
  hiker,
  hutongHouse,
  hills,
  lanternString,
  lowOrder,
  lowSpots,
  mist,
  mountains,
  nest,
  pagoda,
  pavilion,
  person,
  pine,
  rect,
  roof,
  sky,
  steam,
  tower,
  traveller,
  tree,
  youngTree,
} from './ink'
import { drawTown, edgeTrees, house, type MiniKit, newTown, pick, type Town } from './scenery-hsk4'

export const SCENES_HSK5_1 = ['bahnhof', 'wohnheim', 'hofhaus', 'tierlaternen', 'aprikosen', 'baugeruest', 'loewentanz', 'flieder'] as const
type Scene = (typeof SCENES_HSK5_1)[number]

/** Vorzeichnung: nur Himmel, Berge, Nebel, Hügel und Boden */
function sketch(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 100)
  mountains(c, 'far', 'sanft', { base: 0.46, top: 0.2, vary: 0.08, wide: [1, 1.6], gap: [-0.2, 0.4], shoulders: 2 })
  mist(c, 0.42, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
}

/** Bahnhofshalle mit zwei Uhrtürmen (北京站): Flügel mit hohen Fenstern, Mittelhalle mit flacher Wölbung und
 * Glasfront, Uhrtürme mit doppeltem Pavillondach aus gelben Ziegeln, kleine Ecktürme an den Flügelenden. Boden bei y */
function station(c: Ctx, cx: number, y: number, w: number) {
  const { H, r, out } = c
  const t = newTown()
  const hw = H * 0.1
  const cw = w * 0.26
  const tw = H * 0.055
  let snow = ''
  let gold = ''
  let clock = ''
  let hands = ''
  // Flügel links und rechts der Mittelhalle, außen etwas niedriger
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? cx - w / 2 : cx + cw / 2 + tw
    const ww = w / 2 - cw / 2 - tw
    const inner = side < 0 ? x0 + ww * 0.3 : x0
    house(t, inner, y, ww * 0.7, hw, H, r, 'hoch', 'flach', false, 0.1)
    const outer = side < 0 ? x0 : x0 + ww * 0.7
    house(t, outer, y, ww * 0.3, hw * 0.86, H, r, 'hoch', 'flach', false, 0.1)
    snow += rect(inner - 1, y - hw - H * 0.008, ww * 0.7 + 2, H * 0.005) + rect(outer - 1, y - hw * 0.86 - H * 0.008, ww * 0.3 + 2, H * 0.005)
    // Eckturm am Flügelende: Würfel mit Pavillondach
    const ex = side < 0 ? x0 + ww * 0.15 : x0 + ww * 0.85
    const eh = hw * 0.86
    t.body += rect(ex - H * 0.025, y - eh - H * 0.035, H * 0.05, H * 0.035)
    gold += roof(ex, y - eh - H * 0.033, H * 0.075, H * 0.03)
    snow += `M${f(ex - H * 0.022)} ${f(y - eh - H * 0.058)} H${f(ex + H * 0.022)} l${f(-H * 0.006)} ${f(-H * 0.004)} H${f(ex - H * 0.016)} Z`
  }
  // Mittelhalle: flache Wölbung, große Glasfront mit Sprossen, rotes Schriftband darüber
  const hc = H * 0.15
  t.body += rect(cx - cw / 2, y - hc, cw, hc)
  t.body += `M${f(cx - cw / 2 - H * 0.006)} ${f(y - hc)} Q${f(cx)} ${f(y - hc - H * 0.06)} ${f(cx + cw / 2 + H * 0.006)} ${f(y - hc)} Z`
  snow += `M${f(cx - cw * 0.4)} ${f(y - hc - H * 0.022)} Q${f(cx)} ${f(y - hc - H * 0.066)} ${f(cx + cw * 0.4)} ${f(y - hc - H * 0.022)} Q${f(cx)} ${f(y - hc - H * 0.052)} ${f(cx - cw * 0.4)} ${f(y - hc - H * 0.022)} Z`
  t.lit += rect(cx - cw * 0.36, y - hc * 0.78, cw * 0.72, hc * 0.7)
  for (let k = 1; k < 6; k++) t.trim += rect(cx - cw * 0.36 + (k * cw * 0.72) / 6 - 0.5, y - hc * 0.78, 1, hc * 0.7)
  t.trim += rect(cx - cw * 0.36, y - hc * 0.5, cw * 0.72, 1)
  t.red += rect(cx - cw * 0.22, y - hc * 0.94, cw * 0.44, hc * 0.12)
  // Vordach am Eingang mit roten Laternen, die am Balken hängen
  t.roof += rect(cx - cw * 0.46, y - hc * 0.82, cw * 0.92, H * 0.008)
  let lred = ''
  let lgold = ''
  for (let k = 0; k < 4; k++) {
    const l = hangLantern(cx - cw * 0.33 + (k * cw * 0.66) / 3, y - hc * 0.82 + H * 0.008, H * 0.034)
    lred += l.red
    lgold += l.gold
  }
  // zwei Uhrtürme neben der Halle: Schaft, Uhr, Laterne mit zwei Dächern und Spitze
  for (const side of [-1, 1]) {
    const tx = cx + side * (cw / 2 + tw / 2)
    const th = H * 0.25
    t.body += rect(tx - tw / 2, y - th, tw, th)
    t.trim += rect(tx - tw / 2 - H * 0.004, y - th, tw + H * 0.008, H * 0.006)
    clock += circle(tx, y - th + H * 0.03, tw * 0.3)
    hands += `M${f(tx)} ${f(y - th + H * 0.03)} v${f(-tw * 0.2)} M${f(tx)} ${f(y - th + H * 0.03)} l${f(tw * 0.14)} ${f(tw * 0.06)}`
    t.win += rect(tx - tw * 0.12, y - th * 0.7, tw * 0.24, th * 0.5)
    // Laterne auf dem Turm
    t.body += rect(tx - tw * 0.36, y - th - H * 0.04, tw * 0.72, H * 0.04)
    gold += roof(tx, y - th - H * 0.038, tw * 1.35, H * 0.035) + roof(tx, y - th - H * 0.075, tw * 0.95, H * 0.03)
    t.body += rect(tx - tw * 0.26, y - th - H * 0.072, tw * 0.52, H * 0.012)
    gold += `M${f(tx - 1.6)} ${f(y - th - H * 0.103)} L${f(tx)} ${f(y - th - H * 0.125)} L${f(tx + 1.6)} ${f(y - th - H * 0.103)} Z`
    snow += rect(tx - tw * 0.42, y - th - H * 0.072, tw * 0.84, H * 0.004) + rect(tx - tw * 0.3, y - th - H * 0.104, tw * 0.6, H * 0.004)
  }
  drawTown(c, t)
  add(out, 'glow', gold)
  add(out, 'snow', snow)
  add(out, 'wall', clock)
  add(out, 'ink', hands)
  add(out, 'accent', lred)
  add(out, 'glow', lgold)
}

/** kahler Straßenbaum, an dessen Ästen kleine rote Laternen hängen (vor dem Frühlingsfest an den großen Straßen) */
function lanternTree(x: number, y: number, h: number, r: () => number): { wood: string; red: string; gold: string } {
  let wood = `M${f(x)} ${f(y)} L${f(x + h * 0.02)} ${f(y - h * 0.55)}`
  let red = ''
  let gold = ''
  const top = { x: x + h * 0.02, y: y - h * 0.55 }
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * 0.42 + (r() - 0.5) * 0.2
    const len = h * (0.32 + r() * 0.16) * (k === 2 ? 1.2 : 1)
    const sy = top.y + (k === 2 ? 0 : h * 0.08 * Math.abs(k - 2))
    const ex = top.x + Math.cos(a) * len
    const ey = sy + Math.sin(a) * len
    wood += ` M${f(top.x)} ${f(sy)} Q${f(top.x + Math.cos(a) * len * 0.5)} ${f(sy + Math.sin(a) * len * 0.4)} ${f(ex)} ${f(ey)}`
    // eine Laterne hängt am Ast, knapp innerhalb der Spitze
    if (k !== 2) {
      const lx = top.x + Math.cos(a) * len * 0.72
      const ly = sy + Math.sin(a) * len * 0.66
      const l = hangLantern(lx, ly, h * 0.11)
      red += l.red
      gold += l.gold
    }
  }
  return { wood, red, gold }
}

/** große gestreifte Reisetasche (蛇皮袋) auf der Schulter oder am Boden */
function stripedBag(x: number, y: number, s: number): { bag: string; stripes: string } {
  const bag = `M${f(x - s * 0.22)} ${f(y)} Q${f(x - s * 0.26)} ${f(y - s * 0.32)} ${f(x - s * 0.12)} ${f(y - s * 0.36)} H${f(x + s * 0.12)} Q${f(x + s * 0.26)} ${f(y - s * 0.32)} ${f(x + s * 0.22)} ${f(y)} Z`
  const stripes = rect(x - s * 0.22, y - s * 0.24, s * 0.44, s * 0.04) + rect(x - s * 0.22, y - s * 0.12, s * 0.44, s * 0.04)
  return { bag, stripes }
}

/**
 * HSK 5, Wiedersehen mit Xinyi: Januar am Pekinger Hauptbahnhof mit den zwei Uhrtürmen, Schnee auf den gelben Dächern,
 * die Reisewelle vor dem Frühlingsfest (春运) hat begonnen, an den Bäumen der Straße hängen rote Laternen. Links und
 * rechts Hotels und Wohnhäuser. Unten Reisende mit Koffern und gestreiften Taschen, Freunde mit Blumen zum Empfang
 */
function bahnhof(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, null, 0.06)
  for (let x = 80 + r() * 160; x < W - 80; x += 300 + r() * 260) add(out, 'cloud', cloudStroke(x, H * (0.04 + r() * 0.1), 80 + r() * 70))
  add(out, 'flake', flakes(r, 0, W, H * 0.02, H * 0.4, 0.45))
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // blasse Stadt dahinter: Hochhausriegel verschiedener Höhe
  const back = newTown()
  for (let x = -20 + r() * 30; x < W + 20; x += H * (0.12 + r() * 0.12)) {
    const w = H * (0.07 + r() * 0.08)
    house(back, x, y0 - H * 0.04, w, H * (0.12 + r() * 0.14), H, r, pick(r, ['raster', 'band', 'hoch', 'balkon'] as const), pick(r, ['flach', 'haus', 'staffel', 'turm', 'schild'] as const), false, 0)
  }
  add(out, 'far', back.body)
  add(out, 'far2', back.win + back.trim + back.roof + back.leaf)
  // der Bahnhof; links und rechts Hotels und Wohnhäuser, in den Lücken Bäume mit roten Laternen fürs Fest
  const sx = between(c, Math.max(W * 0.3, H * 1.2))
  const SW = H * 2.2
  const blocked = (x: number, w: number) => x + w > sx - SW / 2 - H * 0.06 && x < sx + SW / 2 + H * 0.06
  const t = newTown()
  let wood = ''
  let nests = ''
  let snow = ''
  let lred = ''
  let lgold = ''
  let tk = 0
  let grp = Math.floor(r() * 2)
  let lk = Math.floor(r() * LANE_MIX.length)
  for (let x = -H * 0.1 + r() * 30; x < W + 20;) {
    if (blocked(x, H * 0.12)) {
      x = sx + SW / 2 + H * 0.07
      continue
    }
    const n = 1 + Math.floor(r() * 3)
    if (grp++ % 2 === 1) {
      // alte Hofhäuser mit Schnee auf den Ziegeldächern
      for (let k = 0; k < n + 1; k++) {
        const kind = LANE_MIX[lk++ % LANE_MIX.length]
        const w = laneWidth(H, kind, r)
        if (blocked(x, w)) break
        laneHouse(c, x, y0, w, kind, true, true)
        x += w + H * 0.01
      }
    } else
      for (let k = 0; k < n && !blocked(x, H * 0.14); k++) {
        const w = H * (0.09 + r() * 0.12)
        const h = H * (0.1 + r() * 0.12)
        house(t, x, y0, w, h, H, r, pick(r, ['raster', 'balkon', 'paar', 'band', 'treppe'] as const), pick(r, ['flach', 'haus', 'staffel', 'schild', 'ziegel'] as const), r() < 0.5, 0.14)
        snow += rect(x - 1, y0 - h - H * 0.006, w + 2, H * 0.005)
        x += w + (r() < 0.4 ? H * 0.012 : 1)
      }
    const gap = H * (0.14 + r() * 0.22)
    const nt = gap > H * 0.24 ? 2 : 1
    for (let q = 0; q < nt; q++) {
      const tx = x + (gap * (q + 1)) / (nt + 1)
      if (blocked(tx - H * 0.05, H * 0.1)) continue
      if (tk++ % 3 === 2) {
        const p = barePoplar(tx, y0 + H * 0.01, H * (0.16 + r() * 0.08), r)
        wood += p.wood
        if (r() < 0.6) nests += nest(p.nest.x, p.nest.y, H * 0.012).ball
      } else {
        const lt = lanternTree(tx, y0 + H * 0.01, H * (0.13 + r() * 0.05), r)
        wood += lt.wood
        lred += lt.red
        lgold += lt.gold
      }
    }
    x += gap
  }
  add(out, 'ink', wood)
  add(out, 'inkfill', nests)
  add(out, 'accent', lred)
  add(out, 'glow', lgold)
  drawTown(c, t)
  add(out, 'snow', snow)
  station({ ...c, H: H * 1.3 }, sx, y0, SW)
  mist(c, 0.44, 0.2)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  add(out, 'snow', `M-20 ${f(H * 0.945)} Q${f(W * 0.25)} ${f(H * 0.938)} ${f(W * 0.5)} ${f(H * 0.945)} T${f(W + 20)} ${f(H * 0.945)} V${f(H * 0.953)} H-20 Z`)
  // unten: Reisende auf dem Weg nach Hause, Abholer mit Blumen, ein Taxi, eine Kofferpause
  lowSpots(c, 150 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [0, 1, 3])
    if (k === 0) {
      // Reisende mit Rollkoffer
      for (const [dx, s] of [
        [-0.05, 0.12],
        [0.05, 0.1],
      ]) {
        const tr = traveller(x + H * dx, H * 0.975, H * s, 1)
        add(out, 'ink', tr.body)
        add(out, 'inkfill', tr.head)
        add(out, 'accent', tr.case)
      }
    } else if (k === 1) {
      // Wanderarbeiter mit der großen gestreiften Tasche auf dem Rücken, eine zweite am Boden
      const hand = person(c, x, H * 0.12, -1, 'trag')
      const b = stripedBag(hand.x + H * 0.02, hand.y + H * 0.01, H * 0.1)
      const b2 = stripedBag(x + H * 0.07, H * 0.975, H * 0.09)
      add(out, 'wall', b.bag + b2.bag)
      add(out, 'accent', b.stripes + b2.stripes)
    } else if (k === 2) {
      // Wiedersehen: zwei umarmen sich, Lena hält den Blumenstrauß
      add(out, 'ink', figure(x - H * 0.02, H * 0.975, H * 0.12, 1, 'steh').body + figure(x + H * 0.02, H * 0.975, H * 0.115, -1, 'steh').body)
      add(out, 'inkfill', circle(x - H * 0.012, H * 0.975 - H * 0.12 * 1.04, H * 0.013) + circle(x + H * 0.012, H * 0.975 - H * 0.115 * 1.04, H * 0.013))
      add(out, 'ink', `M${f(x - H * 0.02)} ${f(H * 0.9)} Q${f(x)} ${f(H * 0.88)} ${f(x + H * 0.02)} ${f(H * 0.9)}`)
      const hand = coatPerson(c, x + H * 0.09, H * 0.11, -1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.012)} ${f(-H * 0.03)}`)
      add(out, 'blossom', circle(hand.x - H * 0.016, hand.y - H * 0.036, H * 0.01) + circle(hand.x - H * 0.004, hand.y - H * 0.042, H * 0.009))
      add(out, 'accent', circle(hand.x - H * 0.01, hand.y - H * 0.03, H * 0.009))
      add(out, 'roof', `M${f(hand.x - H * 0.022)} ${f(hand.y - H * 0.028)} L${f(hand.x - H * 0.01)} ${f(hand.y)} L${f(hand.x + H * 0.004)} ${f(hand.y - H * 0.028)} Z`)
    } else if (k === 3) {
      // Taxi mit gelbem Dach wartet, Fahrer lädt einen Koffer ein
      const tx = x - H * 0.09
      add(out, 'roof', `M${f(tx)} ${f(H * 0.97)} V${f(H * 0.935)} L${f(tx + H * 0.04)} ${f(H * 0.935)} L${f(tx + H * 0.055)} ${f(H * 0.912)} H${f(tx + H * 0.115)} L${f(tx + H * 0.13)} ${f(H * 0.935)} H${f(tx + H * 0.165)} V${f(H * 0.97)} Z`)
      add(out, 'glow', rect(tx, H * 0.945, H * 0.165, H * 0.01) + rect(tx + H * 0.075, H * 0.902, H * 0.02, H * 0.008))
      add(out, 'wall', rect(tx + H * 0.06, H * 0.917, H * 0.022, H * 0.016) + rect(tx + H * 0.088, H * 0.917, H * 0.022, H * 0.016))
      add(out, 'inkfill', circle(tx + H * 0.035, H * 0.97, H * 0.012) + circle(tx + H * 0.13, H * 0.97, H * 0.012))
      const hand = person(c, x + H * 0.11, H * 0.11, -1, 'trag')
      add(out, 'accent', rect(hand.x - H * 0.03, hand.y - H * 0.01, H * 0.03, H * 0.04))
    } else {
      // Pause auf dem Koffer, heißer Tee aus der Thermoskanne
      add(out, 'accent', rect(x - H * 0.03, H * 0.93, H * 0.05, H * 0.045))
      person(c, x - H * 0.005, H * 0.11, 1, 'sitz', H * 0.93)
      add(out, 'roof', rect(x + H * 0.05, H * 0.935, H * 0.014, H * 0.04))
      add(out, 'ripple', steam(x + H * 0.057, H * 0.93, H * 0.04))
    }
  })
  edgeTrees(c, (x, h, d) => {
    add(out, 'ink', bareTree(x, H * 0.975, h, r, d))
  })
}

/**
 * Wohnheimblock (宿舍楼): lange Fensterreihen mit Balkonen, über manchen Geländern hängen Bettdecken zum Lüften (fest am
 * Geländer), am Treppenhaus ein schmales Fensterband. `night`: fast alle Fenster hell
 */
function dorm(c: Ctx, x: number, y: number, w: number, h: number, night: boolean) {
  const { H, r } = c
  const t = newTown()
  t.body += rect(x, y - h, w, h)
  const fh = H * 0.034
  const bays = Math.max(3, Math.round(w / (H * 0.05)))
  const bw = w / bays
  const stair = Math.floor(bays / 2)
  let quilts = ['', '', '', '']
  for (let fy = y - h + fh * 0.5, i = 0; fy < y - fh * 0.9; fy += fh, i++) {
    t.trim += rect(x + w * 0.01, fy + fh * 0.6, w * 0.98, fh * 0.12)
    for (let k = 0; k < bays; k++) {
      const bx = x + k * bw
      if (k === stair) {
        t.win += rect(bx + bw * 0.4, fy, bw * 0.2, fh * 0.7)
        continue
      }
      const win = rect(bx + bw * 0.22, fy + fh * 0.05, bw * 0.56, fh * 0.48)
      if (night ? r() < 0.72 : r() < 0.06) t.lit += win
      else t.win += win
      // Bettdecke über dem Geländer, nur tagsüber
      if (!night && r() < 0.16) quilts[Math.floor(r() * 4)] += `M${f(bx + bw * 0.12)} ${f(fy + fh * 0.6)} h${f(bw * 0.76)} v${f(fh * 0.62)} l${f(-bw * 0.06)} ${f(fh * 0.08)} h${f(-bw * 0.64)} l${f(-bw * 0.06)} ${f(-fh * 0.08)} Z`
    }
  }
  // Dach mit kleinem Aufbau über dem Treppenhaus
  t.roof += rect(x - H * 0.004, y - h - H * 0.006, w + H * 0.008, H * 0.006)
  t.body += rect(x + stair * bw, y - h - H * 0.03, bw, H * 0.03)
  drawTown(c, t)
  add(c.out, 'accent', quilts[0])
  add(c.out, 'blossom', quilts[1])
  add(c.out, 'leaf', quilts[2])
  add(c.out, 'glow', quilts[3])
}

/**
 * Lehrgebäude der 50er Jahre mit großem Walmdach (大屋顶): drei Stockwerke Fenster, in der Mitte ein höherer Vorbau mit
 * eigenem Dach und roten Säulen am Eingang; nachts viele Fenster hell
 */
function bigRoofHall(c: Ctx, cx: number, y: number, w: number, h: number, night: boolean) {
  const { H, r, out } = c
  const x = cx - w / 2
  const pw = w * 0.26
  const body = rect(x, y - h, w, h) + rect(cx - pw / 2, y - h - H * 0.04, pw, h + H * 0.04)
  let win = ''
  let lit = ''
  const fh = h / 3.4
  for (let fl = 0; fl < 3; fl++)
    for (let wx = x + w * 0.03; wx < x + w - w * 0.04; wx += w * 0.055) {
      if (Math.abs(wx + w * 0.02 - cx) < pw * 0.55 && fl === 0) continue
      const d = rect(wx, y - h + fh * (0.4 + fl * 1.0), w * 0.028, fh * 0.55)
      if (night ? r() < 0.6 : r() < 0.04) lit += d
      else win += d
    }
  add(out, 'arch-far', body)
  add(out, 'wall', win + rect(x - H * 0.006, y - H * 0.01, w + H * 0.012, H * 0.01))
  add(out, 'glow', lit)
  let cols = ''
  for (let k = 0; k < 4; k++) cols += rect(cx - pw * 0.4 + k * pw * 0.26, y - fh * 1.1, H * 0.006, fh * 1.1)
  add(out, 'accent', cols)
  add(out, 'inkfill', rect(cx - pw * 0.1, y - fh * 0.9, pw * 0.2, fh * 0.9))
  add(out, 'roof', roof(cx, y - h + H * 0.002, w * 1.08, H * 0.06) + roof(cx, y - h - H * 0.038, pw * 1.3, H * 0.05))
}

/** Mensa: breiter niedriger Bau mit Tonnendach, Fensterband, rotes Schild über dem Eingang, Dampf aus der Küche */
function canteen(c: Ctx, x: number, y: number, w: number, night: boolean) {
  const { H, out } = c
  const h = H * 0.08
  add(out, 'arch-far', rect(x, y - h, w, h))
  add(out, 'roof', `M${f(x - H * 0.01)} ${f(y - h)} Q${f(x + w / 2)} ${f(y - h - H * 0.07)} ${f(x + w + H * 0.01)} ${f(y - h)} Z`)
  add(out, night ? 'glow' : 'wall', rect(x + w * 0.04, y - h * 0.75, w * 0.92, h * 0.42))
  add(out, 'twig', Array.from({ length: Math.floor(w / (H * 0.03)) }, (_, k) => `M${f(x + w * 0.04 + k * H * 0.03)} ${f(y - h * 0.75)} v${f(h * 0.42)}`).join(''))
  add(out, 'accent', rect(x + w * 0.38, y - h - H * 0.012, w * 0.24, H * 0.02))
  add(out, 'inkfill', rect(x + w * 0.44, y - h * 0.3, w * 0.12, h * 0.3))
  add(out, 'ripple', steam(x + w * 0.85, y - h - H * 0.03, H * 0.08) + steam(x + w * 0.15, y - h - H * 0.02, H * 0.06))
}

/** Fahrradschuppen: Pultdach auf Stützen, darunter eine dichte Reihe Räder */
function bikeShed(c: Ctx, x: number, y: number, w: number) {
  const { H, out } = c
  const h = H * 0.05
  let posts = ''
  for (let k = 0; k <= 4; k++) posts += `M${f(x + (k * w) / 4)} ${f(y)} V${f(y - h)}`
  add(out, 'ink', posts)
  add(out, 'roof', `M${f(x - H * 0.01)} ${f(y - h)} L${f(x + w + H * 0.01)} ${f(y - h - H * 0.012)} V${f(y - h + H * 0.006)} L${f(x - H * 0.01)} ${f(y - h + H * 0.016)} Z`)
  let bikes = ''
  for (let bx = x + H * 0.02; bx < x + w - H * 0.01; bx += H * 0.022) bikes += bicycle(bx, y, H * 0.011)
  add(out, 'ink', bikes)
}

/** Heißwasserhaus (开水房): flacher Bau mit Ziegeldach, hohem Schornstein und Dampf, an der Wand Hähne */
function boilerHouse(c: Ctx, x: number, y: number, w: number) {
  const { H, out } = c
  const h = H * 0.07
  add(out, 'arch-far', rect(x, y - h, w, h) + rect(x + w * 0.78, y - H * 0.24, H * 0.03, H * 0.24 - h))
  add(out, 'roof', roof(x + w * 0.4, y - h + H * 0.004, w * 0.92, H * 0.04) + rect(x + w * 0.78 - H * 0.004, y - H * 0.245, H * 0.038, H * 0.008))
  add(out, 'wall', rect(x + w * 0.1, y - h * 0.62, w * 0.55, h * 0.28))
  let taps = ''
  for (let k = 0; k < 5; k++) taps += rect(x + w * (0.14 + k * 0.1), y - h * 0.36, H * 0.006, H * 0.012)
  add(out, 'ink', taps)
  add(out, 'ripple', steam(x + w * 0.78 + H * 0.015, y - H * 0.25, H * 0.12) + steam(x + w * 0.3, y - h - H * 0.03, H * 0.06))
}

/** Thermoskanne in der Hand (rot oder grün) */
function thermos(x: number, y: number, s: number): string {
  return `M${f(x - s * 0.05)} ${f(y)} V${f(y + s * 0.3)} Q${f(x)} ${f(y + s * 0.34)} ${f(x + s * 0.05)} ${f(y + s * 0.3)} V${f(y)} Z` + rect(x - s * 0.03, y - s * 0.04, s * 0.06, s * 0.04)
}

/**
 * Altes Universitätstor im Palaststil (wie das Westtor der Peking-Universität): rote Mauerflügel mit grauer Abdeckung,
 * Torhalle auf Steinsockel mit roten Säulen, offener Mitteltür und Gitterfenstern, goldene Namenstafel, großes Dach
 * mit Firstenden, davor zwei Steinlöwen. Boden bei y, Breite w
 */
function campusGate(c: Ctx, cx: number, y: number, w: number) {
  const { H, out } = c
  const ww = w * 0.22
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? cx - w / 2 : cx + w / 2 - ww
    add(out, 'accent', rect(x0, y - H * 0.06, ww, H * 0.06))
    add(out, 'roof', `M${f(x0 - H * 0.006)} ${f(y - H * 0.06)} L${f(x0)} ${f(y - H * 0.074)} H${f(x0 + ww)} L${f(x0 + ww + H * 0.006)} ${f(y - H * 0.06)} Z`)
    add(out, 'wall', rect(x0, y - H * 0.01, ww, H * 0.01))
  }
  const hw = w * 0.5
  const ch = H * 0.1
  const st = H * 0.014
  add(out, 'wall', rect(cx - hw * 0.56, y - st, hw * 1.12, st) + rect(cx - hw * 0.2, y - st * 0.5, hw * 0.4, st * 0.5))
  let cols = ''
  let lat = ''
  let win = ''
  const bw = hw / 3
  for (let k = 0; k <= 3; k++) cols += rect(cx - hw / 2 + k * bw - H * 0.004, y - st - ch, H * 0.008, ch)
  for (let k = 0; k < 3; k++) {
    const bx = cx - hw / 2 + k * bw + H * 0.006
    const bww = bw - H * 0.012
    if (k === 1) {
      add(out, 'inkfill', rect(bx + bww * 0.1, y - st - ch * 0.8, bww * 0.8, ch * 0.8))
      continue
    }
    win += rect(bx, y - st - ch * 0.8, bww, ch * 0.5) + rect(bx, y - st - ch * 0.26, bww, ch * 0.26)
    for (let q = 1; q < 4; q++) lat += `M${f(bx + (q * bww) / 4)} ${f(y - st - ch * 0.8)} v${f(ch * 0.5)}`
    for (let gy = y - st - ch * 0.8 + H * 0.012; gy < y - st - ch * 0.3; gy += H * 0.012) lat += `M${f(bx)} ${f(gy)} h${f(bww)}`
  }
  add(out, 'wall', win)
  add(out, 'twig', lat)
  add(out, 'accent', cols + rect(cx - hw / 2, y - st - ch - H * 0.016, hw, H * 0.016))
  add(out, 'water', rect(cx - hw / 2, y - st - ch - H * 0.03, hw, H * 0.014))
  add(out, 'accent', rect(cx - hw * 0.14, y - st - ch - H * 0.05, hw * 0.28, H * 0.034))
  add(out, 'glow', rect(cx - hw * 0.12, y - st - ch - H * 0.046, hw * 0.24, H * 0.026))
  const rt = y - st - ch - H * 0.028
  add(out, 'roof', roof(cx, rt, hw * 1.45, H * 0.07))
  add(out, 'ink', `M${f(cx - hw * 0.36)} ${f(rt - H * 0.07)} H${f(cx + hw * 0.36)}`)
  add(out, 'roof', `M${f(cx - hw * 0.38)} ${f(rt - H * 0.07)} l${f(-H * 0.006)} ${f(-H * 0.02)} l${f(H * 0.012)} 0 Z M${f(cx + hw * 0.38)} ${f(rt - H * 0.07)} l${f(H * 0.006)} ${f(-H * 0.02)} l${f(-H * 0.012)} 0 Z`)
  // Steinlöwen auf Sockeln
  for (const s of [-1, 1]) {
    const lx = cx + s * hw * 0.68
    add(out, 'wall', rect(lx - H * 0.016, y - H * 0.02, H * 0.032, H * 0.02))
    const { blob, part } = figurePen(c, lx, y - H * 0.02, H * 0.05, -s)
    part('arch', blob([[-0.3, 0.0, 1], [-0.34, 0.32], [-0.24, 0.52], [-0.1, 0.62], [-0.14, 0.8], [0.0, 0.96], [0.2, 0.98], [0.34, 0.86], [0.38, 0.7], [0.28, 0.6], [0.3, 0.4], [0.34, 0.0, 1]]))
    add(out, 'twig', `M${f(lx - s * H * 0.004)} ${f(y - H * 0.05)} a${f(H * 0.004)} ${f(H * 0.004)} 0 1 0 ${f(H * 0.008)} 0 M${f(lx + s * H * 0.006)} ${f(y - H * 0.058)} a${f(H * 0.004)} ${f(H * 0.004)} 0 1 0 ${f(H * 0.008)} 0`)
  }
}

/**
 * HSK 5, Nächte für die Hausarbeit: Januar auf dem Campus. Links am Tag Wohnheimblöcke mit Bettdecken über den
 * Geländern, das Heißwasserhaus dampft; nach rechts wird es Nacht, in fast allen Fenstern brennt Licht, ganz am Ende
 * graut der Morgen (die Abgabe). Unten Studenten mit Thermoskannen, Fahrradreihen, einer mit Laptop unter dem Arm
 */
function wohnheim(c: Ctx) {
  const { W, H, r, out } = c
  // Nacht ab der Mitte, ganz rechts heller Morgen
  // in Streifen übereinander, damit die Nacht weich beginnt und weich endet
  for (let k = 0; k < 5; k++) add(out, 'dusk', `M${f(W * (0.36 + k * 0.045))} 0 H${f(W * (0.99 - k * 0.04))} V${f(H * 0.55)} H${f(W * (0.36 + k * 0.045))} Z`)
  for (let x = 60 + r() * 120; x < W * 0.4; x += 260 + r() * 200) add(out, 'cloud', cloudStroke(x, H * (0.05 + r() * 0.08), 70 + r() * 50))
  add(out, 'sun', circle(W * 0.12 + r() * W * 0.1, H * 0.12, Math.max(12, H * 0.04)))
  add(out, 'moon', crescentMoon(W * 0.64, H * 0.12, H * 0.035))
  let stars = ''
  for (let k = 0; k < W / 70; k++) {
    const x = W * 0.5 + r() * W * 0.38
    stars += circle(x, H * (0.03 + r() * 0.25), 0.9 + r() * 0.6)
  }
  add(out, 'star', stars)
  add(out, 'sun', circle(W * 0.95, H * 0.2, Math.max(10, H * 0.032)))
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.28, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // eine Reihe aus verschiedenen Bauten: Wohnheime mit Bettdecken, Lehrgebäude mit großem Dach, Mensa, Heißwasserhaus,
  // Fahrradschuppen; dazwischen Kiefern und kahle Bäume. In der Nacht brennt mehr Licht
  const bh = between(c, W * 0.22)
  const big = between(c, W * 0.62)
  const gate = between(c, Math.max(H * 0.5, bh - H * 1.1))
  const hasGate = gate < bh - H * 0.75
  let wood = ''
  const pines = ''
  let tk = 0
  let kind = Math.floor(r() * 3)
  const night = (x: number) => x > W * 0.44 && x < W * 0.92
  for (let x = -H * 0.05 + r() * 20; x < W + 20;) {
    if (hasGate && x + H * 0.3 > gate - H * 0.3 && x < gate + H * 0.3) {
      campusGate(c, gate, y0, H * 0.6)
      x = gate + H * 0.36
      continue
    }
    if (x + H * 0.3 > bh - H * 0.2 && x < bh + H * 0.2) {
      boilerHouse(c, bh - H * 0.17, y0, H * 0.3)
      bikeShed(c, bh + H * 0.16, y0, H * 0.2)
      x = bh + H * 0.44
      continue
    }
    if (x + H * 0.3 > big - H * 0.45 && x < big + H * 0.45) {
      bigRoofHall(c, big, y0, H * 0.8, H * 0.15, night(big))
      x = big + H * 0.48
      continue
    }
    const k = kind++ % 3
    if (k === 2) {
      const w = H * (0.36 + r() * 0.1)
      canteen(c, x, y0, w, night(x))
      x += w + H * 0.02
    } else {
      const w = H * (0.3 + r() * 0.2)
      const h = H * (k === 0 ? 0.15 + r() * 0.03 : 0.2 + r() * 0.03)
      dorm(c, x, y0, w, h, night(x))
      x += w + H * 0.02
    }
    const gap = H * (0.1 + r() * 0.14)
    const tx = x + gap / 2
    if (tk++ % 2 === 0) tree(c, 'kiefer', tx, y0 + H * 0.01, H * (0.13 + r() * 0.05), r() < 0.5 ? 1 : -1, true)
    else wood += bareTree(tx, y0 + H * 0.01, H * (0.12 + r() * 0.05), r, r() < 0.5 ? 1 : -1)
    x += gap
  }
  add(out, 'ink', wood + pines)
  mist(c, 0.44, 0.2)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 150 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 1, 3])
    if (k === 0) {
      // zwei holen heißes Wasser
      for (const [dx, cls] of [
        [-0.04, 'accent'],
        [0.04, 'leaf'],
      ] as const) {
        const hand = coatPerson(c, x + H * dx, H * 0.11, dx < 0 ? 1 : -1, 'geh')
        add(out, cls, thermos(hand.x, hand.y, H * 0.11))
      }
    } else if (k === 1) {
      // Fahrradreihe vor dem Wohnheim
      let bikes = ''
      for (let q = 0; q < 4; q++) bikes += bicycle(x - H * 0.12 + q * H * 0.06, H * 0.975, H * 0.04)
      add(out, 'ink', bikes)
    } else if (k === 2) {
      // Lena mit Laptop unter dem Arm und einem Stapel Bücher, gähnend
      const hand = coatPerson(c, x, H * 0.12, 1, 'trag')
      add(out, 'roof', rect(hand.x - H * 0.02, hand.y - H * 0.016, H * 0.05, H * 0.008))
      add(out, 'wall', rect(hand.x - H * 0.018, hand.y - H * 0.008, H * 0.046, H * 0.022))
    } else {
      // Nachtimbiss: Wagen mit Lampe, einer wartet
      add(out, 'roof', rect(x - H * 0.06, H * 0.92, H * 0.1, H * 0.04))
      add(out, 'ink', `M${f(x - H * 0.05)} ${f(H * 0.96)} v${f(H * 0.015)} M${f(x + H * 0.03)} ${f(H * 0.96)} v${f(H * 0.015)} M${f(x - H * 0.06)} ${f(H * 0.92)} V${f(H * 0.87)} H${f(x + H * 0.04)} V${f(H * 0.92)}`)
      add(out, 'glow', circle(x - H * 0.01, H * 0.885, H * 0.01))
      add(out, 'ripple', steam(x - H * 0.02, H * 0.915, H * 0.04))
      coatPerson(c, x + H * 0.08, H * 0.11, -1, 'steh')
    }
  })
  edgeTrees(c, (x, h, d) => {
    add(out, 'ink', bareTree(x, H * 0.975, h, r, d))
  })
}

/**
 * Halle eines Hofhauses von vorn: Sockel, rote Säulen, Fenster und Türen mit Gitterwerk, graues Dach mit Schnee. Boden
 * bei y, Breite w, Säulenhöhe h
 */
function hall(c: Ctx, cx: number, y: number, w: number, h: number, bays: number, light: boolean) {
  const { H, out } = c
  const x = cx - w / 2
  const bw = w / bays
  let cols = ''
  let lattice = ''
  let panes = ''
  let lit = ''
  for (let k = 0; k <= bays; k++) cols += rect(x + k * bw - H * 0.004, y - h, H * 0.008, h - H * 0.012)
  for (let k = 0; k < bays; k++) {
    const bx = x + k * bw + H * 0.006
    const ww = bw - H * 0.012
    const door = k === Math.floor(bays / 2)
    const top = y - h + H * 0.012
    const bot = door ? y - H * 0.012 : y - h * 0.38
    if (light && k % 2 === 1) lit += rect(bx, top, ww, bot - top)
    else panes += rect(bx, top, ww, bot - top)
    for (let q = 1; q < 4; q++) lattice += `M${f(bx + (q * ww) / 4)} ${f(top)} V${f(bot)}`
    for (let gy = top + H * 0.014; gy < bot; gy += H * 0.014) lattice += `M${f(bx)} ${f(gy)} H${f(bx + ww)}`
    if (!door) panes += rect(bx, y - h * 0.34, ww, h * 0.3)
  }
  add(out, 'wall', panes + rect(x - H * 0.012, y - H * 0.012, w + H * 0.024, H * 0.012))
  add(out, 'glow', lit)
  add(out, 'twig', lattice)
  add(out, 'accent', cols + rect(x - H * 0.004, y - h - H * 0.004, w + H * 0.008, H * 0.01))
  add(out, 'roof', roof(cx, y - h, w * 1.2, H * 0.07))
  add(out, 'snow', `M${f(cx - w * 0.5)} ${f(y - h - H * 0.068)} H${f(cx + w * 0.5)} l${f(H * 0.012)} ${f(H * 0.008)} H${f(cx - w * 0.5 - H * 0.012)} Z`)
}

/** Wintervorrat unter der Traufe: gestapelter Chinakohl und Kohlebriketts mit Löchern (蜂窝煤) */
function winterStore(c: Ctx, x: number, y: number, s: number) {
  const { out } = c
  let cab = ''
  let leaf = ''
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 4 - row; k++) {
      const cx = x + (k + row * 0.5) * s * 0.26
      const cy = y - s * 0.1 - row * s * 0.17
      cab += `M${f(cx - s * 0.13)} ${f(cy)} a${f(s * 0.13)} ${f(s * 0.09)} 0 1 0 ${f(s * 0.26)} 0 a${f(s * 0.13)} ${f(s * 0.09)} 0 1 0 ${f(-s * 0.26)} 0 Z`
      leaf += `M${f(cx + s * 0.02)} ${f(cy - s * 0.09)} a${f(s * 0.11)} ${f(s * 0.08)} 0 0 1 ${f(s * 0.11)} ${f(s * 0.08)} a${f(s * 0.11)} ${f(s * 0.08)} 0 0 1 ${f(-s * 0.11)} ${f(s * 0.08)} Z`
    }
  add(out, 'wall', cab)
  add(out, 'leaf', leaf)
  let coal = ''
  let holes = ''
  const bx = x + s * 1.15
  for (let row = 0; row < 4; row++)
    for (let k = 0; k < 3; k++) {
      coal += rect(bx + k * s * 0.17, y - (row + 1) * s * 0.11, s * 0.16, s * 0.1)
      holes += circle(bx + k * s * 0.17 + s * 0.08, y - (row + 1) * s * 0.11 + s * 0.05, s * 0.012)
    }
  add(out, 'inkfill', coal)
  add(out, 'wall', holes)
}

/** Granatapfelbaum im Holzkübel, im Winter kahl */
function potTree(c: Ctx, x: number, y: number, s: number) {
  const { r, out } = c
  add(out, 'roof', `M${f(x - s * 0.22)} ${f(y - s * 0.3)} H${f(x + s * 0.22)} L${f(x + s * 0.18)} ${f(y)} H${f(x - s * 0.18)} Z`)
  add(out, 'ink', bareTree(x, y - s * 0.3, s * 0.9, r, 1))
}

/** Hofmauer mit Ziegelabdeckung von x0 bis x1, Boden bei y */
function yardWall(c: Ctx, x0: number, x1: number, y: number, h: number) {
  const { H, out } = c
  add(out, 'arch-far', rect(x0, y - h, x1 - x0, h))
  add(out, 'roof', `M${f(x0 - H * 0.008)} ${f(y - h)} L${f(x0)} ${f(y - h - H * 0.016)} H${f(x1)} L${f(x1 + H * 0.008)} ${f(y - h)} Z`)
  add(out, 'wall', rect(x0, y - h * 0.12, x1 - x0, h * 0.12))
}

/**
 * Inneres Tor (垂花门): zwei rote Säulen, vorn hängende Zierpfosten mit goldenen Knospen, bemalter Balken, geschwungenes
 * Dach; rote Tür mit Spruchbändern (春联) und 福 als Raute. Boden bei y, Breite w
 */
function flowerGate(c: Ctx, cx: number, y: number, w: number) {
  const { H, out } = c
  const h = H * 0.12
  const st = H * 0.012
  add(out, 'wall', rect(cx - w * 0.56, y - st, w * 1.12, st) + rect(cx - w * 0.46, y - st * 2, w * 0.92, st))
  const top = y - h
  add(out, 'accent', rect(cx - w * 0.5, top, w * 0.07, h - st * 2) + rect(cx + w * 0.43, top, w * 0.07, h - st * 2) + rect(cx - w * 0.36, top + h * 0.3, w * 0.72, h * 0.7 - st * 2))
  add(out, 'inkfill', `M${f(cx)} ${f(top + h * 0.3)} V${f(y - st * 2)}`)
  // Torknöpfe und Spruchbänder
  let studs = ''
  for (let q = 0; q < 3; q++) for (const sx of [-0.18, -0.09, 0.09, 0.18]) studs += circle(cx + w * sx, top + h * (0.45 + q * 0.15), H * 0.003)
  add(out, 'glow', studs)
  add(out, 'blossom', rect(cx - w * 0.42, top + h * 0.32, w * 0.05, h * 0.55) + rect(cx + w * 0.37, top + h * 0.32, w * 0.05, h * 0.55))
  const d = w * 0.07
  add(out, 'blossom', `M${f(cx - w * 0.2)} ${f(top + h * 0.56 - d)} l${f(d)} ${f(d)} l${f(-d)} ${f(d)} l${f(-d)} ${f(-d)} Z M${f(cx + w * 0.2)} ${f(top + h * 0.56 - d)} l${f(d)} ${f(d)} l${f(-d)} ${f(d)} l${f(-d)} ${f(-d)} Z`)
  // bemalter Balken mit hängenden Zierpfosten
  add(out, 'water', rect(cx - w * 0.58, top - H * 0.018, w * 1.16, H * 0.018))
  add(out, 'glow', rect(cx - w * 0.58, top - H * 0.018, w * 1.16, H * 0.004) + rect(cx - w * 0.2, top - H * 0.016, w * 0.4, H * 0.014))
  add(out, 'accent', rect(cx - w * 0.6, top - H * 0.018, w * 0.05, h * 0.34) + rect(cx + w * 0.55, top - H * 0.018, w * 0.05, h * 0.34))
  add(out, 'glow', circle(cx - w * 0.575, top - H * 0.018 + h * 0.36, H * 0.007) + circle(cx + w * 0.575, top - H * 0.018 + h * 0.36, H * 0.007))
  add(out, 'roof', roof(cx, top - H * 0.018, w * 1.5, H * 0.055))
  add(out, 'snow', `M${f(cx - w * 0.6)} ${f(top - H * 0.07)} H${f(cx + w * 0.6)} l${f(H * 0.01)} ${f(H * 0.007)} H${f(cx - w * 0.6 - H * 0.01)} Z`)
}

type LaneKind = 'hof' | 'tor' | 'laden' | 'lou' | 'haus'
const LANE_MIX: LaneKind[] = ['haus', 'tor', 'laden', 'hof', 'haus', 'lou']

/** Breite eines Gassenbaus der Art `kind` */
function laneWidth(H: number, kind: LaneKind, r: () => number): number {
  if (kind === 'hof') return H * (0.34 + r() * 0.14)
  if (kind === 'tor') return H * (0.17 + r() * 0.03)
  if (kind === 'laden') return H * (0.14 + r() * 0.04)
  if (kind === 'lou') return H * (0.18 + r() * 0.06)
  return H * (0.12 + r() * 0.04)
}

/**
 * Bau in einer Hutong-Gasse, Boden bei y, Breite w, in fünf Arten: Hofmauer mit Ruyi-Tor (如意门) und Hallendach
 * dahinter; großes Tor (广亮大门) mit eigenem Dach, Torsteinen, Stufen und Tafel; kleiner Laden (小卖部) mit Schild,
 * hellem Fenster, Kisten und Vordach; zweigeschossiges Backsteinhaus mit Balkonen, Wäsche und Wassertank; einfaches
 * Wohnhaus mit Gitterfenster. `fest` hängt Spruchbänder und Laternen an die Tore
 */
function laneHouse(c: Ctx, x: number, y: number, w: number, kind: LaneKind, fest: boolean, snow = false) {
  const { H, r, out } = c
  const cap = (d: string) => {
    if (snow) add(out, 'snow', d)
  }
  const couplets = (cx: number, dw: number, top: number, h: number) => {
    if (fest) add(out, 'blossom', rect(cx - dw * 0.5 - H * 0.008, top + h * 0.1, H * 0.006, h * 0.8) + rect(cx + dw * 0.5 + H * 0.002, top + h * 0.1, H * 0.006, h * 0.8))
  }
  if (kind === 'hof') {
    const wh = H * (0.06 + r() * 0.015)
    add(out, 'arch-far', rect(x + w * 0.1, y - wh - H * 0.035, w * 0.8, H * 0.035))
    add(out, 'roof', roof(x + w * 0.5, y - wh - H * 0.03, w * 0.9, H * 0.045))
    add(out, 'ink', `M${f(x + w * 0.12)} ${f(y - wh - H * 0.075)} H${f(x + w * 0.88)}`)
    cap(rect(x + w * 0.14, y - wh - H * 0.078, w * 0.72, H * 0.007) + rect(x, y - wh - H * 0.017, w, H * 0.005))
    add(out, 'arch-far', rect(x, y - wh, w, wh))
    add(out, 'roof', `M${f(x - H * 0.006)} ${f(y - wh)} L${f(x)} ${f(y - wh - H * 0.014)} H${f(x + w)} L${f(x + w + H * 0.006)} ${f(y - wh)} Z`)
    add(out, 'wall', rect(x, y - wh * 0.14, w, wh * 0.14))
    let joints = ''
    for (let yy = y - wh + H * 0.012; yy < y - wh * 0.16; yy += H * 0.012) joints += `M${f(x)} ${f(yy)} H${f(x + w)}`
    add(out, 'twig', joints)
    const gx = x + w * (r() < 0.5 ? 0.24 : 0.76)
    const d = festiveDoor(gx, y, H * 0.07, wh * 1.15)
    add(out, 'arch', d.wall)
    add(out, 'roof', d.roof)
    add(out, 'accent', d.door)
    add(out, fest ? 'blossom' : 'roof', d.red)
    // kleines Fenster mit Gitter hoch in der Mauer
    const wx = x + w * (gx < x + w / 2 ? 0.66 : 0.24)
    add(out, 'wall', rect(wx, y - wh * 0.78, H * 0.03, H * 0.018))
    add(out, 'twig', `M${f(wx + H * 0.01)} ${f(y - wh * 0.78)} v${f(H * 0.018)} M${f(wx + H * 0.02)} ${f(y - wh * 0.78)} v${f(H * 0.018)}`)
  } else if (kind === 'tor') {
    const wh = H * 0.06
    const gw = w * 0.46
    const gh = H * 0.1
    const gx = x + w / 2
    add(out, 'arch-far', rect(x, y - wh, w, wh))
    add(out, 'roof', `M${f(x - H * 0.006)} ${f(y - wh)} L${f(x)} ${f(y - wh - H * 0.014)} H${f(x + w)} L${f(x + w + H * 0.006)} ${f(y - wh)} Z`)
    add(out, 'arch-far', rect(gx - gw / 2, y - gh, gw, gh))
    add(out, 'wall', rect(gx - gw * 0.62, y - H * 0.008, gw * 1.24, H * 0.008) + rect(gx - gw * 0.5, y - H * 0.016, gw, H * 0.008))
    add(out, 'accent', rect(gx - gw * 0.34, y - gh * 0.78, gw * 0.68, gh * 0.78 - H * 0.016))
    add(out, 'inkfill', `M${f(gx)} ${f(y - gh * 0.78)} V${f(y - H * 0.016)}`)
    let studs = ''
    for (let q = 0; q < 3; q++) for (const sx of [-0.2, -0.1, 0.1, 0.2]) studs += circle(gx + gw * sx, y - gh * (0.62 - q * 0.14), H * 0.0025)
    add(out, 'glow', studs + rect(gx - gw * 0.2, y - gh * 0.96, gw * 0.4, gh * 0.12))
    couplets(gx, gw * 0.68, y - gh * 0.78, gh * 0.6)
    add(out, 'wall', circle(gx - gw * 0.42, y - H * 0.024, H * 0.008) + circle(gx + gw * 0.42, y - H * 0.024, H * 0.008))
    add(out, 'roof', roof(gx, y - gh, gw * 1.5, H * 0.05))
    add(out, 'ink', `M${f(gx - gw * 0.55)} ${f(y - gh - H * 0.05)} H${f(gx + gw * 0.55)}`)
    cap(rect(gx - gw * 0.55, y - gh - H * 0.054, gw * 1.1, H * 0.007) + rect(x, y - wh - H * 0.017, w, H * 0.005))
    if (fest) {
      let red = ''
      let gold = ''
      for (const s of [-1, 1]) {
        const l = hangLantern(gx + s * gw * 0.42, y - gh, H * 0.028)
        red += l.red
        gold += l.gold
      }
      add(out, 'accent', red)
      add(out, 'glow', gold)
    }
  } else if (kind === 'laden') {
    const h = H * 0.075
    add(out, 'arch-far', rect(x, y - h, w, h))
    add(out, 'roof', rect(x - H * 0.004, y - h - H * 0.008, w + H * 0.008, H * 0.008))
    cap(rect(x - H * 0.004, y - h - H * 0.012, w + H * 0.008, H * 0.005))
    add(out, 'accent', rect(x + w * 0.08, y - h + H * 0.006, w * 0.84, H * 0.018))
    let ch = ''
    for (let q = 0; q < 3; q++) ch += rect(x + w * (0.22 + q * 0.22), y - h + H * 0.009, H * 0.012, H * 0.012)
    add(out, 'glow', ch + rect(x + w * 0.08, y - h * 0.62, w * 0.5, h * 0.42))
    let lat = ''
    for (let q = 1; q < 4; q++) lat += `M${f(x + w * 0.08 + (q * w * 0.5) / 4)} ${f(y - h * 0.62)} v${f(h * 0.42)}`
    add(out, 'twig', lat + `M${f(x + w * 0.08)} ${f(y - h * 0.41)} h${f(w * 0.5)}`)
    add(out, 'inkfill', rect(x + w * 0.68, y - h * 0.66, w * 0.2, h * 0.66))
    add(out, 'roof', `M${f(x + w * 0.02)} ${f(y - h * 0.66)} L${f(x + w * 0.98)} ${f(y - h * 0.66)} L${f(x + w * 1.02)} ${f(y - h * 0.58)} H${f(x - w * 0.02)} Z`)
    add(out, 'roof', rect(x - H * 0.03, y - H * 0.018, H * 0.024, H * 0.018) + rect(x - H * 0.028, y - H * 0.034, H * 0.02, H * 0.016))
    add(out, 'glow', rect(x - H * 0.025, y - H * 0.03, H * 0.014, H * 0.006))
  } else if (kind === 'lou') {
    const fl = 2 + Math.floor(r() * 2)
    const fh = H * 0.045
    const h = fl * fh + H * 0.01
    add(out, 'arch-far', rect(x, y - h, w, h))
    add(out, 'roof', rect(x - H * 0.004, y - h - H * 0.006, w + H * 0.008, H * 0.006))
    cap(rect(x - H * 0.004, y - h - H * 0.01, w + H * 0.008, H * 0.005))
    add(out, 'arch-far', rect(x + w * 0.7, y - h - H * 0.022, H * 0.03, H * 0.016))
    add(out, 'ink', `M${f(x + w * 0.7 + H * 0.004)} ${f(y - h - H * 0.006)} v${f(-H * 0.008)} M${f(x + w * 0.7 + H * 0.026)} ${f(y - h - H * 0.006)} v${f(-H * 0.008)}`)
    let win = ''
    let lit = ''
    let rail = ''
    let wash = ''
    const n = Math.max(2, Math.floor(w / (H * 0.05)))
    for (let i = 0; i < fl; i++) {
      const fy = y - h + H * 0.012 + i * fh
      for (let k = 0; k < n; k++) {
        const wx = x + (w * (k + 0.2)) / n
        const ww = (w / n) * 0.6
        if (r() < 0.12) lit += rect(wx, fy, ww, fh * 0.5)
        else win += rect(wx, fy, ww, fh * 0.5)
        rail += `M${f(wx + ww / 2)} ${f(fy)} v${f(fh * 0.5)}`
      }
      if (i < fl - 1) {
        const by = fy + fh * 0.62
        add(out, 'wall', rect(x + w * 0.04, by, w * 0.92, fh * 0.12))
        for (let px = x + w * 0.06; px < x + w * 0.95; px += H * 0.008) rail += `M${f(px)} ${f(by)} v${f(-fh * 0.14)}`
        if (r() < 0.6) {
          const wx0 = x + w * (0.1 + r() * 0.5)
          for (let q = 0; q < 3; q++) wash += rect(wx0 + q * H * 0.012, by - fh * 0.3, H * 0.008, fh * 0.16)
        }
      }
    }
    add(out, 'wall', win)
    add(out, 'glow', lit)
    add(out, 'twig', rail)
    add(out, 'blossom', wash)
    add(out, 'inkfill', rect(x + w * 0.45, y - fh * 0.8, w * 0.1, fh * 0.8))
  } else {
    const h = H * (0.05 + r() * 0.015)
    add(out, 'arch-far', rect(x, y - h, w, h))
    add(out, 'roof', `M${f(x - H * 0.008)} ${f(y - h)} L${f(x + w * 0.1)} ${f(y - h - H * 0.032)} H${f(x + w * 0.9)} L${f(x + w + H * 0.008)} ${f(y - h)} Z`)
    add(out, 'ink', `M${f(x + w * 0.1)} ${f(y - h - H * 0.032)} H${f(x + w * 0.9)}`)
    cap(rect(x + w * 0.1, y - h - H * 0.036, w * 0.8, H * 0.007))
    let tiles = ''
    for (let tx = x + w * 0.04; tx < x + w * 0.96; tx += H * 0.008) tiles += `M${f(tx)} ${f(y - h)} l${f(H * 0.003)} ${f(-H * 0.026)}`
    add(out, 'twig', tiles)
    add(out, 'wall', rect(x + w * 0.12, y - h * 0.74, w * 0.36, h * 0.4))
    let lat = ''
    for (let q = 1; q < 4; q++) lat += `M${f(x + w * 0.12 + (q * w * 0.36) / 4)} ${f(y - h * 0.74)} v${f(h * 0.4)}`
    lat += `M${f(x + w * 0.12)} ${f(y - h * 0.54)} h${f(w * 0.36)}`
    add(out, 'twig', lat)
    add(out, fest ? 'accent' : 'inkfill', rect(x + w * 0.62, y - h * 0.72, w * 0.18, h * 0.72))
    couplets(x + w * 0.71, w * 0.18, y - h * 0.72, h * 0.7)
  }
}

/**
 * HSK 5, Xiaoyu bei Haorans Eltern: Februar, die Tage nach dem Frühlingsfest. In der Mitte das Hofhaus der Eltern, über
 * die Mauer gesehen: vorn das innere Tor (垂花门) mit Spruchbändern, dahinter Seitenhallen und die Haupthalle mit roten
 * Laternen unter der Traufe, Jujube und Granatapfel im Hof. Links und rechts Nachbarhöfe mit Toren und Spruchbändern,
 * fern der Trommelturm; Elstern. Unten Xiaoyu mit Geschenken, die Eltern begrüßen sie
 */
function hofhaus(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * W * 0.2, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const cx = between(c, W * 0.5)
  const cw = H * 1.7
  // fern: der Trommelturm über den Dächern, weit weg vom Hof
  const tx = cx < W * 0.5 ? cx + cw * 0.5 + H * 0.5 : cx - cw * 0.5 - H * 0.5
  const tw = tower(tx, H * 0.42, H * 0.3)
  add(out, 'far', tw.base + tw.hall)
  // Dächer der Nachbarhöfe dahinter
  let backRoofs = ''
  for (let x = -20 + r() * 20; x < W + 20; x += H * (0.22 + r() * 0.12)) {
    if (Math.abs(x - tx) < H * 0.3) continue
    backRoofs += roof(x, H * 0.4, H * (0.2 + r() * 0.08), H * 0.035) + rect(x - H * 0.09, H * 0.4, H * 0.18, H * 0.05)
  }
  add(out, 'far', backRoofs)
  let wood = ''
  // das Hofhaus der Eltern: Bäume im Hof, Haupthalle hinten, Seitenhallen, vorn Mauer mit dem inneren Tor
  for (const [dx, k] of [
    [-0.3, 0],
    [0.31, 1],
  ] as const) {
    if (k === 0) wood += bareTree(cx + cw * dx, y0 - H * 0.05, H * 0.34, r, 1)
    else wood += bareTree(cx + cw * dx, y0 - H * 0.05, H * 0.28, r, -1)
  }
  add(out, 'ink', wood)
  wood = ''
  const mainY = y0 - H * 0.07
  const mw = cw * 0.52
  hall(c, cx, mainY, mw, H * 0.14, 5, true)
  let red = ''
  let gold = ''
  for (const q of [-0.4, -0.2, 0.2, 0.4]) {
    const l = hangLantern(cx + mw * q, mainY - H * 0.14, H * 0.05)
    red += l.red
    gold += l.gold
  }
  add(out, 'accent', red)
  add(out, 'glow', gold)
  for (const sgn of [-1, 1]) hall(c, cx + sgn * cw * 0.38, y0 - H * 0.03, cw * 0.22, H * 0.085, 3, false)
  yardWall(c, cx - cw * 0.52, cx + cw * 0.52, y0, H * 0.075)
  flowerGate(c, cx, y0, H * 0.24)
  // vor der Mauer: Granatäpfel im Kübel am Tor, links der Wintervorrat aus Kohl und Briketts
  potTree(c, cx - H * 0.2, y0 + H * 0.01, H * 0.12)
  potTree(c, cx + H * 0.2, y0 + H * 0.01, H * 0.12)
  winterStore(c, cx - cw * 0.42, y0 + H * 0.005, H * 0.11)
  // Nachbarn: Gassenbauten im Wechsel (Hof mit Tor, großes Tor, Wohnhaus, Laden, Backsteinhaus), Bäume dahinter
  const kinds: LaneKind[] = ['hof', 'tor', 'haus', 'laden', 'hof', 'lou']
  const lots: [number, number, LaneKind][] = []
  for (const dir of [-1, 1]) {
    let x = cx + dir * (cw * 0.52 + H * (0.06 + r() * 0.04))
    let ki = Math.floor(r() * kinds.length)
    while (dir < 0 ? x > -H * 0.3 : x < W + H * 0.3) {
      const kind = kinds[ki++ % kinds.length]
      const w = laneWidth(H, kind, r)
      lots.push([dir < 0 ? x - w : x, w, kind])
      x += dir * (w + (r() < 0.5 ? H * 0.012 : H * (0.06 + r() * 0.06)))
    }
  }
  lots.forEach(([x0, w], i) => {
    if (i % 2 === 0) wood += bareTree(x0 + w * (0.2 + r() * 0.6), y0 - H * 0.04, H * (0.2 + r() * 0.08), r, 1)
    else wood += barePoplar(x0 + w * (0.3 + r() * 0.4), y0 - H * 0.04, H * (0.24 + r() * 0.06), r).wood
  })
  add(out, 'ink', wood)
  wood = ''
  for (const [x0, w, kind] of lots) laneHouse(c, x0, y0, w, kind, true)
  add(out, 'bird', geeseLike(W, H, r))
  mist(c, 0.46, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 150 + r() * 60, 170, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [1, 3])
    if (k === 0) {
      // Xiaoyu mit Obstkorb und Geschenkschachtel, Haoran neben ihr
      const hand = coatPerson(c, x, H * 0.11, 1, 'trag')
      add(out, 'accent', rect(hand.x - H * 0.01, hand.y - H * 0.006, H * 0.04, H * 0.03))
      add(out, 'glow', rect(hand.x + H * 0.009, hand.y - H * 0.006, H * 0.003, H * 0.03))
      const h2 = coatPerson(c, x - H * 0.07, H * 0.125, 1, 'trag')
      add(out, 'roof', `M${f(h2.x - H * 0.015)} ${f(h2.y)} h${f(H * 0.04)} l${f(-H * 0.005)} ${f(H * 0.025)} h${f(-H * 0.03)} Z`)
      add(out, 'blossom', circle(h2.x - H * 0.002, h2.y - H * 0.004, H * 0.007) + circle(h2.x + H * 0.012, h2.y - H * 0.005, H * 0.007))
    } else if (k === 1) {
      // die Eltern begrüßen
      coatPerson(c, x - H * 0.04, H * 0.12, 1, 'steh')
      coatPerson(c, x + H * 0.03, H * 0.11, -1, 'steh')
    } else if (k === 2) {
      // Tee auf dem Hocker im Hof
      add(out, 'roof', rect(x - H * 0.04, H * 0.935, H * 0.08, H * 0.01))
      add(out, 'ink', `M${f(x - H * 0.03)} ${f(H * 0.975)} V${f(H * 0.945)} M${f(x + H * 0.03)} ${f(H * 0.975)} V${f(H * 0.945)}`)
      add(out, 'wall', `M${f(x - H * 0.012)} ${f(H * 0.935)} q0 ${f(-H * 0.02)} ${f(H * 0.012)} ${f(-H * 0.02)} q${f(H * 0.012)} 0 ${f(H * 0.012)} ${f(H * 0.02)} Z`)
      add(out, 'ripple', steam(x, H * 0.91, H * 0.03))
      person(c, x + H * 0.08, H * 0.11, -1, 'sitz', H * 0.94)
    } else {
      // Opa füttert die Vögel im Käfig, die Katze schaut
      const hand = person(c, x, H * 0.11, 1, 'schau')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} v${f(-H * 0.02)}`)
      add(out, 'inkfill', `M${f(x + H * 0.06)} ${f(H * 0.975)} q${f(H * 0.01)} ${f(-H * 0.03)} ${f(H * 0.03)} 0 Z` + circle(x + H * 0.085, H * 0.95, H * 0.008))
    }
  })
  edgeTrees(c, (x, h, d) => {
    add(out, 'ink', bareTree(x, H * 0.975, h, r, d))
  })
}

/** ein paar Elstern im Flug über den Höfen */
function geeseLike(W: number, H: number, r: () => number): string {
  let d = ''
  for (let x = 200 + r() * 200; x < W - 100; x += 500 + r() * 400) {
    const y = H * (0.12 + r() * 0.1)
    d += `M${f(x)} ${f(y)} q${f(H * 0.015)} ${f(-H * 0.015)} ${f(H * 0.03)} 0 q${f(H * 0.015)} ${f(-H * 0.015)} ${f(H * 0.03)} 0`
  }
  return d
}

export type Q = [number, number, number?]

/** Glatter Umriss durch Bildpunkte (Catmull-Rom); ein Punkt mit drittem Wert 1 bleibt eine Ecke */
export function smooth(ps: Q[], closed = true): string {
  const n = ps.length
  const at = (i: number) => ps[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  let d = `M${f(ps[0][0])} ${f(ps[0][1])}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const k1 = p1[2] ? 0 : 1 / 6
    const k2 = p2[2] ? 0 : 1 / 6
    d += ` C${f(p1[0] + (p2[0] - p0[0]) * k1)} ${f(p1[1] + (p2[1] - p0[1]) * k1)} ${f(p2[0] - (p3[0] - p1[0]) * k2)} ${f(p2[1] - (p3[1] - p1[1]) * k2)} ${f(p2[0])} ${f(p2[1])}`
  }
  return closed ? d + ' Z' : d
}

/** Schlauch um eine Mittellinie aus Bildpunkten mit Breite w, an beiden Enden rund */
export function tube(js: { x: number; y: number; w: number }[]): string {
  const m = js.length
  const L: Q[] = []
  const R: Q[] = []
  const dirAt = (i: number) => {
    const a = js[Math.max(0, i - 1)]
    const b = js[Math.min(m - 1, i + 1)]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    return { ux: (b.x - a.x) / len, uy: (b.y - a.y) / len }
  }
  for (let i = 0; i < m; i++) {
    const { ux, uy } = dirAt(i)
    const w = js[i].w / 2
    L.push([js[i].x - uy * w, js[i].y + ux * w])
    R.unshift([js[i].x + uy * w, js[i].y - ux * w])
  }
  const e = dirAt(m - 1)
  const s = dirAt(0)
  const tip: Q = [js[m - 1].x + e.ux * js[m - 1].w * 0.45, js[m - 1].y + e.uy * js[m - 1].w * 0.45]
  const back: Q = [js[0].x - s.ux * js[0].w * 0.45, js[0].y - s.uy * js[0].w * 0.45]
  return smooth([back, ...L, tip, ...R])
}

/**
 * Zeichenstift für Figuren: Punkte in Einheiten von s, y nach oben, Boden bei (x, y), Blick nach rechts (dir -1
 * spiegelt). `part` legt eine Fläche mit Tuschekontur an, `deco` nur die Fläche
 */
function figurePen(c: Ctx, x: number, y: number, s: number, dir: number) {
  const P = (a: number, b: number, k?: number): Q => [x + dir * a * s, y - b * s, k]
  const blob = (ps: Q[]) => smooth(ps.map(([a, b, k]) => P(a, b, k)))
  const line = (ps: Q[]) => smooth(ps.map(([a, b, k]) => P(a, b, k)), false)
  const limb = (js: [number, number, number][]) => tube(js.map(([a, b, w]) => ({ x: x + dir * a * s, y: y - b * s, w: w * s })))
  const dot = (a: number, b: number, rr: number) => circle(x + dir * a * s, y - b * s, rr * s)
  const part = (cls: InkClass, d: string) => {
    add(c.out, cls, d)
    add(c.out, 'ink', d)
  }
  const deco = (cls: InkClass, d: string) => add(c.out, cls, d)
  return { P, blob, line, limb, dot, part, deco }
}

const ZODIAC = ['ratte', 'ochse', 'tiger', 'hase', 'schlange', 'pferd', 'ziege', 'affe', 'hahn', 'hund', 'schwein'] as const

/** Lotossockel einer Laternenfigur: weiße Stufe, roter Sockel mit Lichtpunkten, goldene Blütenblätter; gibt die Oberkante */
function lotusBase(c: Ctx, x: number, y: number, w: number): number {
  const { out } = c
  const h = w * 0.2
  add(out, 'wall', rect(x - w * 0.5, y - h * 0.3, w, h * 0.3))
  add(out, 'accent', rect(x - w * 0.42, y - h * 0.85, w * 0.84, h * 0.55))
  let lights = ''
  for (let k = -3; k <= 3; k++) lights += circle(x + k * w * 0.11, y - h * 0.58, w * 0.018)
  add(out, 'glow', lights)
  let petals = ''
  const n = 7
  for (let k = 0; k < n; k++) {
    const px = x - w * 0.42 + (w * 0.84 * (k + 0.5)) / n
    const pw = (w * 0.84) / n / 2
    petals += `M${f(px - pw)} ${f(y - h * 0.85)} Q${f(px - pw * 0.9)} ${f(y - h * 1.25)} ${f(px)} ${f(y - h * 1.45)} Q${f(px + pw * 0.9)} ${f(y - h * 1.25)} ${f(px + pw)} ${f(y - h * 0.85)} Z`
  }
  add(out, 'glow', petals)
  add(out, 'twig', petals)
  return y - h * 1.1
}

/**
 * Laternenfigur eines Tierkreistiers (Seide auf Drahtgestell, von innen beleuchtet) auf einem Lotossockel: Umriss aus
 * Rumpf, Kopf und Gliedern, gemalte Augen, rote Zierbänder, Glöckchen und Wolkenmuster. Boden bei y, Höhe der Figur s
 */
function zodiacLantern(c: Ctx, x: number, y: number, s: number, kind: number, dir = 1) {
  const { out } = c
  add(out, 'halo', `M${f(x - s * 0.75)} ${f(y)} a${f(s * 0.75)} ${f(s * 0.85)} 0 0 1 ${f(s * 1.5)} 0 Z`)
  const top = lotusBase(c, x, y, s * 0.95)
  const { blob, line, limb, dot, part, deco } = figurePen(c, x, top, s, dir)
  const eye = (a: number, b: number) => {
    deco('inkfill', dot(a, b, 0.024))
    deco('snow', dot(a + 0.006, b + 0.008, 0.008))
  }
  const swirl = (a: number, b: number, k: number) =>
    add(out, 'spark-red', line([[a - k, b - k * 0.1], [a - k * 0.5, b + k * 0.45], [a, b + k * 0.15], [a - k * 0.25, b - k * 0.1], [a + k * 0.3, b - k * 0.05], [a + k * 0.7, b + k * 0.35], [a + k, b + k * 0.1]]))
  const collar = (pts: Q[], bx: number, by: number) => {
    part('accent', blob(pts))
    part('glow', dot(bx, by, 0.035))
  }
  switch (ZODIAC[kind % ZODIAC.length]) {
    case 'ratte': {
      part('glow', limb([[-0.34, 0.1, 0.05], [-0.5, 0.06, 0.04], [-0.6, 0.16, 0.03], [-0.56, 0.3, 0.02], [-0.48, 0.32, 0.012]]))
      part('glow', blob([[-0.4, 0.02, 1], [-0.46, 0.16], [-0.38, 0.36], [-0.18, 0.5], [0.04, 0.52], [0.2, 0.44], [0.26, 0.26], [0.22, 0.06], [0.14, 0.0, 1]]))
      part('glow', blob([[0.04, 0.42], [0.14, 0.56], [0.3, 0.58], [0.44, 0.48], [0.56, 0.38, 1], [0.44, 0.32], [0.26, 0.3], [0.1, 0.32]]))
      part('glow', dot(0.18, 0.62, 0.11))
      deco('blossom', dot(0.18, 0.62, 0.065))
      deco('accent', dot(0.56, 0.38, 0.025))
      eye(0.36, 0.48)
      add(out, 'twig', line([[0.5, 0.36], [0.66, 0.42]]) + line([[0.5, 0.34], [0.66, 0.3]]))
      part('glow', limb([[0.22, 0.24, 0.07], [0.3, 0.12, 0.05], [0.34, 0.02, 0.04]]))
      part('glow', blob([[-0.26, 0.0, 1], [-0.24, 0.08], [-0.04, 0.08], [0.04, 0.02], [0.02, 0.0, 1]]))
      add(out, 'ink', line([[-0.02, 0.06], [-0.14, 0.26], [-0.3, 0.3], [-0.36, 0.16]]))
      swirl(-0.2, 0.36, 0.1)
      // Kupfermünze zwischen den Pfoten
      part('glow', dot(0.4, 0.08, 0.075))
      deco('accent', blob([[0.38, 0.06, 1], [0.42, 0.06, 1], [0.42, 0.1, 1], [0.38, 0.1, 1]]))
      break
    }
    case 'ochse': {
      part('roof', limb([[0.2, 0.3, 0.12], [0.22, 0.02, 0.09]]))
      part('roof', limb([[-0.32, 0.32, 0.13], [-0.36, 0.02, 0.09]]))
      part('roof', limb([[-0.44, 0.6, 0.04], [-0.52, 0.42, 0.03], [-0.52, 0.24, 0.025]]))
      part('accent', blob([[-0.52, 0.28], [-0.48, 0.18, 1], [-0.56, 0.18, 1]]))
      part('roof', blob([[-0.48, 0.4], [-0.44, 0.62], [-0.2, 0.66], [0.08, 0.72], [0.24, 0.66], [0.34, 0.52], [0.32, 0.34], [0.14, 0.26], [-0.2, 0.26], [-0.44, 0.28]]))
      part('snow', limb([[0.33, 0.66, 0.045], [0.25, 0.72, 0.035], [0.22, 0.82, 0.02]]))
      part('roof', blob([[0.24, 0.6], [0.34, 0.68], [0.44, 0.65], [0.52, 0.53], [0.56, 0.43], [0.52, 0.36], [0.44, 0.37], [0.34, 0.44], [0.26, 0.48]]))
      part('snow', blob([[0.48, 0.47], [0.56, 0.45], [0.56, 0.38], [0.5, 0.36], [0.46, 0.4]]))
      deco('inkfill', dot(0.53, 0.42, 0.014))
      add(out, 'twig', dot(0.52, 0.36, 0.03))
      part('snow', limb([[0.38, 0.67, 0.05], [0.32, 0.76, 0.04], [0.36, 0.86, 0.03], [0.44, 0.89, 0.012]]))
      part('roof', blob([[0.3, 0.62], [0.18, 0.64, 1], [0.27, 0.56]]))
      eye(0.43, 0.57)
      deco('accent', dot(0.42, 0.66, 0.03))
      part('roof', limb([[0.26, 0.32, 0.13], [0.27, 0.02, 0.1]]))
      part('roof', limb([[-0.24, 0.34, 0.15], [-0.26, 0.02, 0.1]]))
      deco('inkfill', blob([[0.21, 0.0, 1], [0.33, 0.0, 1], [0.33, 0.05, 1], [0.21, 0.05, 1]]) + blob([[-0.32, 0.0, 1], [-0.2, 0.0, 1], [-0.2, 0.05, 1], [-0.32, 0.05, 1]]))
      // rote Decke mit goldenem Rand und Glocke am Hals
      part('accent', blob([[-0.3, 0.64, 1], [0.06, 0.7, 1], [0.08, 0.42, 1], [-0.28, 0.4, 1]]))
      add(out, 'glow', blob([[-0.29, 0.43, 1], [0.07, 0.45, 1], [0.07, 0.49, 1], [-0.29, 0.47, 1]]))
      swirl(-0.12, 0.54, 0.1)
      collar([[0.2, 0.62], [0.3, 0.44], [0.36, 0.48], [0.26, 0.66]], 0.33, 0.4)
      break
    }
    case 'tiger': {
      part('glow', limb([[-0.44, 0.48, 0.07], [-0.58, 0.52, 0.06], [-0.64, 0.68, 0.05], [-0.58, 0.8, 0.04], [-0.52, 0.78, 0.02]]))
      part('glow', limb([[0.2, 0.3, 0.12], [0.24, 0.02, 0.1]]))
      part('glow', limb([[-0.32, 0.3, 0.14], [-0.38, 0.02, 0.1]]))
      part('glow', blob([[-0.48, 0.4], [-0.42, 0.54], [-0.2, 0.56], [0.08, 0.58], [0.26, 0.56], [0.34, 0.44], [0.3, 0.3], [0.1, 0.26], [-0.2, 0.28], [-0.42, 0.3]]))
      part('glow', blob([[0.24, 0.6], [0.24, 0.72, 1], [0.34, 0.68]]))
      part('glow', blob([[0.22, 0.56], [0.28, 0.68], [0.42, 0.7], [0.52, 0.62], [0.56, 0.52], [0.5, 0.42], [0.38, 0.4], [0.26, 0.46]]))
      part('glow', blob([[0.38, 0.66], [0.42, 0.76, 1], [0.48, 0.66]]))
      part('snow', blob([[0.44, 0.54], [0.56, 0.54], [0.57, 0.46], [0.5, 0.42], [0.43, 0.46]]))
      deco('accent', dot(0.55, 0.53, 0.022))
      eye(0.44, 0.6)
      deco('accent', blob([[0.36, 0.66, 1], [0.42, 0.66, 1], [0.42, 0.675, 1], [0.36, 0.675, 1]]) + blob([[0.365, 0.635, 1], [0.415, 0.635, 1], [0.415, 0.65, 1], [0.365, 0.65, 1]]) + blob([[0.385, 0.625, 1], [0.395, 0.625, 1], [0.395, 0.68, 1], [0.385, 0.68, 1]]))
      add(out, 'twig', line([[0.56, 0.48], [0.7, 0.52]]) + line([[0.56, 0.46], [0.7, 0.42]]))
      part('glow', limb([[0.26, 0.32, 0.13], [0.3, 0.02, 0.11]]))
      part('glow', limb([[-0.26, 0.34, 0.16], [-0.24, 0.02, 0.11]]))
      let stripes = ''
      for (let k = 0; k < 6; k++) {
        const a = -0.4 + k * 0.11
        stripes += blob([[a, 0.55, 1], [a + 0.035, 0.55, 1], [a + 0.05, 0.44], [a + 0.02, 0.36, 1], [a + 0.01, 0.45]])
      }
      stripes += blob([[-0.6, 0.6, 1], [-0.66, 0.66, 1], [-0.62, 0.66]]) + blob([[-0.6, 0.74, 1], [-0.64, 0.79, 1], [-0.58, 0.78]])
      deco('inkfill', stripes)
      break
    }
    case 'hase': {
      part('snow', blob([[0.1, 0.72], [0.06, 0.92], [0.1, 1.06], [0.15, 1.07], [0.18, 0.92], [0.17, 0.74]]))
      part('snow', dot(-0.44, 0.16, 0.08))
      part('snow', blob([[-0.38, 0.0, 1], [-0.46, 0.14], [-0.44, 0.32], [-0.32, 0.48], [-0.12, 0.56], [0.06, 0.54], [0.16, 0.42], [0.16, 0.22], [0.1, 0.0, 1]]))
      add(out, 'ink', line([[0.0, 0.06], [-0.12, 0.26], [-0.28, 0.32], [-0.38, 0.18]]))
      part('snow', blob([[-0.32, 0.0, 1], [-0.32, 0.07], [0.0, 0.08], [0.08, 0.03], [0.06, 0.0, 1]]))
      part('snow', limb([[0.12, 0.3, 0.1], [0.17, 0.12, 0.07], [0.22, 0.02, 0.07]]))
      part('snow', blob([[0.02, 0.62], [0.08, 0.76], [0.2, 0.8], [0.32, 0.74], [0.39, 0.64], [0.36, 0.57], [0.26, 0.53], [0.12, 0.54]]))
      part('snow', blob([[0.16, 0.76], [0.17, 0.94], [0.23, 1.08], [0.29, 1.08], [0.28, 0.92], [0.24, 0.76]]))
      deco('blossom', blob([[0.2, 0.8], [0.21, 0.94], [0.25, 1.03], [0.26, 0.92], [0.23, 0.8]]))
      eye(0.27, 0.69)
      deco('blossom', dot(0.375, 0.625, 0.022))
      add(out, 'twig', line([[0.37, 0.6], [0.5, 0.64]]) + line([[0.37, 0.59], [0.5, 0.55]]))
      swirl(-0.24, 0.34, 0.1)
      collar([[0.08, 0.56], [0.3, 0.52], [0.3, 0.48], [0.08, 0.51]], 0.2, 0.45)
      break
    }
    case 'schlange': {
      const ring = (cx: number, cy: number, rx: number, ry: number) =>
        blob([[cx - rx, cy], [cx - rx * 0.7, cy + ry], [cx, cy + ry * 1.2], [cx + rx * 0.7, cy + ry], [cx + rx, cy], [cx + rx * 0.7, cy - ry], [cx, cy - ry * 1.2], [cx - rx * 0.7, cy - ry]])
      part('leaf', ring(0, 0.09, 0.42, 0.09))
      part('leaf', ring(0.02, 0.24, 0.34, 0.08))
      part('leaf', ring(0.04, 0.37, 0.24, 0.07))
      part('leaf', limb([[0.12, 0.38, 0.1], [0.2, 0.52, 0.09], [0.14, 0.66, 0.085], [0.2, 0.76, 0.08]]))
      part('leaf', blob([[0.14, 0.8], [0.22, 0.86], [0.36, 0.82], [0.42, 0.76, 1], [0.34, 0.72], [0.2, 0.72]]))
      eye(0.28, 0.8)
      add(out, 'spark-red', line([[0.42, 0.76], [0.5, 0.76]]) + line([[0.5, 0.76], [0.55, 0.79]]) + line([[0.5, 0.76], [0.55, 0.73]]))
      let dia = ''
      for (const [cx, cy, rx, n] of [[0, 0.09, 0.42, 7], [0.02, 0.24, 0.34, 5], [0.04, 0.37, 0.24, 3]] as const)
        for (let k = 0; k < n; k++) {
          const a = cx - rx * 0.75 + (rx * 1.5 * (k + 0.5)) / n
          dia += blob([[a, cy + 0.04, 1], [a + 0.035, cy, 1], [a, cy - 0.04, 1], [a - 0.035, cy, 1]])
        }
      deco('glow', dia)
      add(out, 'twig', line([[0.15, 0.44], [0.22, 0.5]]) + line([[0.18, 0.58], [0.24, 0.62]]) + line([[0.12, 0.68], [0.19, 0.72]]))
      break
    }
    case 'pferd': {
      part('glow', limb([[-0.3, 0.36, 0.1], [-0.38, 0.18, 0.06], [-0.32, 0.03, 0.05]]))
      part('glow', limb([[0.24, 0.42, 0.09], [0.4, 0.36, 0.06], [0.42, 0.22, 0.05]]))
      part('accent', limb([[-0.42, 0.56, 0.07], [-0.56, 0.5, 0.09], [-0.62, 0.32, 0.06], [-0.58, 0.18, 0.02]]))
      part('glow', blob([[-0.46, 0.46], [-0.38, 0.6], [-0.1, 0.62], [0.18, 0.64], [0.32, 0.56], [0.34, 0.42], [0.2, 0.34], [-0.1, 0.34], [-0.36, 0.36]]))
      part('glow', limb([[0.18, 0.52, 0.22], [0.3, 0.72, 0.15], [0.38, 0.86, 0.12]]))
      part('glow', blob([[0.36, 0.93, 1], [0.37, 1.04, 1], [0.42, 0.96]]))
      part('glow', blob([[0.3, 0.9], [0.4, 0.97], [0.5, 0.9], [0.62, 0.78], [0.65, 0.72], [0.6, 0.68], [0.48, 0.72], [0.36, 0.78]]))
      part('accent', blob([[0.12, 0.62], [0.2, 0.76], [0.3, 0.92], [0.34, 1.0, 1], [0.24, 0.92], [0.16, 0.86, 1], [0.16, 0.78], [0.06, 0.72, 1], [0.08, 0.64]]))
      eye(0.47, 0.85)
      deco('inkfill', dot(0.61, 0.73, 0.015))
      add(out, 'twig', line([[0.42, 0.74], [0.5, 0.86], [0.38, 0.9]]) + line([[0.5, 0.86], [0.6, 0.76]]))
      part('glow', limb([[-0.36, 0.44, 0.14], [-0.22, 0.22, 0.07], [-0.24, 0.03, 0.05]]))
      part('glow', limb([[0.24, 0.42, 0.1], [0.22, 0.2, 0.06], [0.24, 0.03, 0.05]]))
      deco('inkfill', blob([[-0.29, 0.0, 1], [-0.19, 0.0, 1], [-0.2, 0.05, 1], [-0.28, 0.05, 1]]) + blob([[0.19, 0.0, 1], [0.29, 0.0, 1], [0.28, 0.05, 1], [0.2, 0.05, 1]]) + blob([[0.38, 0.17, 1], [0.47, 0.2, 1], [0.45, 0.25, 1], [0.37, 0.22, 1]]))
      part('accent', blob([[-0.18, 0.62, 1], [0.1, 0.63, 1], [0.08, 0.44, 1], [-0.16, 0.44, 1]]))
      add(out, 'glow', blob([[-0.17, 0.46, 1], [0.08, 0.46, 1], [0.08, 0.5, 1], [-0.17, 0.5, 1]]))
      swirl(-0.04, 0.55, 0.07)
      break
    }
    case 'ziege': {
      part('snow', limb([[0.16, 0.34, 0.08], [0.16, 0.02, 0.06]]))
      part('snow', limb([[-0.28, 0.34, 0.09], [-0.3, 0.02, 0.06]]))
      part('snow', blob([[-0.4, 0.56], [-0.46, 0.64, 1], [-0.42, 0.52]]))
      part('snow', blob([[-0.42, 0.44], [-0.36, 0.58], [-0.1, 0.6], [0.12, 0.6], [0.22, 0.5], [0.2, 0.36], [0.0, 0.32], [-0.3, 0.34]]))
      let wool = ''
      for (let k = 0; k < 5; k++) wool += line([[-0.34 + k * 0.11, 0.5], [-0.3 + k * 0.11, 0.54], [-0.26 + k * 0.11, 0.5]])
      add(out, 'twig', wool)
      part('snow', blob([[0.1, 0.56], [0.16, 0.74], [0.24, 0.82], [0.32, 0.78], [0.4, 0.66], [0.38, 0.6], [0.3, 0.6], [0.24, 0.52]]))
      part('snow', blob([[0.34, 0.62], [0.36, 0.48, 1], [0.29, 0.58]]))
      part('glow', limb([[0.2, 0.8, 0.06], [0.14, 0.92, 0.05], [0.04, 0.93, 0.04], [0.0, 0.84, 0.03], [0.06, 0.78, 0.012]]))
      part('snow', blob([[0.18, 0.74], [0.06, 0.7, 1], [0.16, 0.68]]))
      eye(0.28, 0.72)
      deco('inkfill', dot(0.39, 0.63, 0.014))
      part('snow', limb([[0.18, 0.36, 0.09], [0.2, 0.02, 0.06]]))
      part('snow', limb([[-0.24, 0.38, 0.1], [-0.22, 0.02, 0.06]]))
      deco('inkfill', blob([[0.17, 0.0, 1], [0.23, 0.0, 1], [0.23, 0.04, 1], [0.17, 0.04, 1]]) + blob([[-0.25, 0.0, 1], [-0.19, 0.0, 1], [-0.19, 0.04, 1], [-0.25, 0.04, 1]]))
      collar([[0.12, 0.58], [0.24, 0.5], [0.27, 0.54], [0.15, 0.62]], 0.24, 0.46)
      part('accent', blob([[-0.2, 0.6, 1], [0.02, 0.61, 1], [0.0, 0.42, 1], [-0.18, 0.4, 1]]))
      deco('glow', blob([[-0.12, 0.56, 1], [-0.05, 0.5, 1], [-0.12, 0.44, 1], [-0.19, 0.5, 1]]))
      break
    }
    case 'affe': {
      part('glow', limb([[-0.18, 0.08, 0.05], [-0.4, 0.08, 0.045], [-0.52, 0.24, 0.04], [-0.46, 0.4, 0.03], [-0.38, 0.38, 0.015]]))
      part('glow', blob([[-0.22, 0.02], [-0.28, 0.24], [-0.2, 0.46], [-0.04, 0.54], [0.1, 0.48], [0.14, 0.3], [0.1, 0.06], [0.0, 0.0, 1], [-0.16, 0.0, 1]]))
      part('glow', limb([[0.0, 0.16, 0.14], [0.18, 0.22, 0.1], [0.2, 0.04, 0.08]]))
      part('glow', blob([[0.14, 0.0, 1], [0.14, 0.05], [0.3, 0.06], [0.32, 0.0, 1]]))
      part('glow', dot(-0.14, 0.72, 0.06))
      deco('blossom', dot(-0.14, 0.72, 0.03))
      part('glow', blob([[-0.14, 0.7], [-0.1, 0.84], [0.02, 0.9], [0.14, 0.84], [0.18, 0.72], [0.12, 0.58], [0.0, 0.54], [-0.1, 0.58]]))
      part('snow', blob([[-0.05, 0.78], [0.03, 0.8], [0.13, 0.78], [0.15, 0.68], [0.08, 0.59], [-0.02, 0.62]]))
      eye(0.03, 0.73)
      eye(0.11, 0.73)
      add(out, 'ink', line([[0.04, 0.64], [0.08, 0.63], [0.12, 0.65]]))
      part('accent', blob([[-0.22, 0.44], [-0.2, 0.52], [-0.04, 0.56], [0.1, 0.5], [0.12, 0.42], [-0.05, 0.46]]))
      part('glow', limb([[-0.04, 0.44, 0.09], [0.14, 0.36, 0.07], [0.26, 0.42, 0.06]]))
      part('blossom', blob([[0.24, 0.42], [0.28, 0.52], [0.36, 0.54, 1], [0.38, 0.44], [0.32, 0.36], [0.26, 0.36]]))
      part('leaf', blob([[0.34, 0.52], [0.42, 0.58], [0.44, 0.52, 1]]))
      break
    }
    case 'hahn': {
      const tips: [number, number, number, number][] = [
        [-0.26, 0.84, -0.32, 1.0],
        [-0.36, 0.8, -0.46, 0.92],
        [-0.44, 0.68, -0.56, 0.76],
        [-0.46, 0.54, -0.58, 0.58],
      ]
      tips.forEach(([mx, my, tx, ty], k) => part(k % 2 ? 'glow' : 'accent', limb([[-0.14, 0.5, 0.1], [mx, my, 0.08], [tx, ty, 0.025]])))
      part('glow', limb([[0.02, 0.3, 0.05], [0.0, 0.04, 0.03]]))
      add(out, 'ink', line([[0.0, 0.02], [0.08, 0.0]]) + line([[0.0, 0.02], [-0.06, 0.0]]))
      part('glow', blob([[-0.22, 0.5], [-0.1, 0.6], [0.08, 0.58], [0.2, 0.5], [0.24, 0.38], [0.14, 0.28], [-0.04, 0.26], [-0.2, 0.34]]))
      part('accent', blob([[0.06, 0.52], [0.08, 0.72], [0.14, 0.86], [0.22, 0.9], [0.3, 0.86], [0.32, 0.78], [0.28, 0.66], [0.26, 0.5]]))
      part('accent', blob([[0.14, 0.87], [0.15, 0.97, 1], [0.19, 0.92], [0.22, 0.99, 1], [0.25, 0.92], [0.29, 0.96, 1], [0.31, 0.85]]))
      part('glow', blob([[0.31, 0.82, 1], [0.41, 0.79, 1], [0.31, 0.76, 1]]))
      part('accent', blob([[0.28, 0.75], [0.3, 0.66], [0.26, 0.64], [0.25, 0.72]]))
      part('glow', blob([[0.14, 0.84], [0.22, 0.86], [0.27, 0.8], [0.22, 0.74], [0.15, 0.76]]))
      eye(0.22, 0.81)
      part('glow', blob([[-0.14, 0.5], [0.06, 0.52], [0.14, 0.44], [0.04, 0.36], [-0.12, 0.38, 1]]))
      add(out, 'twig', line([[-0.08, 0.48], [0.06, 0.42]]) + line([[-0.06, 0.44], [0.04, 0.38]]))
      part('glow', limb([[0.1, 0.3, 0.05], [0.12, 0.04, 0.03]]))
      add(out, 'ink', line([[0.12, 0.02], [0.2, 0.0]]) + line([[0.12, 0.02], [0.06, 0.0]]))
      break
    }
    case 'hund': {
      part('glow', limb([[-0.28, 0.24, 0.07], [-0.42, 0.36, 0.06], [-0.36, 0.5, 0.05], [-0.26, 0.46, 0.03]]))
      part('glow', blob([[-0.3, 0.0, 1], [-0.36, 0.2], [-0.28, 0.4], [-0.1, 0.52], [0.06, 0.56], [0.16, 0.46], [0.18, 0.26], [0.2, 0.0, 1]]))
      add(out, 'ink', line([[0.02, 0.06], [-0.1, 0.26], [-0.26, 0.28], [-0.32, 0.14]]))
      part('glow', blob([[-0.24, 0.0, 1], [-0.24, 0.06], [0.02, 0.06], [0.06, 0.0, 1]]))
      part('glow', limb([[0.1, 0.42, 0.09], [0.14, 0.04, 0.07]]))
      part('glow', blob([[0.1, 0.0, 1], [0.1, 0.05], [0.24, 0.05], [0.25, 0.0, 1]]))
      part('glow', blob([[0.0, 0.64], [0.04, 0.78], [0.16, 0.84], [0.28, 0.8], [0.34, 0.7], [0.44, 0.66], [0.45, 0.58, 1], [0.32, 0.54], [0.14, 0.54]]))
      part('roof', blob([[0.1, 0.82], [0.02, 0.8], [-0.02, 0.64], [0.04, 0.6], [0.14, 0.74]]))
      deco('inkfill', dot(0.44, 0.63, 0.026))
      eye(0.27, 0.72)
      add(out, 'ink', line([[0.36, 0.57], [0.42, 0.58]]))
      collar([[0.02, 0.56], [0.24, 0.52], [0.25, 0.47], [0.03, 0.5]], 0.15, 0.43)
      break
    }
    case 'schwein': {
      part('blossom', limb([[0.18, 0.24, 0.12], [0.18, 0.02, 0.1]]))
      part('blossom', limb([[-0.3, 0.24, 0.12], [-0.3, 0.02, 0.1]]))
      add(out, 'ink', line([[-0.44, 0.44], [-0.53, 0.5], [-0.55, 0.42], [-0.48, 0.42], [-0.52, 0.54]]))
      part('blossom', blob([[-0.46, 0.4], [-0.38, 0.6], [-0.1, 0.7], [0.18, 0.66], [0.34, 0.52], [0.36, 0.36], [0.2, 0.22], [-0.1, 0.2], [-0.38, 0.24]]))
      part('blossom', blob([[0.2, 0.6], [0.34, 0.64], [0.46, 0.54], [0.5, 0.44], [0.42, 0.34], [0.26, 0.32], [0.18, 0.44]]))
      part('blossom', blob([[0.46, 0.52], [0.55, 0.53], [0.57, 0.44], [0.5, 0.4], [0.45, 0.44]]))
      deco('inkfill', dot(0.52, 0.48, 0.012) + dot(0.55, 0.46, 0.012))
      part('accent', blob([[0.26, 0.62], [0.3, 0.76, 1], [0.4, 0.62]]))
      eye(0.38, 0.52)
      part('blossom', limb([[0.24, 0.26, 0.12], [0.26, 0.02, 0.1]]))
      part('blossom', limb([[-0.22, 0.26, 0.13], [-0.22, 0.02, 0.1]]))
      deco('inkfill', blob([[0.2, 0.0, 1], [0.32, 0.0, 1], [0.32, 0.04, 1], [0.2, 0.04, 1]]) + blob([[-0.28, 0.0, 1], [-0.16, 0.0, 1], [-0.16, 0.04, 1], [-0.28, 0.04, 1]]))
      // Goldmünzen und 福 auf der Flanke
      part('glow', dot(-0.24, 0.42, 0.07))
      deco('accent', blob([[-0.26, 0.4, 1], [-0.22, 0.4, 1], [-0.22, 0.44, 1], [-0.26, 0.44, 1]]))
      part('accent', blob([[0.0, 0.58, 1], [0.1, 0.48, 1], [0.0, 0.38, 1], [-0.1, 0.48, 1]]))
      swirl(-0.12, 0.62, 0.07)
      break
    }
  }
}

/**
 * Drachenlaterne (龙灯) auf Stangen: Leib als Schlauch in Wellen mit Schuppenreihen, hellem Bauch und roten Rückenflossen,
 * vier Beine mit Krallen; Kopf mit Geweih, offenem Maul, Zähnen, Bart und langen Barteln, rote Mähne; vorn die
 * Flammenperle auf eigener Stange, hinten eine Schwanzflosse. Boden bei y, Leibdicke aus s
 */
function dragonLantern(c: Ctx, x0: number, x1: number, y: number, s: number) {
  const { out } = c
  const N = 48
  const mid = (k: number) => {
    const t = k / N
    return { x: x0 + (x1 - x0) * t, y: y - s * (0.66 + 0.17 * Math.sin(t * Math.PI * 2.4 + 0.6)), w: s * (0.26 - 0.17 * t) }
  }
  const js = Array.from({ length: N + 1 }, (_, k) => mid(k))
  // Stangen in den Boden, die Perle vorn
  let poles = ''
  for (const k of [4, 14, 24, 34, 44]) poles += `M${f(js[k].x)} ${f(js[k].y)} V${f(y)}`
  const px = x0 - s * 0.62
  const py = y - s * 0.95
  poles += `M${f(px)} ${f(py)} V${f(y)}`
  add(out, 'halo', `M${f(x0 - s * 0.9)} ${f(y)} Q${f((x0 + x1) / 2)} ${f(y - s * 2.2)} ${f(x1 + s * 0.5)} ${f(y)} Z`)
  add(out, 'ink', poles)
  // Beine: Oberschenkel, Unterschenkel, Fuß mit drei Krallen
  const leg = (k: number, far: boolean) => {
    const p = js[k]
    const front = k < N / 2
    const a = { x: p.x, y: p.y + p.w * 0.1 }
    const b = { x: p.x + (front ? s * 0.08 : -s * 0.1), y: p.y + p.w * 0.5 + s * 0.1 }
    const e = { x: p.x + (front ? -s * 0.08 : s * 0.02), y: p.y + p.w * 0.5 + s * 0.2 }
    const d = tube([
      { x: a.x, y: a.y, w: p.w * 0.75 },
      { x: b.x, y: b.y, w: p.w * 0.5 },
      { x: e.x, y: e.y, w: p.w * 0.36 },
    ])
    add(out, far ? 'glow' : 'glow', d)
    add(out, 'ink', d)
    let claws = ''
    for (const q of [-1, 0, 1]) claws += `M${f(e.x)} ${f(e.y)} q${f(-s * 0.05 + q * s * 0.02)} ${f(s * 0.02)} ${f(-s * 0.06 + q * s * 0.04)} ${f(s * 0.07)}`
    add(out, 'ink', claws)
  }
  leg(12, true)
  leg(32, true)
  // Rückenflossen
  let fins = ''
  for (let k = 2; k < N - 2; k += 2) {
    const p = js[k]
    const q = js[k + 2]
    fins += `M${f(p.x)} ${f(p.y - p.w * 0.45)} Q${f(p.x + s * 0.02)} ${f(p.y - p.w * 0.45 - s * 0.1)} ${f(q.x + s * 0.02)} ${f(q.y - q.w * 0.5 - s * 0.12)} Q${f(q.x - s * 0.01)} ${f(q.y - q.w * 0.5 - s * 0.04)} ${f(q.x)} ${f(q.y - q.w * 0.45)} Z`
  }
  add(out, 'accent', fins)
  add(out, 'ink', fins)
  const body = tube(js)
  add(out, 'glow', body)
  // heller Bauch mit Querplatten
  const belly = tube(js.map((p) => ({ x: p.x, y: p.y + p.w * 0.3, w: p.w * 0.36 })))
  add(out, 'wall', belly)
  let plates = ''
  for (let k = 1; k < N; k++) {
    const p = js[k]
    plates += `M${f(p.x)} ${f(p.y + p.w * 0.13)} v${f(p.w * 0.34)}`
  }
  add(out, 'twig', plates)
  // Schuppen in zwei Reihen
  let scales = ''
  for (let k = 1; k < N - 1; k++) {
    const p = js[k]
    const rr = p.w * 0.17
    for (const off of k % 2 ? [-0.28] : [-0.05]) scales += `M${f(p.x - rr)} ${f(p.y + p.w * off)} a${f(rr)} ${f(rr)} 0 0 0 ${f(rr * 2)} 0`
  }
  add(out, 'twig', scales)
  // rote Punkte am Rücken
  let dots = ''
  for (let k = 3; k < N - 2; k += 4) dots += circle(js[k].x, js[k].y - js[k].w * 0.3, js[k].w * 0.07)
  add(out, 'accent', dots)
  add(out, 'ink', body)
  leg(6, false)
  leg(26, false)
  // Schwanzflosse
  const t = js[N]
  const tail = smooth([
    [t.x - s * 0.02, t.y - t.w * 0.4],
    [t.x + s * 0.14, t.y - s * 0.22, 1],
    [t.x + s * 0.1, t.y - s * 0.06],
    [t.x + s * 0.26, t.y - s * 0.08, 1],
    [t.x + s * 0.12, t.y + s * 0.04],
    [t.x + s * 0.2, t.y + s * 0.16, 1],
    [t.x - s * 0.02, t.y + t.w * 0.4],
  ])
  add(out, 'accent', tail)
  add(out, 'ink', tail)
  // Kopf nach links, Hals bei js[0]
  const h = js[0]
  const u = s * 0.56
  const { blob, line, limb, dot, part, deco } = figurePen(c, h.x + s * 0.04, h.y, u / 1, -1)
  part('accent', blob([[-0.05, 0.3], [-0.3, 0.6, 1], [-0.1, 0.42], [-0.42, 0.34, 1], [-0.14, 0.2], [-0.44, 0.02, 1], [-0.1, 0.0], [-0.34, -0.26, 1], [0.0, -0.14], [0.1, 0.1]]))
  part('glow', limb([[0.18, 0.28, 0.07], [0.08, 0.56, 0.05], [-0.06, 0.74, 0.03]]))
  part('glow', limb([[0.08, 0.5, 0.035], [0.2, 0.66, 0.02]]))
  deco('accent', blob([[0.26, 0.06], [0.84, 0.14], [0.9, 0.04], [0.3, -0.04]]))
  part('glow', blob([[0.2, -0.02], [0.5, 0.0], [0.8, -0.01], [0.9, -0.08, 1], [0.7, -0.15], [0.4, -0.17], [0.15, -0.1]]))
  part('glow', blob([[-0.02, 0.24], [0.2, 0.38], [0.44, 0.34], [0.68, 0.28], [0.9, 0.3], [1.02, 0.24, 1], [0.98, 0.14], [0.8, 0.1], [0.5, 0.08], [0.24, 0.04], [0.02, -0.04]]))
  part('glow', dot(0.92, 0.3, 0.07))
  part('glow', limb([[0.28, 0.32, 0.07], [0.2, 0.62, 0.05], [0.04, 0.84, 0.03]]))
  part('glow', limb([[0.2, 0.56, 0.035], [0.34, 0.72, 0.02]]))
  let teeth = ''
  for (let k = 0; k < 5; k++) {
    const a = 0.4 + k * 0.1
    teeth += blob([[a, 0.085, 1], [a + 0.03, 0.02, 1], [a + 0.06, 0.08, 1]]) + blob([[a + 0.04, -0.005, 1], [a + 0.07, 0.06, 1], [a + 0.1, 0.0, 1]])
  }
  deco('snow', teeth)
  part('snow', blob([[0.36, 0.26], [0.42, 0.31], [0.5, 0.28], [0.46, 0.22], [0.39, 0.22]]))
  deco('inkfill', dot(0.44, 0.26, 0.022))
  part('accent', blob([[0.3, 0.32], [0.44, 0.38], [0.56, 0.34, 1], [0.44, 0.34]]))
  part('accent', blob([[0.32, -0.14], [0.4, -0.4, 1], [0.48, -0.16]]))
  add(out, 'ink', line([[0.96, 0.2], [1.12, 0.36], [1.3, 0.42], [1.46, 0.34]]) + line([[0.9, 0.1], [1.06, -0.08], [1.24, -0.2], [1.36, -0.36]]))
  // Flammenperle
  let flames = ''
  for (const a of [-2.6, -2.05, -1.55, -1.05, -0.5]) {
    const R = s * 0.1
    const L = s * (0.2 + (a === -1.55 ? 0.08 : 0))
    const bx = Math.cos(a)
    const by = Math.sin(a)
    flames += smooth([
      [px + Math.cos(a - 0.45) * R, py + Math.sin(a - 0.45) * R],
      [px + bx * (R + L * 0.5) + by * s * 0.03, py + by * (R + L * 0.5) - bx * s * 0.03],
      [px + bx * (R + L) - by * s * 0.04, py + by * (R + L) + bx * s * 0.04, 1],
      [px + bx * (R + L * 0.45), py + by * (R + L * 0.45)],
      [px + Math.cos(a + 0.45) * R, py + Math.sin(a + 0.45) * R],
    ])
  }
  add(out, 'glow', flames)
  add(out, 'ink', flames)
  add(out, 'accent', circle(px, py, s * 0.1))
  add(out, 'ink', circle(px, py, s * 0.1))
  add(out, 'spark', `M${f(px - s * 0.05)} ${f(py - s * 0.03)} a${f(s * 0.05)} ${f(s * 0.05)} 0 0 1 ${f(s * 0.06)} ${f(-s * 0.03)}`)
}

/** Wandelgang (长廊) am Ufer: rote Säulen, bemalter Balken mit Feldern, Ziegeldach mit Firstlinie, je Feld eine Laterne */
function corridor(c: Ctx, x: number, y: number, w: number) {
  const { H, out } = c
  const h = H * 0.07
  const n = Math.max(3, Math.round(w / (H * 0.055)))
  const bw = w / n
  add(out, 'wall', rect(x - H * 0.006, y - H * 0.008, w + H * 0.012, H * 0.008))
  let cols = ''
  let rail = ''
  for (let k = 0; k <= n; k++) cols += rect(x + k * bw - H * 0.003, y - h, H * 0.006, h - H * 0.008)
  for (let k = 0; k < n; k++) rail += `M${f(x + k * bw)} ${f(y - H * 0.022)} h${f(bw)} M${f(x + k * bw + bw / 2)} ${f(y - H * 0.022)} v${f(H * 0.014)}`
  add(out, 'accent', cols)
  add(out, 'twig', rail)
  // bemalter Balken: blaugrüne Felder mit goldenem Rand
  add(out, 'water', rect(x, y - h - H * 0.014, w, H * 0.014))
  let frames = ''
  for (let k = 0; k < n; k++) frames += rect(x + k * bw + bw * 0.2, y - h - H * 0.011, bw * 0.6, H * 0.008)
  add(out, 'glow', frames)
  add(out, 'roof', `M${f(x - H * 0.02)} ${f(y - h - H * 0.012)} L${f(x + H * 0.01)} ${f(y - h - H * 0.042)} H${f(x + w - H * 0.01)} L${f(x + w + H * 0.02)} ${f(y - h - H * 0.012)} Z`)
  add(out, 'ink', `M${f(x + H * 0.01)} ${f(y - h - H * 0.042)} H${f(x + w - H * 0.01)}`)
  let tiles = ''
  for (let tx = x; tx < x + w; tx += H * 0.009) tiles += `M${f(tx)} ${f(y - h - H * 0.014)} l${f(H * 0.004)} ${f(-H * 0.024)}`
  add(out, 'twig', tiles)
  let lan = ''
  let gold = ''
  for (let k = 0; k < n; k++) {
    const l = hangLantern(x + k * bw + bw / 2, y - h - H * 0.004, H * 0.03)
    lan += l.red
    gold += l.gold
  }
  add(out, 'accent', lan)
  add(out, 'glow', gold)
}

/** Ehrentor (牌楼) mit vier roten Pfosten, bemalten Balken, drei Dächern und Laternen in den Durchgängen */
function lanternGate(c: Ctx, cx: number, y: number, w: number) {
  const { H, out } = c
  const h = w * 0.62
  let posts = ''
  for (const k of [-0.46, -0.17, 0.17, 0.46]) posts += rect(cx + k * w - H * 0.006, y - h, H * 0.012, h)
  let bases = ''
  for (const k of [-0.46, -0.17, 0.17, 0.46]) bases += rect(cx + k * w - H * 0.012, y - H * 0.018, H * 0.024, H * 0.018)
  add(out, 'wall', bases)
  add(out, 'accent', posts)
  add(out, 'water', rect(cx - w * 0.5, y - h * 0.84, w, h * 0.07) + rect(cx - w * 0.2, y - h * 1.02, w * 0.4, h * 0.14))
  add(out, 'glow', rect(cx - w * 0.5, y - h * 0.84, w, h * 0.016) + rect(cx - w * 0.12, y - h * 1.0, w * 0.24, h * 0.1))
  add(out, 'accent', rect(cx - w * 0.06, y - h * 0.985, w * 0.12, h * 0.07))
  add(out, 'roof', roof(cx, y - h * 1.02, w * 0.5, w * 0.16) + roof(cx - w * 0.32, y - h * 0.82, w * 0.36, w * 0.12) + roof(cx + w * 0.32, y - h * 0.82, w * 0.36, w * 0.12))
  let lan = ''
  let gold = ''
  for (const k of [-0.315, 0, 0.315]) {
    const l = hangLantern(cx + k * w, y - h * 0.77, k ? H * 0.035 : H * 0.05)
    lan += l.red
    gold += l.gold
  }
  add(out, 'accent', lan)
  add(out, 'glow', gold)
}

/** Zweistöckiges Teehaus am See: hölzernes Untergeschoss mit hellen Gitterfenstern, Galerie mit Geländer, zwei Dächer */
function lakeTeahouse(c: Ctx, x: number, y: number, w: number) {
  const { H, out } = c
  const h1 = H * 0.065
  const h2 = H * 0.05
  add(out, 'wall', rect(x - H * 0.008, y - H * 0.008, w + H * 0.016, H * 0.008))
  add(out, 'arch-far', rect(x, y - h1, w, h1 - H * 0.008))
  const n = Math.max(3, Math.round(w / (H * 0.04)))
  let lit = ''
  let lat = ''
  for (let k = 0; k < n; k++) {
    const wx = x + (w * k) / n + H * 0.005
    const ww = w / n - H * 0.01
    lit += rect(wx, y - h1 + H * 0.01, ww, h1 - H * 0.026)
    lat += `M${f(wx + ww / 2)} ${f(y - h1 + H * 0.01)} v${f(h1 - H * 0.026)} M${f(wx)} ${f(y - h1 / 2)} h${f(ww)}`
  }
  add(out, 'glow', lit)
  add(out, 'twig', lat)
  add(out, 'roof', roof(x + w / 2, y - h1, w * 1.16, H * 0.035))
  const x2 = x + w * 0.14
  const w2 = w * 0.72
  const y2 = y - h1 - H * 0.03
  add(out, 'arch-far', rect(x2, y2 - h2, w2, h2))
  let lit2 = ''
  for (let k = 0; k < 3; k++) lit2 += rect(x2 + w2 * (0.1 + k * 0.3), y2 - h2 * 0.8, w2 * 0.2, h2 * 0.55)
  add(out, 'glow', lit2)
  let rail = `M${f(x2 - H * 0.01)} ${f(y2 - H * 0.016)} H${f(x2 + w2 + H * 0.01)}`
  for (let px = x2 - H * 0.008; px < x2 + w2 + H * 0.01; px += H * 0.012) rail += `M${f(px)} ${f(y2 - H * 0.016)} V${f(y2)}`
  add(out, 'twig', rail)
  add(out, 'roof', roof(x2 + w2 / 2, y2 - h2, w2 * 1.3, H * 0.05))
  add(out, 'accent', rect(x2 + w2 * 0.35, y2 - h2 - H * 0.004, w2 * 0.3, H * 0.012))
  const l = hangLantern(x - H * 0.004, y - h1 - H * 0.004, H * 0.03)
  const l2 = hangLantern(x + w + H * 0.004, y - h1 - H * 0.004, H * 0.03)
  add(out, 'accent', l.red + l2.red)
  add(out, 'glow', l.gold + l2.gold)
}

/** Pavillon auf einem Felssockel: Taihu-Steine, rote Säulen, doppeltes Dach mit Spitze, Licht unter dem Dach */
function rockPavilion(c: Ctx, cx: number, y: number, w: number) {
  const { H, out } = c
  const rh = H * 0.05
  const rock = smooth([
    [cx - w * 0.7, y, 1],
    [cx - w * 0.62, y - rh * 0.6],
    [cx - w * 0.4, y - rh * 0.85],
    [cx - w * 0.1, y - rh],
    [cx + w * 0.3, y - rh * 0.95],
    [cx + w * 0.58, y - rh * 0.7],
    [cx + w * 0.72, y, 1],
  ])
  add(out, 'arch', rock)
  add(out, 'twig', `M${f(cx - w * 0.4)} ${f(y - rh * 0.5)} q${f(w * 0.1)} ${f(-rh * 0.2)} ${f(w * 0.2)} 0 M${f(cx + w * 0.15)} ${f(y - rh * 0.4)} q${f(w * 0.12)} ${f(-rh * 0.25)} ${f(w * 0.24)} ${f(-rh * 0.05)}`)
  const base = y - rh * 0.95
  const ph = w * 0.55
  add(out, 'wall', rect(cx - w * 0.45, base - H * 0.008, w * 0.9, H * 0.008))
  add(out, 'halo', circle(cx, base - ph * 0.5, w * 0.45))
  add(out, 'accent', rect(cx - w * 0.38, base - ph, w * 0.05, ph) + rect(cx + w * 0.33, base - ph, w * 0.05, ph) + rect(cx - w * 0.025, base - ph, w * 0.05, ph * 0.3))
  add(out, 'twig', `M${f(cx - w * 0.36)} ${f(base - H * 0.018)} H${f(cx + w * 0.36)}`)
  add(out, 'roof', roof(cx, base - ph + H * 0.004, w * 1.15, w * 0.24) + roof(cx, base - ph - w * 0.2, w * 0.66, w * 0.2))
  add(out, 'accent', `M${f(cx - H * 0.004)} ${f(base - ph - w * 0.38)} L${f(cx)} ${f(base - ph - w * 0.5)} L${f(cx + H * 0.004)} ${f(base - ph - w * 0.38)} Z`)
  const l = hangLantern(cx, base - ph + H * 0.004, H * 0.032)
  add(out, 'accent', l.red)
  add(out, 'glow', l.gold)
}

/** Hof am Ufer: graue Mauer mit Tor (Spruchbänder, 福), Hallendach dahinter, rote Laternen am Tor */
function festYard(c: Ctx, x: number, y: number, w: number) {
  const { H, out } = c
  const wh = H * 0.055
  add(out, 'arch-far', rect(x, y - wh, w, wh))
  add(out, 'roof', `M${f(x - H * 0.006)} ${f(y - wh)} L${f(x)} ${f(y - wh - H * 0.014)} H${f(x + w)} L${f(x + w + H * 0.006)} ${f(y - wh)} Z`)
  add(out, 'roof', roof(x + w * 0.3, y - wh - H * 0.012, w * 0.5, H * 0.045) + roof(x + w * 0.78, y - wh - H * 0.012, w * 0.4, H * 0.04))
  const gx = x + w * 0.56
  const g = festiveDoor(gx, y, H * 0.06, H * 0.08)
  add(out, 'wall', g.wall)
  add(out, 'inkfill', g.door)
  add(out, 'accent', g.red)
  add(out, 'roof', g.roof)
  let lan = ''
  let gold = ''
  for (const k of [-1, 1]) {
    const l = hangLantern(gx + k * H * 0.04, y - H * 0.085, H * 0.03)
    lan += l.red
    gold += l.gold
  }
  add(out, 'accent', lan)
  add(out, 'glow', gold)
  let win = ''
  for (const wx of [x + w * 0.14, x + w * 0.84]) win += rect(wx - H * 0.012, y - wh * 0.7, H * 0.024, wh * 0.36)
  add(out, 'glow', win)
}

/** Steinerne Bogenbrücke über einen Zufluss, mit Laternenpfosten am Geländer */
function lanternBridge(c: Ctx, cx: number, y: number, w: number) {
  const { H, out } = c
  add(out, 'wall', archBridge(cx, y, w))
  add(out, 'twig', archRail(cx, y, w))
  add(out, 'ink', archMirror(cx, y, w))
  let lights = ''
  for (const k of [-0.42, 0.42]) {
    const lx = cx + k * w
    add(out, 'ink', `M${f(lx)} ${f(y - w * 0.04)} V${f(y - w * 0.04 - H * 0.04)}`)
    lights += circle(lx, y - w * 0.04 - H * 0.045, H * 0.009)
  }
  add(out, 'glow', lights)
}

/**
 * HSK 5, Neujahr und die zwölf Tiere: Laternenfest in der Neujahrsnacht im Park am See. Hinten am Ufer im Wechsel ein
 * Wandelgang mit Laternen, das Ehrentor, ein Teehaus, ein Pavillon auf Felsen, eine Bogenbrücke und ein Hof mit
 * Festtor, dazwischen Weiden mit Lichterketten und Kiefern; fern eine Pagode auf dem Hügel und Feuerwerk. Vorn am
 * Ufer die Laternenschau: der große Drache mit der Perle und die Tierkreistiere auf Lotossockeln. Unten Trommler,
 * Kinder mit Laternen, die Familie auf dem Heimweg und ein Stand mit Teigtaschen
 */
function tierlaternen(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.56)} H-20 Z`)
  add(out, 'moon', crescentMoon(W * 0.8, H * 0.1, H * 0.03))
  let stars = ''
  for (let k = 0; k < W / 50; k++) stars += circle(r() * W, H * (0.02 + r() * 0.24), 0.8 + r() * 0.6)
  add(out, 'star', stars)
  mountains(c, 'far2', 'sanft', { base: 0.37, top: 0.26, vary: 0.05, wide: [1.2, 2], gap: [-0.3, 0.1], shoulders: 2 })
  // Feuerwerk über den Hügeln
  for (let x = W * (0.12 + r() * 0.1); x < W - H * 0.3; x += H * (1.6 + r() * 1.2)) {
    const fw = firework(x, H * (0.1 + r() * 0.06), H * (0.05 + r() * 0.03), 12, r)
    add(out, r() < 0.5 ? 'spark' : 'spark-red', fw.rays)
    add(out, 'glow', fw.sparks)
  }
  // Pagode auf dem Hügel, nur einmal
  const pgx = W * (0.62 + r() * 0.15)
  add(out, 'far', `M${f(pgx - H * 0.3)} ${f(H * 0.38)} Q${f(pgx)} ${f(H * 0.27)} ${f(pgx + H * 0.3)} ${f(H * 0.38)} Z`)
  add(out, 'arch-far', pagoda(pgx, H * 0.305, H * 0.07, 7))
  add(out, 'glow', `M${f(pgx - H * 0.006)} ${f(H * 0.29)} h${f(H * 0.012)} v${f(-H * 0.012)} h${f(-H * 0.012)} Z`)
  const yb = H * 0.4
  // See zwischen den Ufern, Spiegelungen der Lichter
  add(out, 'water', `M-20 ${f(yb)} H${f(W + 20)} V${f(H * 0.5)} H-20 Z`)
  // hinteres Ufer: Bauten im Wechsel, Bäume in den Lücken
  const kinds = ['gang', 'tor', 'tee', 'fels', 'hof', 'bruecke'] as const
  let ki = Math.floor(r() * kinds.length)
  let tree = 0
  let refl = ''
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    const kind = kinds[ki++ % kinds.length]
    let w = 0
    if (kind === 'gang') {
      w = H * (0.34 + r() * 0.12)
      corridor(c, x, yb, w)
    } else if (kind === 'tor') {
      w = H * 0.2
      lanternGate(c, x + w / 2, yb, w)
    } else if (kind === 'tee') {
      w = H * (0.2 + r() * 0.06)
      lakeTeahouse(c, x, yb, w)
    } else if (kind === 'fels') {
      w = H * 0.18
      rockPavilion(c, x + w / 2, yb, H * 0.13)
    } else if (kind === 'hof') {
      w = H * (0.26 + r() * 0.08)
      festYard(c, x, yb, w)
    } else {
      w = H * 0.24
      lanternBridge(c, x + w / 2, yb + H * 0.01, w)
    }
    for (let k = 0; k < 4; k++) refl += `M${f(x + r() * w)} ${f(yb + H * (0.012 + r() * 0.06))} h${f(H * (0.01 + r() * 0.02))}`
    x += w + H * 0.03
    // Baum oder Baumpaar in der Lücke: Weide mit Lichterkette, dann Kiefer
    const n = 1 + Math.floor(r() * 2)
    for (let q = 0; q < n; q++) {
      const th = H * (0.12 + r() * 0.05)
      if (tree++ % 2 === 0) {
        add(out, 'ink', bareWillow(x + H * 0.03, yb, th, r))
        const ls = lanternString(x - H * 0.01, x + H * 0.08, yb - th * 0.55, H * 0.01, 5, H * 0.008)
        add(out, 'twig', ls.line)
        add(out, 'glow', ls.bodies)
      } else {
        const p = pine(x + H * 0.03, yb, th * 0.9, r)
        add(out, 'ink', p.trunk)
        add(out, 'leaf', p.pads)
      }
      x += H * 0.08
    }
    x += H * 0.03
  }
  add(out, 'spark', refl)
  // vorderes Ufer: niedriges Steingeländer, die Laternenschau darauf
  const y0 = H * 0.48
  // Ufermauer aus weißem Stein mit Geländerpfosten
  add(out, 'wall', rect(-20, y0 - H * 0.004, W + 40, H * 0.014))
  let posts = ''
  for (let px = r() * H * 0.05; px < W; px += H * 0.05) posts += `M${f(px)} ${f(y0 - H * 0.004)} v${f(-H * 0.018)}`
  add(out, 'twig', posts + `M-20 ${f(y0 - H * 0.016)} H${f(W + 20)}`)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  const dx = between(c, W * 0.42)
  const ds = H * 0.3
  const dragonFrom = dx - H * 0.55
  const dragonTo = dx + H * 0.6
  const gaps = [...c.pts, c.seal].slice(0, -1).map((p, i, a) => (p.x + (i + 1 < a.length ? a[i + 1].x : c.seal.x)) / 2)
  let kind = Math.floor(r() * ZODIAC.length)
  let dir = 1
  for (const gx of gaps) {
    if (gx > dragonFrom - H * 0.4 && gx < dragonTo + H * 0.15) continue
    if (gx < H * 0.2 || gx > W - H * 0.2) continue
    zodiacLantern(c, gx, y0, H * (0.2 + r() * 0.03), kind++ % ZODIAC.length, dir)
    dir = -dir
  }
  dragonLantern(c, dragonFrom, dragonTo, y0, ds)
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 150 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 1, 2])
    if (k === 0) {
      // Trommler mit großer Trommel auf dem Gestell
      add(out, 'accent', `M${f(x - H * 0.04)} ${f(H * 0.9)} a${f(H * 0.04)} ${f(H * 0.025)} 0 1 0 ${f(H * 0.08)} 0 V${f(H * 0.95)} a${f(H * 0.04)} ${f(H * 0.025)} 0 1 1 ${f(-H * 0.08)} 0 Z`)
      add(out, 'ink', `M${f(x - H * 0.04)} ${f(H * 0.975)} l${f(H * 0.01)} ${f(-H * 0.03)} M${f(x + H * 0.04)} ${f(H * 0.975)} l${f(-H * 0.01)} ${f(-H * 0.03)}`)
      const hand = person(c, x + H * 0.08, H * 0.12, -1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.03)} ${f(H * 0.02)}`)
    } else if (k === 1) {
      // Kinder mit Hasenlaternen an Stöcken
      for (const dxx of [-0.04, 0.04]) {
        const hand = coatPerson(c, x + H * dxx, H * 0.08, 1, 'schau')
        add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(H * 0.03)} ${f(-H * 0.02)} v${f(H * 0.015)}`)
        add(out, 'glow', circle(hand.x + H * 0.03, hand.y - H * 0.0, H * 0.012))
      }
    } else if (k === 2) {
      // Familie auf dem Heimweg, Papa trägt das Kind auf den Schultern
      coatPerson(c, x - H * 0.05, H * 0.11, 1, 'geh')
      const hand = coatPerson(c, x + H * 0.02, H * 0.12, 1, 'jubel')
      add(out, 'inkfill', circle(hand.x - H * 0.01, H * 0.975 - H * 0.12 * 1.2, H * 0.01))
    } else {
      // Teigtaschen-Stand mit Dampf
      add(out, 'roof', rect(x - H * 0.06, H * 0.93, H * 0.12, H * 0.04))
      add(out, 'wall', rect(x - H * 0.04, H * 0.905, H * 0.08, H * 0.025))
      add(out, 'ripple', steam(x, H * 0.9, H * 0.04))
      add(out, 'accent', rect(x - H * 0.05, H * 0.86, H * 0.1, H * 0.012))
      add(out, 'ink', `M${f(x - H * 0.05)} ${f(H * 0.86)} V${f(H * 0.93)} M${f(x + H * 0.05)} ${f(H * 0.86)} V${f(H * 0.93)}`)
    }
  })
  edgeTrees(c, (x, h, d) => {
    add(out, 'ink', bareTree(x, H * 0.975, h, r, d))
  })
}

/** Mondsichel */
function crescentMoon(x: number, y: number, R: number): string {
  return `M${f(x)} ${f(y - R)} a${f(R)} ${f(R)} 0 1 0 ${f(R * 0.2)} ${f(R * 1.98)} a${f(R * 0.8)} ${f(R * 0.8)} 0 1 1 ${f(-R * 0.2)} ${f(-R * 1.98)} Z`
}

/** Aprikosenbaum in Blüte: kurzer krummer Stamm, Krone aus weißen und zartrosa Blütenballen */
function apricot(x: number, y: number, h: number, r: () => number): { wood: string; white: string; pink: string } {
  const lean = (r() - 0.5) * h * 0.3
  let wood = `M${f(x)} ${f(y)} Q${f(x + lean * 0.3)} ${f(y - h * 0.3)} ${f(x + lean)} ${f(y - h * 0.5)}`
  let white = ''
  let pink = ''
  for (let k = 0; k < 4; k++) {
    const a = -Math.PI / 2 + (k - 1.5) * 0.6
    const ex = x + lean + Math.cos(a) * h * 0.35
    const ey = y - h * 0.5 + Math.sin(a) * h * 0.3
    wood += ` M${f(x + lean)} ${f(y - h * 0.5)} L${f(ex)} ${f(ey)}`
  }
  for (let k = 0; k < 9; k++) {
    const bx = x + lean + (r() - 0.5) * h * 0.8
    const by = y - h * (0.6 + r() * 0.35)
    const rr = h * (0.1 + r() * 0.08)
    if (k % 3 === 0) pink += circle(bx, by, rr)
    else white += circle(bx, by, rr)
  }
  return { wood, white, pink }
}

/**
 * Halle am Berg: Steinsockel, rote Säulen, Gittertüren, goldene Tafel unter dem Dach, Dach mit Firstenden. Boden bei
 * y, Breite w, Säulenhöhe h
 */
function slopeHall(c: Ctx, cx: number, y: number, w: number, h: number) {
  const { H, out } = c
  const x = cx - w / 2
  const st = Math.max(H * 0.006, h * 0.14)
  add(out, 'wall', rect(x - w * 0.05, y - st, w * 1.1, st))
  const bays = Math.max(3, Math.round(w / (h * 0.9)) | 1)
  const bw = w / bays
  let cols = ''
  let doors = ''
  let lat = ''
  for (let k = 0; k <= bays; k++) cols += rect(x + k * bw - w * 0.012, y - st - h, w * 0.024, h)
  for (let k = 0; k < bays; k++) {
    const dx = x + k * bw + bw * 0.14
    const dw = bw * 0.72
    const dt = y - st - h * 0.82
    doors += rect(dx, dt, dw, h * 0.82)
    for (let q = 1; q < 3; q++) lat += `M${f(dx + (q * dw) / 3)} ${f(dt)} v${f(h * 0.82)}`
    lat += `M${f(dx)} ${f(dt + h * 0.5)} h${f(dw)}`
  }
  add(out, 'arch-far', doors)
  add(out, 'twig', lat)
  add(out, 'accent', cols + rect(x, y - st - h - h * 0.12, w, h * 0.12))
  add(out, 'glow', rect(cx - w * 0.1, y - st - h - h * 0.1, w * 0.2, h * 0.09))
  const rh = Math.max(H * 0.03, h * 0.75)
  add(out, 'roof', roof(cx, y - st - h - h * 0.1, w * 1.28, rh))
  add(out, 'ink', `M${f(cx - w * 0.42)} ${f(y - st - h - h * 0.1 - rh)} H${f(cx + w * 0.42)}`)
  add(out, 'roof', `M${f(cx - w * 0.44)} ${f(y - st - h - h * 0.1 - rh)} l${f(-w * 0.02)} ${f(-rh * 0.25)} l${f(w * 0.03)} 0 Z M${f(cx + w * 0.44)} ${f(y - st - h - h * 0.1 - rh)} l${f(w * 0.02)} ${f(-rh * 0.25)} l${f(-w * 0.03)} 0 Z`)
}

/** Bauernhaus am Hang: Ziegeldach, helle Wand mit Fenster, Steinsockel bis zum Hang hinunter. `ground(x)` gibt die Hanghöhe */
function slopeHouse(c: Ctx, x: number, w: number, h: number, ground: (x: number) => number) {
  const { H, out } = c
  const yl = ground(x)
  const yr = ground(x + w)
  const floor = Math.min(yl, yr)
  add(out, 'arch-far', `M${f(x)} ${f(floor)} H${f(x + w)} V${f(yr + H * 0.004)} H${f(x)} V${f(yl + H * 0.004)} Z`)
  let joints = ''
  for (let yy = floor + H * 0.012; yy < Math.max(yl, yr); yy += H * 0.012) joints += `M${f(x)} ${f(yy)} H${f(x + w)}`
  add(out, 'twig', joints)
  add(out, 'wall', rect(x + w * 0.04, floor - h, w * 0.92, h))
  add(out, 'inkfill', rect(x + w * 0.62, floor - h * 0.72, w * 0.16, h * 0.72))
  add(out, 'arch', rect(x + w * 0.16, floor - h * 0.7, w * 0.26, h * 0.34))
  add(out, 'twig', `M${f(x + w * 0.29)} ${f(floor - h * 0.7)} v${f(h * 0.34)} M${f(x + w * 0.16)} ${f(floor - h * 0.53)} h${f(w * 0.26)}`)
  add(out, 'roof', `M${f(x - H * 0.01)} ${f(floor - h)} L${f(x + w * 0.14)} ${f(floor - h - H * 0.035)} H${f(x + w * 0.86)} L${f(x + w + H * 0.01)} ${f(floor - h)} Z`)
  add(out, 'blossom', rect(x + w * 0.58, floor - h * 0.96, w * 0.24, h * 0.1))
}

/**
 * Tempelberg: ein eigener Berg mit Gipfel bei (mx, top), Fuß bei base, halbe Breite hw. Auf der linken Flanke drei in den
 * Hang gebaute Terrassen mit Stützmauern, darauf die Hallen des Tempels, verbunden durch eine weiße Treppe, oben auf
 * dem Gipfel ein Pavillon. Gibt die Hanghöhe an jeder Stelle zurück
 */
function templeMountain(c: Ctx, mx: number, base: number, top: number, hw: number): (x: number) => number {
  const { H, out } = c
  const nat = (x: number) => {
    const t = (x - mx) / hw
    if (Math.abs(t) >= 1) return base
    const k = t < 0 ? Math.pow((1 + Math.cos(Math.PI * t)) / 2, 1.05) : Math.pow((1 + Math.cos(Math.PI * t)) / 2, 1.4)
    return base - (base - top) * k
  }
  const terr = [-0.58, -0.36, -0.15].map((t, i) => {
    const px = mx + t * hw
    const w = hw * (0.3 - i * 0.05)
    return { px, w, level: nat(px) }
  })
  const summit = { px: mx, w: hw * 0.1, level: nat(mx) + H * 0.004 }
  const ground = (x: number) => {
    for (const p of [...terr, summit]) if (Math.abs(x - p.px) <= p.w / 2) return p.level
    return nat(x)
  }
  let d = `M${f(mx - hw)} ${f(base)}`
  for (let x = mx - hw; x <= mx + hw; x += 3) d += ` L${f(x)} ${f(ground(x))}`
  d += ` L${f(mx + hw)} ${f(base)} Z`
  add(out, 'far', d)
  // Falten auf der rechten Flanke
  let folds = ''
  for (const t of [0.22, 0.42, 0.6]) {
    const x0 = mx + t * hw
    folds += `M${f(x0)} ${f(nat(x0) + H * 0.01)} Q${f(x0 + hw * 0.05)} ${f((nat(x0) + base) / 2)} ${f(x0 + hw * 0.02)} ${f(base - H * 0.01)}`
  }
  add(out, 'farline', folds)
  // Stützmauern unter der Vorderkante jeder Terrasse
  let walls = ''
  let joints = ''
  let coping = ''
  for (const p of terr) {
    const xa = p.px - p.w / 2
    let xc = xa
    while (xc < p.px && nat(xc) > p.level + 0.5) xc += 2
    if (xc <= xa) continue
    let poly = `M${f(xa)} ${f(p.level)} H${f(xc)}`
    for (let x = xc; x >= xa; x -= 2) poly += ` L${f(x)} ${f(nat(x))}`
    poly += ' Z'
    walls += poly
    for (let yy = p.level + H * 0.012; yy < nat(xa); yy += H * 0.012) {
      let xr = xa
      while (xr < xc && nat(xr) > yy) xr += 2
      joints += `M${f(xa)} ${f(yy)} H${f(xr)}`
    }
    coping += rect(xa - H * 0.004, p.level - H * 0.004, p.w + H * 0.004, H * 0.006)
  }
  add(out, 'arch-far', walls)
  add(out, 'twig', joints)
  add(out, 'wall', coping)
  // Treppe: vom Fuß zur ersten Terrasse und von Terrasse zu Terrasse
  const steps: { x: number; y: number }[] = [{ x: terr[0].px - terr[0].w * 0.62, y: base - H * 0.004 }]
  for (const p of terr) steps.push({ x: p.px - p.w * 0.5, y: p.level }, { x: p.px - p.w * 0.1, y: p.level })
  steps.push({ x: summit.px - summit.w * 0.5, y: summit.level })
  let stair = ''
  let treads = ''
  for (let i = 0; i < steps.length - 1; i++) {
    const a = steps[i]
    const b = steps[i + 1]
    if (Math.abs(a.y - b.y) < 1) continue
    stair += tube([
      { x: a.x, y: a.y, w: H * 0.012 },
      { x: b.x, y: b.y, w: H * 0.01 },
    ])
    const n = Math.max(2, Math.round(Math.abs(a.y - b.y) / (H * 0.008)))
    for (let q = 1; q < n; q++) {
      const t = q / n
      const sx = a.x + (b.x - a.x) * t
      const sy = a.y + (b.y - a.y) * t
      treads += `M${f(sx - H * 0.006)} ${f(sy)} h${f(H * 0.012)}`
    }
  }
  add(out, 'wall', stair)
  add(out, 'twig', treads)
  // Hallen: unten Torhalle mit Glockenturm, Mitte die große Halle, oben eine kleine Halle; Gipfelpavillon
  terr.forEach((p, i) => {
    const hw2 = p.w * (i === 1 ? 0.5 : 0.42)
    const hx = p.px + p.w * 0.12
    // Kiefern hinter der Halle, auf dem Hang
    const pn = pine(hx + hw2 * 0.75, ground(hx + hw2 * 0.75), H * (0.07 + i * 0.01), c.r)
    add(out, 'ink', pn.trunk)
    add(out, 'leaf', pn.pads)
    slopeHall(c, hx, p.level, hw2, H * (0.04 - i * 0.006))
    if (i === 0) {
      const tw = H * 0.035
      const tb = tower(p.px - p.w * 0.3, p.level, tw)
      add(out, 'arch-far', tb.base)
      add(out, 'roof', tb.hall)
    }
  })
  add(out, 'accent', pavilion(summit.px, summit.level, H * 0.05))
  add(out, 'roof', roof(summit.px, summit.level - H * 0.025 + 1, H * 0.0525, H * 0.011))
  return ground
}

/**
 * HSK 5, Haoran will kündigen: März in den Westbergen, an allen Hängen blühen Aprikosenbäume weiß und rosa. In der Mitte
 * ein eigener Berg mit einem Tempel, dessen Hallen auf Terrassen mit Stützmauern in den Hang gebaut sind, eine weiße
 * Treppe führt hinauf, oben ein Pavillon. Rechts am Fuß des Bergs ein Dorf am Hang, links in der Ferne der Dunst der
 * Stadt mit ihren Türmen. Unten Wanderer, Haoran auf einem Stein, der nachdenkt, ein Picknick unter Blüten
 */
function aprikosen(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.75 + r() * W * 0.15, 0.035)
  // ferne Stadt im Dunst, nur links
  let city = ''
  for (let x = -10; x < Math.min(W * 0.3, H * 1.4); x += H * (0.03 + r() * 0.04)) city += rect(x, H * (0.24 + r() * 0.08), H * (0.025 + r() * 0.025), H * 0.3)
  add(out, 'far2', city)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.22, vary: 0.05, wide: [1.2, 2], gap: [-0.3, 0.1], shoulders: 2 })
  const base = H * 0.5
  const peaks = mountains(c, 'far', 'sanft', { base: 0.5, top: 0.26, vary: 0.06, wide: [0.7, 1.1], gap: [-0.1, 0.3], shoulders: 2, folds: true })
  const mx = between(c, W * 0.5)
  const hw = H * 0.95
  const ground = templeMountain(c, mx, base, H * 0.1, hw)
  const slope = (x: number) => (Math.abs(x - mx) < hw ? Math.min(ground(x), crestAt(peaks, base, x, 'sanft')) : crestAt(peaks, base, x, 'sanft'))
  // Dorf am rechten Fuß des Tempelbergs, Häuser stehen auf dem Hang
  let vx = mx + hw * 0.5
  for (let k = 0; k < 3; k++) {
    const w = H * (0.07 + r() * 0.03)
    slopeHouse(c, vx, w, H * 0.035, slope)
    vx += w + H * (0.03 + r() * 0.03)
  }
  // Aprikosenbäume auf den Hängen, in Gruppen, unten größer; nicht auf Terrassen und Häusern
  let wood = ''
  let white = ''
  let pink = ''
  for (let x = 10 + r() * 30; x < W; x += H * (0.035 + r() * 0.06)) {
    const t = (x - mx) / hw
    if ((t > -0.75 && t < 0.08) || (x > mx + hw * 0.48 && x < vx)) continue
    const crest = slope(x)
    if (crest > base - H * 0.02) {
      x += H * 0.1
      continue
    }
    const n = 1 + Math.floor(r() * 2)
    for (let k = 0; k < n; k++) {
      const yy = crest + (base - crest) * (0.15 + r() * 0.7)
      const h = H * (0.04 + ((yy - crest) / (base - crest)) * 0.05)
      const a = apricot(x + k * H * 0.03, yy, h, r)
      wood += a.wood
      white += a.white
      pink += a.pink
    }
  }
  // auch zwischen den Terrassen einzelne Bäume
  for (const t of [-0.7, -0.47, -0.26]) {
    const x = mx + t * hw
    const a = apricot(x, ground(x) + H * 0.02, H * 0.06, r)
    wood += a.wood
    white += a.white
    pink += a.pink
  }
  add(out, 'ink', wood)
  add(out, 'wall', white)
  add(out, 'blossom', pink)
  mist(c, 0.47, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.014, 220, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 150 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 2, 3])
    if (k === 0) {
      hiker(c, x - H * 0.04, H * 0.11, 1)
      hiker(c, x + H * 0.04, H * 0.1, 1)
    } else if (k === 1) {
      // Haoran auf dem Stein, das Handy in der Hand, denkt nach
      add(out, 'roof', `M${f(x - H * 0.06)} ${f(H * 0.975)} Q${f(x - H * 0.05)} ${f(H * 0.93)} ${f(x)} ${f(H * 0.93)} Q${f(x + H * 0.06)} ${f(H * 0.93)} ${f(x + H * 0.07)} ${f(H * 0.975)} Z`)
      const hand = person(c, x, H * 0.11, 1, 'sitz', H * 0.935)
      add(out, 'glow', rect(hand.x, hand.y - H * 0.02, H * 0.01, H * 0.016))
      const a = apricot(x + H * 0.13, H * 0.975, H * 0.1, r)
      add(out, 'ink', a.wood)
      add(out, 'wall', a.white)
      add(out, 'blossom', a.pink)
    } else if (k === 2) {
      // Picknick auf der Decke
      add(out, 'accent', `M${f(x - H * 0.07)} ${f(H * 0.975)} l${f(H * 0.02)} ${f(-H * 0.012)} h${f(H * 0.1)} l${f(H * 0.02)} ${f(H * 0.012)} Z`)
      person(c, x - H * 0.04, H * 0.1, 1, 'sitz', H * 0.965)
      person(c, x + H * 0.04, H * 0.1, -1, 'sitz', H * 0.965)
    } else {
      // Fotografin mit Kamera vor einem Blütenzweig
      const hand = person(c, x, H * 0.11, 1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.008, hand.y - H * 0.008, H * 0.02, H * 0.014))
    }
  })
  edgeTrees(c, (x, h, d) => {
    const a = apricot(x, H * 0.975, h * 0.36, r)
    add(out, 'ink', a.wood)
    add(out, 'wall', a.white)
    add(out, 'blossom', a.pink)
    void d
  })
}

/** Ladenzeile im Erdgeschoss: Rolltore, Läden mit Licht und Schild, leere Läden mit rotem Mietschild */
function shopRow(c: Ctx, x: number, y: number, w: number, h: number, kinds: number[]) {
  const { H, out } = c
  const n = kinds.length
  const sw = w / n
  let shutter = ''
  let lines = ''
  let lit = ''
  let red = ''
  let blank = ''
  let frames = ''
  kinds.forEach((k, i) => {
    const sx = x + i * sw + H * 0.004
    const ww = sw - H * 0.008
    frames += rect(sx - H * 0.002, y - h - H * 0.004, ww + H * 0.004, H * 0.004)
    if (k === 0) {
      // Rolltor zu, darauf das Mietschild
      shutter += rect(sx, y - h, ww, h)
      for (let ly = y - h + H * 0.006; ly < y; ly += H * 0.006) lines += `M${f(sx)} ${f(ly)} H${f(sx + ww)}`
      red += rect(sx + ww * 0.2, y - h * 0.75, ww * 0.6, h * 0.35)
      blank += rect(sx + ww * 0.28, y - h * 0.68, ww * 0.44, h * 0.08) + rect(sx + ww * 0.28, y - h * 0.56, ww * 0.44, h * 0.08)
    } else {
      // offener Laden mit Licht und Schild
      lit += rect(sx, y - h * 0.75, ww, h * 0.75)
      red += rect(sx, y - h, ww, h * 0.22)
      frames += rect(sx + ww * 0.45, y - h * 0.75, H * 0.003, h * 0.75)
    }
  })
  add(out, 'wall', shutter)
  add(out, 'twig', lines)
  add(out, 'glow', lit)
  add(out, 'accent', red)
  add(out, 'wall', blank)
  add(out, 'roof', frames)
}

/** Bambusgerüst vor einer Fassade: Stangen, Riegel, Streben, darüber zum Teil das grüne Netz */
function bambooScaffold(c: Ctx, x: number, y: number, w: number, h: number) {
  const { H, r, out } = c
  let poles = ''
  let net = ''
  const cols = Math.max(3, Math.round(w / (H * 0.045)))
  for (let k = 0; k <= cols; k++) {
    const px = x + (k * w) / cols
    poles += `M${f(px)} ${f(y)} V${f(y - h - H * 0.02)}`
  }
  for (let ly = y - H * 0.03; ly > y - h - H * 0.01; ly -= H * 0.03) poles += `M${f(x - H * 0.01)} ${f(ly)} H${f(x + w + H * 0.01)}`
  for (let k = 0; k < cols; k += 2) poles += `M${f(x + (k * w) / cols)} ${f(y - H * 0.01)} L${f(x + ((k + 2) * w) / cols)} ${f(y - h + H * 0.01)}`
  // Netz über einem Teil, oben festgebunden
  const nx = x + w * (0.1 + r() * 0.3)
  const nw = w * (0.35 + r() * 0.2)
  net += `M${f(nx)} ${f(y - h)} H${f(nx + nw)} V${f(y - h * 0.35)} Q${f(nx + nw / 2)} ${f(y - h * 0.3)} ${f(nx)} ${f(y - h * 0.38)} Z`
  add(out, 'leaf', net)
  add(out, 'ink', poles)
}

/**
 * Altes Ladenhaus an einer Hauptstraße der Altstadt: zwei Geschosse, oben Gitterfenster und Holzgeländer, Ziegeldach,
 * unten der Laden (offen oder mit Rolltor und Mietschild), manchmal ein senkrechtes Schild am Arm
 */
function oldShop(c: Ctx, x: number, y: number, w: number, h: number, open: boolean, sign: boolean) {
  const { H, out } = c
  add(out, 'arch-far', rect(x, y - h, w, h))
  add(out, 'roof', roof(x + w / 2, y - h + H * 0.004, w * 1.12, H * 0.05) + rect(x - H * 0.004, y - h * 0.5, w + H * 0.008, H * 0.006))
  // oben: Gitterfenster und Geländer
  let lattice = ''
  const n = Math.max(2, Math.round(w / (H * 0.05)))
  let panes = ''
  for (let k = 0; k < n; k++) {
    const wx = x + (w * k) / n + H * 0.006
    const ww = w / n - H * 0.012
    panes += rect(wx, y - h * 0.9, ww, h * 0.3)
    for (let q = 1; q < 3; q++) lattice += `M${f(wx + (q * ww) / 3)} ${f(y - h * 0.9)} v${f(h * 0.3)}`
    lattice += `M${f(wx)} ${f(y - h * 0.75)} h${f(ww)}`
  }
  lattice += `M${f(x)} ${f(y - h * 0.56)} H${f(x + w)}`
  for (let px = x + H * 0.01; px < x + w; px += H * 0.012) lattice += `M${f(px)} ${f(y - h * 0.56)} v${f(h * 0.06)}`
  add(out, 'wall', panes)
  add(out, 'twig', lattice)
  shopRow(c, x, y, w, h * 0.42, [open ? 1 : 0])
  if (sign) {
    add(out, 'ink', `M${f(x + w)} ${f(y - h * 0.48)} h${f(H * 0.03)}`)
    add(out, 'accent', rect(x + w + H * 0.012, y - h * 0.47, H * 0.018, h * 0.34))
  }
}

/** Eingeschossiger Laden mit flachem Dach und großem Schildbrett über die ganze Breite */
function lowShop(c: Ctx, x: number, y: number, w: number, open: boolean) {
  const { H, out } = c
  const h = H * 0.08
  add(out, 'arch-far', rect(x, y - h, w, h))
  add(out, open ? 'accent' : 'roof', rect(x - H * 0.004, y - h - H * 0.03, w + H * 0.008, H * 0.032))
  add(out, 'wall', rect(x + w * 0.08, y - h - H * 0.022, w * 0.84, H * 0.016))
  shopRow(c, x, y, w, h * 0.82, w > H * 0.2 ? [open ? 1 : 0, 0] : [open ? 1 : 0])
}

/** Durchgang in eine Gasse: Mauer mit Rundbogen und Ziegeldach, im Bogen die Gasse mit einem Baum */
function laneGate(c: Ctx, x: number, y: number, w: number) {
  const { H, out } = c
  const h = H * 0.11
  const a = w * 0.22
  add(out, 'arch-far', `M${f(x)} ${f(y)} V${f(y - h)} H${f(x + w)} V${f(y)} H${f(x + w / 2 + a)} V${f(y - h * 0.5)} A${f(a)} ${f(a)} 0 0 0 ${f(x + w / 2 - a)} ${f(y - h * 0.5)} V${f(y)} Z`)
  add(out, 'far', `M${f(x + w / 2 - a)} ${f(y)} V${f(y - h * 0.5)} A${f(a)} ${f(a)} 0 0 1 ${f(x + w / 2 + a)} ${f(y - h * 0.5)} V${f(y)} Z`)
  add(out, 'roof', roof(x + w / 2, y - h + H * 0.004, w * 1.15, H * 0.045))
  add(out, 'wall', rect(x + w * 0.3, y - h * 0.86, w * 0.4, h * 0.14))
}

/** Arbeiter auf einem Gerüstboden: kleine Figur mit gelbem Helm */
function scaffoldWorker(c: Ctx, x: number, y: number, s: number, dir: number) {
  const hand = person(c, x, s, dir, 'trag', y)
  add(c.out, 'glow', `M${f(x - s * 0.07)} ${f(y - s * 0.86)} a${f(s * 0.07)} ${f(s * 0.06)} 0 0 1 ${f(s * 0.14)} 0 Z`)
  return hand
}

/**
 * HSK 5, Mietvertrag für den Baozi-Laden: März an einer alten Hauptstraße mit zweigeschossigen Ladenhäusern. Viele
 * Läden sind zu und tragen rote Mietschilder, an einem wird schon umgebaut: Bambusgerüst bis übers Dach mit grünem Netz.
 * Dahinter blasse Wohnblöcke, Weiden treiben aus. Unten der Makler mit Mappe, Haoran misst mit dem Maßband, Arbeiter
 * mit Leiter, Dreirad mit Ziegeln
 */
function baugeruest(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.3 + r() * 200, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // blasse Wohnblöcke dahinter
  const back = newTown()
  for (let x = -20 + r() * 30; x < W + 20; x += H * (0.26 + r() * 0.2)) {
    const w = H * (0.18 + r() * 0.12)
    house(back, x, y0 - H * 0.06, w, H * (0.16 + r() * 0.08), H, r, pick(r, ['balkon', 'raster', 'treppe'] as const), pick(r, ['flach', 'haus'] as const), false, 0)
  }
  add(out, 'far', back.body)
  add(out, 'far2', back.win + back.trim + back.roof)
  // die Straße: Ladenhäuser in wechselnder Form (zweigeschossig, niedrig mit Schildbrett, Gassendurchgang), in Gruppen
  // mit Bäumen in den Lücken. Haorans künftiger Laden ist groß und steht ganz im Bambusgerüst
  const sx = between(c, W * 0.45)
  const sw = H * 0.36
  const shopH = H * 0.24
  let willows = ''
  let twigs = ''
  let wood = ''
  let kind = Math.floor(r() * 6)
  let gk = 0
  for (let x = -H * 0.05 + r() * 30; x < W + 20;) {
    if (x + H * 0.2 > sx - sw / 2 - H * 0.04 && x < sx + sw / 2 + H * 0.04) {
      x = sx + sw / 2 + H * 0.12
      continue
    }
    const n = 2 + Math.floor(r() * 2)
    for (let k = 0; k < n; k++) {
      const t = kind++ % 6
      if (t === 2 || t === 5) {
        const lk: LaneKind = t === 2 ? 'lou' : 'laden'
        const w = laneWidth(H, lk, r)
        laneHouse(c, x, y0, w, lk, false)
        x += w + H * 0.006
      } else if (t === 0 || t === 3) {
        const w = H * (0.14 + r() * 0.08)
        oldShop(c, x, y0, w, H * (t === 0 ? 0.13 + r() * 0.03 : 0.17 + r() * 0.03), r() < 0.45, t === 3)
        x += w + H * 0.006
      } else if (t === 1) {
        const w = H * (0.16 + r() * 0.12)
        lowShop(c, x, y0, w, r() < 0.4)
        x += w + H * 0.006
      } else {
        const w = H * 0.16
        laneGate(c, x, y0, w)
        x += w + H * 0.006
      }
      if (x + H * 0.2 > sx - sw / 2 - H * 0.04 && x < sx + sw / 2) break
    }
    const gap = H * (0.1 + r() * 0.12)
    if (gk++ % 3 !== 2) {
      const wl = willowGreen(x + gap / 2, y0 + H * 0.01, H * (0.13 + r() * 0.05), r)
      willows += wl.trunk
      twigs += wl.twigs
    } else wood += barePoplar(x + gap / 2, y0 + H * 0.01, H * (0.18 + r() * 0.05), r).wood
    x += gap
  }
  // Haorans Laden im Gerüst, zwei Arbeiter auf den Böden, ein rotes Spruchband am Gerüst festgebunden
  oldShop(c, sx - sw / 2, y0, sw, shopH, false, false)
  bambooScaffold(c, sx - sw / 2 - H * 0.015, y0, sw + H * 0.03, shopH + H * 0.07)
  scaffoldWorker(c, sx - sw * 0.25, y0 - shopH * 0.56, H * 0.075, 1)
  const hw = scaffoldWorker(c, sx + sw * 0.3, y0 - shopH - H * 0.01, H * 0.075, -1)
  add(out, 'roof', rect(hw.x - H * 0.03, hw.y - H * 0.004, H * 0.04, H * 0.01))
  add(out, 'accent', rect(sx - sw * 0.2, y0 - shopH * 0.98, sw * 0.4, H * 0.026))
  add(out, 'wall', rect(sx - sw * 0.15, y0 - shopH * 0.98 + H * 0.008, sw * 0.3, H * 0.01))
  add(out, 'ink', wood)
  add(out, 'ink', willows)
  add(out, 'leaf', twigs)
  mist(c, 0.46, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 150 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [1, 2, 3])
    if (k === 0) {
      // der Makler zeigt mit der Mappe, Haoran misst mit dem Maßband
      const hand = coatPerson(c, x - H * 0.06, H * 0.12, 1, 'schau')
      add(out, 'roof', rect(hand.x, hand.y - H * 0.01, H * 0.02, H * 0.026))
      const h2 = person(c, x + H * 0.05, H * 0.1, -1, 'trag')
      add(out, 'glow', rect(h2.x - H * 0.01, h2.y - H * 0.008, H * 0.016, H * 0.016))
      add(out, 'ink', `M${f(h2.x)} ${f(h2.y)} L${f(x + H * 0.12)} ${f(H * 0.975)}`)
    } else if (k === 1) {
      // zwei Arbeiter tragen eine Leiter
      person(c, x - H * 0.05, H * 0.11, 1, 'trag')
      person(c, x + H * 0.05, H * 0.11, 1, 'trag')
      let rungs = `M${f(x - H * 0.07)} ${f(H * 0.905)} L${f(x + H * 0.08)} ${f(H * 0.905)} M${f(x - H * 0.07)} ${f(H * 0.92)} L${f(x + H * 0.08)} ${f(H * 0.92)}`
      for (let q = 0; q < 7; q++) rungs += `M${f(x - H * 0.06 + q * H * 0.022)} ${f(H * 0.905)} v${f(H * 0.015)}`
      add(out, 'ink', rungs)
    } else if (k === 2) {
      // Dreirad mit Ziegeln
      add(out, 'ink', bicycle(x - H * 0.02, H * 0.975, H * 0.035) + `M${f(x - H * 0.02)} ${f(H * 0.957)} H${f(x - H * 0.12)}`)
      add(out, 'inkfill', circle(x - H * 0.1, H * 0.963, H * 0.012))
      let bricks = ''
      for (let rr = 0; rr < 3; rr++) for (let q = 0; q < 4 - rr; q++) bricks += rect(x - H * 0.125 + q * H * 0.024 + rr * H * 0.012, H * 0.945 - rr * H * 0.012, H * 0.022, H * 0.011)
      add(out, 'accent', bricks)
      person(c, x + H * 0.02, H * 0.1, -1, 'sitz', H * 0.95)
    } else {
      // Arbeiter mischt Zement, Schubkarre
      const hand = person(c, x, H * 0.11, 1, 'schieb')
      add(out, 'roof', `M${f(hand.x)} ${f(hand.y)} L${f(hand.x + H * 0.06)} ${f(H * 0.945)} h${f(H * 0.04)} l${f(-H * 0.01)} ${f(H * 0.015)} h${f(-H * 0.035)} Z`)
      add(out, 'inkfill', circle(hand.x + H * 0.085, H * 0.965, H * 0.01))
      add(out, 'wall', `M${f(x + H * 0.1)} ${f(H * 0.975)} q${f(H * 0.03)} ${f(-H * 0.05)} ${f(H * 0.06)} 0 Z`)
    }
  })
  edgeTrees(c, (x, h, d) => {
    const wl = willowGreen(x, H * 0.975, h * 0.8, r)
    add(out, 'ink', wl.trunk)
    add(out, 'leaf', wl.twigs)
    void d
  })
}

/** Weide im März: Stamm und hängende Zweige mit erstem Grün */
function willowGreen(x: number, y: number, h: number, r: () => number): { trunk: string; twigs: string } {
  const trunk = `M${f(x)} ${f(y)} C${f(x + 2)} ${f(y - h * 0.4)} ${f(x - 3)} ${f(y - h * 0.7)} ${f(x + 1)} ${f(y - h)}`
  let twigs = ''
  for (let i = 0; i < 9; i++) {
    const sx = x + 1 + (i - 4) * h * 0.06
    const sy = y - h + Math.abs(i - 4) * h * 0.04
    const dx = (i - 4) * h * 0.05 + (r() - 0.5) * 3
    const len = h * (0.45 + r() * 0.25)
    twigs += `M${f(sx - 0.8)} ${f(sy)} q${f(dx)} ${f(-h * 0.06)} ${f(dx * 1.5)} ${f(len * 0.4)} t${f(dx * 0.2)} ${f(len * 0.6)} h1.6 t${f(-dx * 0.2)} ${f(-len * 0.6)} q${f(-dx * 0.5)} ${f(-len * 0.46)} ${f(-dx * 1.5)} ${f(-len * 0.4)} Z`
  }
  return { trunk, twigs }
}

/** Blumenkorb zur Eröffnung (花篮) auf einem hohen Dreibein, mit roter Schleife */
function flowerBasket(x: number, y: number, h: number): { stand: string; flowers: string; red: string; leaf: string } {
  const stand = `M${f(x)} ${f(y - h * 0.62)} L${f(x - h * 0.12)} ${f(y)} M${f(x)} ${f(y - h * 0.62)} L${f(x + h * 0.12)} ${f(y)} M${f(x)} ${f(y - h * 0.62)} V${f(y)}`
  const flowers = circle(x, y - h * 0.8, h * 0.17) + circle(x - h * 0.12, y - h * 0.7, h * 0.08) + circle(x + h * 0.12, y - h * 0.7, h * 0.08)
  const leaf = `M${f(x - h * 0.22)} ${f(y - h * 0.66)} q${f(h * 0.22)} ${f(h * 0.1)} ${f(h * 0.44)} 0 l${f(-h * 0.08)} ${f(h * 0.06)} h${f(-h * 0.28)} Z`
  const red = `M${f(x - h * 0.05)} ${f(y - h * 0.62)} l${f(-h * 0.06)} ${f(h * 0.3)} l${f(h * 0.04)} 0 l${f(h * 0.04)} ${f(-h * 0.24)} l${f(h * 0.04)} ${f(h * 0.24)} l${f(h * 0.04)} 0 l${f(-h * 0.06)} ${f(-h * 0.3)} Z`
  return { stand, flowers, red, leaf }
}

/** aufblasbarer Torbogen vor dem Laden: dicker roter Bogen auf zwei Füßen, goldene Bänder */
function balloonArch(cx: number, y: number, w: number, h: number): { red: string; gold: string } {
  const t = w * 0.09
  const red = `M${f(cx - w / 2)} ${f(y)} V${f(y - h + w / 2)} A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(cx + w / 2)} ${f(y - h + w / 2)} V${f(y)} H${f(cx + w / 2 - t)} V${f(y - h + w / 2)} A${f(w / 2 - t)} ${f(w / 2 - t)} 0 0 0 ${f(cx - w / 2 + t)} ${f(y - h + w / 2)} V${f(y)} Z`
  const gold = rect(cx - w / 2 - t * 0.2, y - t * 0.6, t * 1.4, t * 0.6) + rect(cx + w / 2 - t * 1.2, y - t * 0.6, t * 1.4, t * 0.6) + circle(cx, y - h + t * 0.5, t * 0.35)
  return { red, gold }
}

/**
 * Löwe des südlichen Löwentanzes (南狮), von der Seite, Blick nach rechts (dir -1 spiegelt), zwei Tänzer darunter:
 * großer Kopf mit Spiegel und Horn auf der Stirn, Glotzaugen mit Lid, Nase, offenes Maul mit Zähnen und weißem Bart,
 * Fellkranz; Leib als Tuch mit Schuppen, Goldkante und weißem Fransensaum, Schwanz mit Fell; Hosen in Löwenfarbe mit
 * Fellstulpen. `rear`: der Kopf ist hoch gehoben. Boden bei y, Höhe s
 */
function danceLion(c: Ctx, x: number, y: number, s: number, dir: number, gold: boolean, rear: boolean) {
  const { out } = c
  const { P, blob, limb, dot, part, deco } = figurePen(c, x, y, s, dir)
  const main: InkClass = gold ? 'glow' : 'accent'
  const trim: InkClass = gold ? 'accent' : 'glow'
  const hy = rear ? 0.92 : 0.7
  const leg = (js: [number, number, number][]) => {
    part(main, limb(js))
    const [ax, ay] = js[js.length - 1]
    deco('snow', blob([[ax - 0.06, ay + 0.08], [ax + 0.06, ay + 0.08], [ax + 0.05, ay + 0.03], [ax - 0.05, ay + 0.03]]))
    deco('inkfill', blob([[ax - 0.05, -0.0, 1], [ax + 0.08, 0.0, 1], [ax + 0.07, 0.035], [ax - 0.04, 0.035]]))
  }
  // hintere Beine des hinteren Tänzers, dann Schwanz und Leib
  leg([[-0.66, 0.38, 0.11], [-0.74, 0.2, 0.09], [-0.68, 0.05, 0.07]])
  part(main, blob([[-0.9, 0.56], [-1.06, 0.74, 1], [-1.0, 0.62], [-1.12, 0.6, 1], [-0.94, 0.48]]))
  deco('snow', dot(-1.05, 0.7, 0.025) + dot(-1.08, 0.61, 0.022))
  const top = 0.66 + (hy - 0.72) * 0.5
  const cloth = blob([[-0.94, 0.44], [-0.92, 0.6], [-0.7, 0.66], [-0.4, 0.64], [-0.1, top], [0.16, hy - 0.04], [0.26, hy - 0.3], [0.2, 0.38, 1], [-0.9, 0.38, 1]])
  part(main, cloth)
  let scales = ''
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 9; k++) {
      const a = -0.84 + k * 0.11 + (row % 2) * 0.055
      const b = 0.46 + row * 0.06 + ((a + 0.9) / 1.1) * (top - 0.66) * 0.6
      if (a > 0.12) continue
      const [sx, sy] = P(a, b)
      const rr = s * 0.04
      scales += `M${f(sx - rr)} ${f(sy)} a${f(rr)} ${f(rr)} 0 0 0 ${f(rr * 2)} 0`
    }
  add(out, 'twig', scales)
  part(trim, limb([[-0.9, 0.6, 0.03], [-0.7, 0.655, 0.035], [-0.4, 0.64, 0.035], [-0.1, top - 0.01, 0.035], [0.14, hy - 0.06, 0.03]]))
  let fringe = ''
  for (let a = -0.88; a < 0.2; a += 0.06) fringe += dot(a, 0.37, 0.03)
  deco('snow', fringe)
  // vordere Beine des vorderen Tänzers, hintere des hinteren vor dem Tuch
  leg([[0.1, 0.38, 0.11], [rear ? 0.2 : 0.16, 0.2, 0.09], [0.12, 0.05, 0.07]])
  leg([[-0.52, 0.38, 0.11], [-0.46, 0.2, 0.09], [-0.52, 0.05, 0.07]])
  leg([[0.2, 0.38, 0.11], [0.3, 0.2, 0.09], [0.3, 0.05, 0.07]])
  // Kopf
  const k = 0.5
  const hx = 0.36
  const Hd = (u: number, v: number, q?: number): Q => [hx + u * k, hy + v * k, q]
  part(main, blob([Hd(0.05, -0.2), Hd(0.55, -0.22), Hd(0.72, -0.44), Hd(0.36, -0.58), Hd(0.0, -0.44)]))
  deco('inkfill', blob([Hd(0.1, -0.16), Hd(0.6, -0.14), Hd(0.62, -0.26), Hd(0.12, -0.3)]))
  let teeth = ''
  for (let q = 0; q < 4; q++) teeth += blob([Hd(0.18 + q * 0.11, -0.16, 1), Hd(0.23 + q * 0.11, -0.24, 1), Hd(0.28 + q * 0.11, -0.16, 1)])
  deco('snow', teeth)
  part('snow', blob([Hd(0.1, -0.46), Hd(0.46, -0.54), Hd(0.42, -0.95, 1), Hd(0.28, -0.74), Hd(0.14, -0.98, 1)]))
  part(main, blob([Hd(-0.55, 0.15), Hd(-0.45, 0.55), Hd(-0.1, 0.76), Hd(0.3, 0.7), Hd(0.6, 0.42), Hd(0.7, 0.06), Hd(0.6, -0.16), Hd(0.25, -0.16), Hd(-0.2, -0.12), Hd(-0.5, -0.02)]))
  let fur = ''
  for (let q = 0; q < 9; q++) {
    const t = q / 8
    const a = Math.PI * (0.95 - t * 0.85)
    fur += dot(hx + Math.cos(a) * 0.6 * k + 0.05 * k, hy + Math.sin(a) * 0.72 * k, 0.03)
  }
  deco('snow', fur)
  part(trim, blob([Hd(-0.02, 0.7), Hd(0.1, 1.0, 1), Hd(0.2, 0.7)]))
  part('snow', dot(hx + 0.0 * k, hy + 0.44 * k, 0.11 * k))
  deco(trim, dot(hx + 0.0 * k, hy + 0.44 * k, 0.05 * k))
  part(trim, blob([Hd(0.08, 0.5), Hd(0.3, 0.6), Hd(0.52, 0.46), Hd(0.3, 0.5)]))
  part('snow', dot(hx + 0.3 * k, hy + 0.3 * k, 0.17 * k))
  deco('inkfill', dot(hx + 0.36 * k, hy + 0.28 * k, 0.08 * k))
  part(trim, dot(hx + 0.66 * k, hy + 0.1 * k, 0.09 * k))
  part(trim, blob([Hd(-0.42, 0.48), Hd(-0.3, 0.72, 1), Hd(-0.2, 0.5)]))
  add(out, gold ? 'spark-red' : 'spark', `M${f(P(hx - 0.3 * k, hy + 0.1 * k)[0])} ${f(P(hx - 0.3 * k, hy + 0.1 * k)[1])} q${f(dir * s * k * 0.15)} ${f(-s * k * 0.2)} ${f(dir * s * k * 0.3)} 0`)
}

/** Aufkleber für Klimageräte an einer Fassade: kleine Kästen an der Seite, je Stockwerk einer, nicht alle */
function acUnits(c: Ctx, x: number, top: number, h: number, r: () => number) {
  const { H, out } = c
  let d = ''
  for (let yy = top + H * 0.03; yy < top + h - H * 0.05; yy += H * 0.032) if (r() < 0.55) d += rect(x, yy, H * 0.016, H * 0.011)
  add(out, 'wall', d)
}

/** Senkrechtes Ladenschild: rotes Brett mit goldenen Zeichenfeldern */
function verticalSign(c: Ctx, x: number, top: number, h: number) {
  const { H, out } = c
  add(out, 'accent', rect(x, top, H * 0.018, h))
  let ch = ''
  for (let yy = top + H * 0.006; yy < top + h - H * 0.012; yy += H * 0.016) ch += rect(x + H * 0.004, yy, H * 0.01, H * 0.01)
  add(out, 'glow', ch)
}

/** Lokal mit Ziegelvordach über der ganzen Breite, Laternen darunter, oben Fenster in Paaren */
function restaurant(c: Ctx, t: Town, x: number, y: number, w: number, h: number) {
  const { H, r, out } = c
  house(t, x, y, w, h, H, r, 'paar', 'flach', false, 0.25)
  drawTown(c, t)
  Object.assign(t, newTown())
  add(out, 'glow', rect(x + w * 0.05, y - H * 0.04, w * 0.9, H * 0.034))
  let lat = ''
  for (let lx = x + w * 0.05; lx < x + w * 0.95; lx += H * 0.014) lat += `M${f(lx)} ${f(y - H * 0.04)} v${f(H * 0.034)}`
  add(out, 'twig', lat)
  add(out, 'roof', `M${f(x - H * 0.01)} ${f(y - H * 0.04)} L${f(x + H * 0.004)} ${f(y - H * 0.062)} H${f(x + w - H * 0.004)} L${f(x + w + H * 0.01)} ${f(y - H * 0.04)} Z`)
  let red = ''
  let gold = ''
  for (let k = 0; k < 3; k++) {
    const l = hangLantern(x + w * (0.2 + k * 0.3), y - H * 0.042, H * 0.022)
    red += l.red
    gold += l.gold
  }
  add(out, 'accent', red + rect(x + w * 0.2, y - h + H * 0.012, w * 0.6, H * 0.02))
  add(out, 'glow', gold)
}

/**
 * HSK 5, Eröffnung mit Löwentanz: März, Haorans Laden öffnet in einer Geschäftsstraße. Der Laden in der Mitte mit
 * neuem Schild, rotem Bogen, Ballonsäulen, Knallfrosch-Ketten und Blumenkörben; rechts davor tanzen zwei Löwen, ein
 * roter mit hoch gehobenem Kopf und ein goldener. Die Straße wechselt zwischen Bürohäusern mit Schildern und
 * Klimageräten, alten Ladenhäusern, flachen Läden, einem Glashaus und einem Lokal mit Laternen; dazwischen Bäume.
 * Unten das rote Band mit der Seidenblume zum Durchschneiden, Trommeln und Becken, die Schlange am Fenster
 */
function loewentanz(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.6 + r() * 200, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const back = newTown()
  for (let x = -20 + r() * 30; x < W + 20; x += H * (0.22 + r() * 0.2)) {
    const w = H * (0.14 + r() * 0.14)
    house(back, x, y0 - H * 0.06, w, H * (0.14 + r() * 0.12), H, r, pick(r, ['balkon', 'raster', 'paar', 'band', 'hoch'] as const), pick(r, ['flach', 'haus', 'schild', 'staffel', 'turm'] as const), false, 0)
  }
  add(out, 'far', back.body)
  add(out, 'far2', back.win + back.trim + back.roof)
  const shop = between(c, W * 0.42)
  const sw = H * 0.3
  const lionA = between(c, shop + H * 0.45)
  const lionB = between(c, lionA + H * 0.4)
  let leaves = ''
  let wood = ''
  let twigs = ''
  const kinds = ['buero', 'alt', 'flach', 'glas', 'lokal'] as const
  let ki = Math.floor(r() * kinds.length)
  let tg = 0
  const freeFrom = shop - sw * 1.55
  const freeTo = lionB + H * 0.22
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    const kind = kinds[ki++ % kinds.length]
    const w = H * (kind === 'glas' ? 0.22 + r() * 0.06 : kind === 'flach' ? 0.14 + r() * 0.06 : 0.15 + r() * 0.07)
    if (x + w > freeFrom && x < freeTo) {
      x = freeTo
      continue
    }
    const t = newTown()
    if (kind === 'buero') {
      const h = H * (0.2 + r() * 0.06)
      house(t, x, y0, w, h, H, r, pick(r, ['raster', 'band'] as const), pick(r, ['haus', 'staffel'] as const), true, 0.15)
      drawTown(c, t)
      acUnits(c, x + w - H * 0.02, y0 - h, h, r)
      verticalSign(c, x + H * 0.006, y0 - h * 0.85, h * 0.45)
    } else if (kind === 'alt') {
      oldShop(c, x, y0, w, H * 0.14, r() < 0.7, r() < 0.5)
    } else if (kind === 'flach') {
      lowShop(c, x, y0, w, true)
    } else if (kind === 'glas') {
      const h = H * (0.16 + r() * 0.04)
      house(t, x, y0, w, h, H, r, 'band', 'schild', false, 0.3)
      drawTown(c, t)
      add(out, 'glow', rect(x + w * 0.04, y0 - H * 0.05, w * 0.92, H * 0.045))
      let mull = ''
      for (let mx = x + w * 0.04; mx <= x + w * 0.96; mx += H * 0.022) mull += `M${f(mx)} ${f(y0 - H * 0.05)} v${f(H * 0.045)}`
      add(out, 'twig', mull)
      add(out, 'wall', rect(x + w * 0.42, y0 - H * 0.045, w * 0.16, H * 0.045))
    } else {
      restaurant(c, t, x, y0, w, H * (0.12 + r() * 0.03))
    }
    x += w + (r() < 0.4 ? H * 0.006 : 0)
    if (r() < 0.6) {
      const gap = H * (0.06 + r() * 0.06)
      if (tg++ % 2 === 0) {
        const yt = youngTree(x + gap / 2, y0 + H * 0.01, H * (0.13 + r() * 0.04), r)
        wood += yt.trunk + yt.stakes
        leaves += yt.crown
      } else {
        const wl = willowGreen(x + gap / 2, y0 + H * 0.01, H * (0.13 + r() * 0.05), r)
        wood += wl.trunk
        twigs += wl.twigs
      }
      x += gap
    }
  }
  add(out, 'ink', wood)
  add(out, 'leaf', twigs + leaves)
  // der Laden: breiter, frisch gestrichen, großes Schild, davor der Bogen, Ballonsäulen und Knallfrösche
  oldShop(c, shop - sw / 2, y0, sw, H * 0.22, true, false)
  add(out, 'accent', rect(shop - sw * 0.38, y0 - H * 0.2, sw * 0.76, H * 0.04))
  add(out, 'glow', rect(shop - sw * 0.38, y0 - H * 0.2, sw * 0.76, H * 0.004) + rect(shop - sw * 0.38, y0 - H * 0.164, sw * 0.76, H * 0.004))
  let chars = ''
  for (let q = 0; q < 4; q++) chars += rect(shop - sw * 0.27 + q * sw * 0.15, y0 - H * 0.191, H * 0.022, H * 0.022)
  add(out, 'glow', chars)
  for (const fx of [shop - sw * 0.46, shop + sw * 0.46]) {
    const fc = firecrackers(fx, y0 - H * 0.155, H * 0.1)
    add(out, 'ink', fc.cord)
    add(out, 'accent', fc.reds)
  }
  const ba = balloonArch(shop, y0, sw * 0.9, H * 0.15)
  add(out, 'accent', ba.red)
  add(out, 'glow', ba.gold)
  for (const bx of [shop - sw * 0.75, shop + sw * 0.75]) {
    let balls = ''
    let balls2 = ''
    for (let k = 0; k < 7; k++) {
      const b = circle(bx, y0 - H * 0.012 - k * H * 0.022, H * 0.013)
      if (k % 2) balls2 += b
      else balls += b
    }
    add(out, 'accent', balls)
    add(out, 'glow', balls2)
  }
  let stands = ''
  let flowers = ''
  let reds = ''
  let fleaves = ''
  for (const k of [-1.32, -1.12]) {
    const fb = flowerBasket(shop + sw * k, y0, H * 0.16)
    stands += fb.stand
    flowers += fb.flowers
    reds += fb.red
    fleaves += fb.leaf
  }
  add(out, 'ink', stands)
  add(out, 'leaf', fleaves)
  add(out, 'blossom', flowers)
  add(out, 'accent', reds)
  // zwei Löwen vor dem Laden, dem Laden zugewandt
  add(out, 'halo', `M${f(lionA - H * 0.3)} ${f(y0)} Q${f((lionA + lionB) / 2)} ${f(y0 - H * 0.5)} ${f(lionB + H * 0.25)} ${f(y0)} Z`)
  danceLion(c, lionA, y0, H * 0.18, -1, false, true)
  danceLion(c, lionB, y0, H * 0.17, -1, true, false)
  mist(c, 0.5, 0.14)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 150 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [1, 3])
    if (k === 0) {
      // rotes Band mit Seidenblume, zwei halten es, einer schneidet
      const a = person(c, x - H * 0.09, H * 0.11, 1, 'steh')
      const b = person(c, x + H * 0.09, H * 0.11, -1, 'steh')
      add(out, 'accent', `M${f(a.x)} ${f(a.y)} Q${f(x)} ${f(a.y + H * 0.02)} ${f(b.x)} ${f(b.y)} v${f(H * 0.006)} Q${f(x)} ${f(a.y + H * 0.026)} ${f(a.x)} ${f(a.y + H * 0.006)} Z` + circle(x, a.y + H * 0.02, H * 0.014))
      const h = person(c, x, H * 0.12, 1, 'trag')
      add(out, 'ink', `M${f(h.x)} ${f(h.y)} l${f(H * 0.012)} ${f(H * 0.012)} M${f(h.x)} ${f(h.y)} l${f(H * 0.016)} ${f(H * 0.004)}`)
    } else if (k === 1) {
      // Trommel und Becken
      add(out, 'accent', `M${f(x - H * 0.04)} ${f(H * 0.92)} a${f(H * 0.04)} ${f(H * 0.02)} 0 1 0 ${f(H * 0.08)} 0 V${f(H * 0.955)} a${f(H * 0.04)} ${f(H * 0.02)} 0 1 1 ${f(-H * 0.08)} 0 Z`)
      person(c, x + H * 0.07, H * 0.11, -1, 'jubel')
      const hand = person(c, x - H * 0.09, H * 0.11, 1, 'jubel')
      add(out, 'glow', `M${f(hand.x - H * 0.015)} ${f(hand.y)} a${f(H * 0.015)} ${f(H * 0.006)} 0 1 0 ${f(H * 0.03)} 0 a${f(H * 0.015)} ${f(H * 0.006)} 0 1 0 ${f(-H * 0.03)} 0 Z`)
    } else if (k === 2) {
      // Schlange vor dem Fenster
      for (let q = 0; q < 4; q++) person(c, x - H * 0.09 + q * H * 0.05, H * (0.1 + (q % 2) * 0.01), 1, 'steh')
      add(out, 'ripple', steam(x + H * 0.13, H * 0.9, H * 0.05))
    } else {
      // Kinder mit Luftballons an Schnüren
      for (const dx of [-0.03, 0.03]) {
        const hand = person(c, x + H * dx, H * 0.08, dx < 0 ? 1 : -1, 'jubel')
        add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(H * 0.005)} ${f(-H * 0.04)}`)
        add(out, dx < 0 ? 'accent' : 'glow', circle(hand.x + H * 0.005, hand.y - H * 0.052, H * 0.013))
      }
    }
  })
  edgeTrees(c, (x, h, d) => {
    const wl = willowGreen(x, H * 0.975, h * 0.8, r)
    add(out, 'ink', wl.trunk)
    add(out, 'leaf', wl.twigs)
    void d
  })
}

/** Fliederstrauch (丁香): mehrere dünne Stämme, kegelige Blütenrispen in Lila und Weiß */
function lilac(x: number, y: number, h: number, r: () => number): { wood: string; leaf: string; purple: string; white: string } {
  let wood = ''
  let leaf = ''
  let purple = ''
  let white = ''
  // kurze Stämme, darüber ein runder, dichter Busch aus Blättern
  for (let k = 0; k < 3; k++) wood += `M${f(x + (k - 1) * h * 0.05)} ${f(y)} Q${f(x + (k - 1) * h * 0.08)} ${f(y - h * 0.2)} ${f(x + (k - 1) * h * 0.16)} ${f(y - h * 0.34)}`
  const bw = h * 0.46
  for (let k = 0; k < 7; k++) {
    const a = (k / 6) * Math.PI
    leaf += circle(x - Math.cos(a) * bw * 0.72, y - h * 0.46 - Math.sin(a) * h * 0.2, h * (0.16 + r() * 0.05))
  }
  leaf += circle(x, y - h * 0.5, h * 0.24)
  // Rispen aus kleinen Blütenballen, unten breit, oben spitz; ein Busch blüht weiß oder lila, nie gemischt
  const isWhite = r() < 0.25
  for (let k = 0; k < 18; k++) {
    const a = 0.1 + (k / 17) * (Math.PI - 0.2) + (r() - 0.5) * 0.2
    const rad = 0.5 + r() * 0.5
    const px = x - Math.cos(a) * bw * rad
    const py = y - h * 0.48 - Math.sin(a) * h * 0.32 * rad
    const ph = h * (0.16 + r() * 0.06)
    const tilt = -Math.cos(a) * ph * 0.3
    let cone = ''
    for (let q = 0; q < 4; q++) cone += circle(px + (tilt * q) / 3, py - ph * q * 0.22, ph * (0.4 - q * 0.08))
    if (isWhite) white += cone
    else purple += cone
  }
  return { wood, leaf, purple, white }
}

/** Tempelhalle von vorn: Sockel mit Treppe, rote Wände mit Fenstern, großes graues Walmdach; `gate`: Tor mit runden Fenstern */
function templeHall(c: Ctx, cx: number, y: number, w: number, h: number, gate: boolean) {
  const { H, out } = c
  const x = cx - w / 2
  add(out, 'wall', rect(x - H * 0.012, y - H * 0.016, w + H * 0.024, H * 0.016) + rect(cx - w * 0.12, y - H * 0.016, w * 0.24, H * 0.016))
  add(out, 'accent', rect(x, y - h, w, h - H * 0.016))
  let win = ''
  if (gate) win += rect(cx - w * 0.1, y - h * 0.7, w * 0.2, h * 0.7 - H * 0.016) + circle(cx - w * 0.32, y - h * 0.55, w * 0.07) + circle(cx + w * 0.32, y - h * 0.55, w * 0.07)
  else for (let k = 0; k < 5; k++) win += rect(x + w * (0.06 + k * 0.185), y - h * 0.8, w * 0.13, h * 0.6)
  add(out, 'inkfill', win)
  add(out, 'roof', roof(cx, y - h, w * 1.24, H * (0.05 + w / H * 0.04)) + rect(cx - w * 0.3, y - h - H * (0.05 + w / H * 0.04) - H * 0.006, w * 0.6, H * 0.008))
}

/** Lieferroller mit Kasten (gelb oder blau) und Fahrer mit Helm */
function scooter(c: Ctx, x: number, s: number, dir: number, cls: 'glow' | 'arch') {
  const { H, out } = c
  const y = H * 0.975
  const d = dir
  add(out, 'inkfill', circle(x - d * s * 0.32, y - s * 0.08, s * 0.08) + circle(x + d * s * 0.32, y - s * 0.08, s * 0.08))
  add(out, 'roof', `M${f(x - d * s * 0.36)} ${f(y - s * 0.16)} H${f(x + d * s * 0.2)} L${f(x + d * s * 0.3)} ${f(y - s * 0.46)} l${f(d * s * 0.06)} 0 L${f(x + d * s * 0.3)} ${f(y - s * 0.12)} Z`)
  add(out, cls, rect(x - d * s * 0.42 - (d < 0 ? s * 0.26 : 0), y - s * 0.5, s * 0.26, s * 0.26))
  const hand = person(c, x - d * s * 0.04, s * 0.9, d, 'sitz', y - s * 0.2)
  add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} L${f(x + d * s * 0.32)} ${f(y - s * 0.44)}`)
  add(out, cls, `M${f(x - d * s * 0.04 - s * 0.08)} ${f(y - s * 0.2 - s * 0.36 - s * 0.9 * 0.42 - s * 0.04)} a${f(s * 0.09)} ${f(s * 0.08)} 0 0 1 ${f(s * 0.18)} 0 Z`)
}

/**
 * HSK 5, Rechnen im Baozi-Laden: April, der Flieder blüht am Fayuan-Tempel (法源寺丁香); Hallen mit roten Wänden und
 * grauen Dächern, davor lila und weiße Fliederbüsche. Daneben die Gasse mit Haorans Laden, aus dem Fenster dampft
 * es. Unten kommen und gehen Lieferroller, Mehlsäcke werden vom Dreirad geladen, Lena rechnet am Tisch
 */
function flieder(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.2 + r() * 200, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // in der Mitte der Tempel: rote Mauer, vorn die Torhalle mit runden Fenstern, dahinter erhöht die große Haupthalle mit
  // Glocken- und Trommelturm, im Hof dicht der Flieder. Links und rechts die Gassen mit Haorans Laden, Pappeln, Weiden
  let wood = ''
  let purple = ''
  let leafs = ''
  let white = ''
  const tx = between(c, W * 0.5)
  const tw = H * 1.5
  const ty = y0 - H * 0.06
  // Glocken- und Trommelturm, Haupthalle
  for (const sgn of [-1, 1]) {
    const bx = tx + sgn * tw * 0.36
    add(out, 'arch-far', rect(bx - H * 0.05, ty - H * 0.07, H * 0.1, H * 0.07))
    add(out, 'accent', rect(bx - H * 0.035, ty - H * 0.13, H * 0.07, H * 0.06))
    add(out, 'inkfill', circle(bx, ty - H * 0.1, H * 0.014))
    add(out, 'roof', roof(bx, ty - H * 0.13, H * 0.13, H * 0.045))
  }
  add(out, 'wall', rect(tx - tw * 0.3, ty - H * 0.02, tw * 0.6, H * 0.02))
  templeHall(c, tx, ty - H * 0.02, tw * 0.44, H * 0.15, false)
  // Fliederhaine im Hof, vor der Halle
  for (let k = 0; k < 7; k++) {
    if (k === 3) continue
    const l = lilac(tx - tw * 0.45 + k * tw * 0.15 + (r() - 0.5) * H * 0.03, y0 - H * 0.03, H * (0.17 + r() * 0.06), r)
    wood += l.wood
    leafs += l.leaf
    purple += l.purple
    white += l.white
  }
  add(out, 'ink', wood)
  add(out, 'leaf', leafs)
  add(out, 'blossom', purple)
  add(out, 'wall', white)
  wood = leafs = purple = white = ''
  // rote Tempelmauer mit Torhalle
  add(out, 'accent', rect(tx - tw / 2, y0 - H * 0.07, tw, H * 0.07))
  add(out, 'roof', rect(tx - tw / 2 - H * 0.006, y0 - H * 0.078, tw + H * 0.012, H * 0.01))
  templeHall(c, tx, y0, H * 0.34, H * 0.1, true)
  // Gassen: Bauten im Wechsel (Wohnhaus, Laden, Hof mit Tor, Backsteinhaus, großes Tor), rechts zuerst Haorans Laden
  // mit Dampf; Pappeln und Weiden in den Lücken
  const kinds: LaneKind[] = ['haus', 'laden', 'hof', 'lou', 'tor', 'haus']
  let shop = false
  let tk = 0
  for (const dir of [-1, 1]) {
    let x = tx + dir * (tw / 2 + H * 0.06)
    let ki = Math.floor(r() * kinds.length)
    while (dir < 0 ? x > -H * 0.3 : x < W + H * 0.3) {
      const mine = dir > 0 && !shop
      const kind: LaneKind = mine ? 'laden' : kinds[ki++ % kinds.length]
      const w = laneWidth(H, kind, r) * (mine ? 1.3 : 1)
      const x0 = dir < 0 ? x - w : x
      laneHouse(c, x0, y0, w, kind, false)
      if (mine) {
        shop = true
        add(out, 'ripple', steam(x0 + w * 0.3, y0 - H * 0.09, H * 0.08) + steam(x0 + w * 0.6, y0 - H * 0.09, H * 0.06))
        let bun = ''
        for (let q = 0; q < 3; q++) bun += `M${f(x0 + w * 0.12 + q * H * 0.016)} ${f(y0 - H * 0.044)} a${f(H * 0.007)} ${f(H * 0.006)} 0 0 1 ${f(H * 0.014)} 0 Z`
        add(out, 'snow', bun)
      }
      x += dir * (w + H * 0.008)
      if (r() < 0.55) {
        const gap = H * (0.08 + r() * 0.08)
        const gx = x + (dir * gap) / 2
        if (tk++ % 2 === 0) wood += barePoplar(gx, y0 + H * 0.01, H * (0.2 + r() * 0.06), r).wood
        else {
          const wl = willowGreen(gx, y0 + H * 0.01, H * (0.14 + r() * 0.04), r)
          wood += wl.trunk
          leafs += wl.twigs
        }
        x += dir * gap
      }
    }
  }
  add(out, 'ink', wood)
  add(out, 'leaf', leafs)
  add(out, 'blossom', purple)
  add(out, 'wall', white)
  mist(c, 0.46, 0.18)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.006, 240, H))
  lowSpots(c, 150 + r() * 60, 160, 34).forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 3, 2])
    if (k === 0) scooter(c, x, H * 0.13, i % 2 ? -1 : 1, i % 2 ? 'arch' : 'glow')
    else if (k === 1) {
      // Lena rechnet am Tisch mit Abakus und Heft, Haoran schaut zu
      add(out, 'roof', rect(x - H * 0.06, H * 0.93, H * 0.12, H * 0.01))
      add(out, 'ink', `M${f(x - H * 0.05)} ${f(H * 0.975)} V${f(H * 0.94)} M${f(x + H * 0.05)} ${f(H * 0.975)} V${f(H * 0.94)}`)
      add(out, 'inkfill', rect(x - H * 0.04, H * 0.915, H * 0.05, H * 0.015))
      add(out, 'wall', rect(x + H * 0.015, H * 0.918, H * 0.03, H * 0.012))
      person(c, x - H * 0.09, H * 0.11, 1, 'sitz', H * 0.94)
      coatPerson(c, x + H * 0.09, H * 0.12, -1, 'schau')
    } else if (k === 2) {
      // Mehlsäcke vom Dreirad
      add(out, 'ink', bicycle(x, H * 0.975, H * 0.035) + `M${f(x)} ${f(H * 0.957)} H${f(x - H * 0.1)}`)
      add(out, 'inkfill', circle(x - H * 0.08, H * 0.963, H * 0.012))
      let sacks = ''
      for (let q = 0; q < 3; q++) sacks += `M${f(x - H * 0.11 + q * H * 0.03)} ${f(H * 0.95)} q0 ${f(-H * 0.03)} ${f(H * 0.014)} ${f(-H * 0.03)} q${f(H * 0.014)} 0 ${f(H * 0.014)} ${f(H * 0.03)} Z`
      add(out, 'wall', sacks)
      const hand = person(c, x + H * 0.06, H * 0.11, -1, 'trag')
      add(out, 'wall', `M${f(hand.x - H * 0.02)} ${f(hand.y)} q0 ${f(-H * 0.03)} ${f(H * 0.016)} ${f(-H * 0.03)} q${f(H * 0.016)} 0 ${f(H * 0.016)} ${f(H * 0.03)} Z`)
    } else {
      // Kunden mit Baozi-Tüten
      for (const dx of [-0.03, 0.04]) {
        const hand = coatPerson(c, x + H * dx, H * 0.11, dx < 0 ? -1 : 1, 'geh')
        add(out, 'wall', rect(hand.x - H * 0.008, hand.y, H * 0.016, H * 0.02))
      }
    }
  })
  edgeTrees(c, (x, h, d) => {
    const l = lilac(x, H * 0.975, h * 0.5, r)
    add(out, 'ink', l.wood)
    add(out, 'leaf', l.leaf)
    add(out, 'blossom', l.purple)
    add(out, 'wall', l.white)
    void d
  })
}

export const DRAW_HSK5_1: Record<Scene, (c: Ctx) => void> = {
  bahnhof,
  wohnheim,
  hofhaus,
  tierlaternen,
  aprikosen,
  baugeruest,
  loewentanz,
  flieder,
}

/** Klassen, die das kleine Bild nicht kennt, auf nahe verwandte umlegen */
const MINI_CLASS: Partial<Record<InkClass, InkClass>> = {
  'arch-far': 'arch',
  far2: 'far',
  farline: 'ink',
  mid: 'far',
  cloud: 'mist',
  bird: 'ink',
  rain: 'ink',
  dusk: 'glow',
  leaf: 'far',
  flake: 'snow',
  ripple: 'ink',
  twig: 'ink',
}

/** Zeichnet mit den Helfern der großen Landschaft ins kleine Bild; `s` ist die gedachte Höhe, die die Maße setzt */
function scaled(k: MiniKit, s: number, draw: (c: Ctx) => void) {
  const tmp: InkShape[] = []
  draw({
    W: k.W,
    H: s,
    r: () => 0.5,
    pts: [],
    seal: { x: -999, y: 0 },
    out: tmp,
  })
  for (const sh of tmp) add(k.out, MINI_CLASS[sh.c] ?? sh.c, sh.d)
}

/** Kleines Bild der Rollen 1–8 für „Alle Rollen“, Kennzeichen links und in der Mitte; false, wenn `kind` nicht hierher gehört */
export function miniHsk5_1(kind: string, k: MiniKit): boolean {
  const { out, H, hills2, ground } = k
  const y = H * 0.84
  const r = () => 0.5
  switch (kind as Scene) {
    case 'bahnhof': {
      hills2(0.72, 'sanft', 0.46, [50, 70], [-8, 6])
      scaled(k, 64, (c) => {
        station(c, 50, y, 76)
        laneHouse(c, 86, y, 12, 'tor', true, true)
      })
      const lt = lanternTree(6, y, 22, r)
      add(out, 'ink', lt.wood)
      add(out, 'accent', lt.red)
      add(out, 'snow', circle(84, 8, 1.1) + circle(92, 15, 0.9) + circle(80, 20, 1.1))
      ground(0.84)
      break
    }
    case 'wohnheim': {
      add(out, 'moon', crescentMoon(14, H * 0.24, 4))
      add(out, 'star', circle(28, 6, 0.7) + circle(84, 9, 0.6))
      hills2(0.7, 'sanft', 0.44, [50, 70], [-8, 6])
      scaled(k, 60, (c) => {
        dorm(c, 40, y, 30, 20, false)
        dorm(c, 72, y, 18, 15, true)
        campusGate(c, 20, y, 34)
      })
      ground(0.84)
      break
    }
    case 'hofhaus': {
      hills2(0.72, 'sanft', 0.46, [50, 70], [-8, 6])
      scaled(k, 80, (c) => {
        laneHouse(c, 0, y, 13, 'lou', true)
        laneHouse(c, 82, y, 12, 'tor', true)
        hall(c, 50, y - 5, 40, 10, 5, true)
        yardWall(c, 20, 80, y, 6)
        flowerGate(c, 50, y, 18)
      })
      add(out, 'ink', bareTree(28, y - 5, 12, r, 1) + bareTree(73, y - 5, 10, r, -1))
      ground(0.84)
      break
    }
    case 'tierlaternen': {
      add(out, 'moon', circle(84, H * 0.2, 3.4))
      hills2(0.74, 'sanft', 0.5, [50, 70], [-8, 6])
      scaled(k, 80, (c) => {
        dragonLantern(c, 10, 64, y - 2, 22)
        zodiacLantern(c, 72, y, 16, 0)
      })
      ground(0.84)
      break
    }
    case 'aprikosen': {
      hills2(0.78, 'steil', 0.2, [36, 50], [-6, 4])
      scaled(k, 60, (c) => templeMountain(c, 46, y, 8, 40))
      for (const [x, h] of [[8, 16], [22, 13], [66, 14]] as const) {
        const a = apricot(x, y, h, r)
        add(out, 'ink', a.wood)
        add(out, 'wall', a.white)
        add(out, 'blossom', a.pink)
      }
      ground(0.84)
      break
    }
    case 'baugeruest': {
      hills2(0.72, 'sanft', 0.46, [50, 70], [-8, 6])
      scaled(k, 80, (c) => {
        oldShop(c, 4, y, 26, 14, true, true)
        oldShop(c, 32, y, 26, 14, false, false)
        bambooScaffold(c, 31, y, 28, 17)
      })
      ground(0.84)
      break
    }
    case 'loewentanz': {
      hills2(0.72, 'sanft', 0.46, [50, 70], [-8, 6])
      scaled(k, 60, (c) => {
        oldShop(c, 2, y, 22, 10, true, false)
        const ba = balloonArch(13, y, 20, 12)
        add(c.out, 'accent', ba.red)
        add(c.out, 'glow', ba.gold)
        danceLion(c, 46, y, 20, -1, false, true)
      })
      ground(0.84)
      break
    }
    case 'flieder': {
      hills2(0.72, 'sanft', 0.46, [50, 70], [-8, 6])
      scaled(k, 80, (c) => {
        templeHall(c, 42, y - 2, 34, 9, false)
        laneHouse(c, 70, y, 10, 'laden', false)
      })
      for (const x of [10, 30, 56]) {
        const l = lilac(x, y, 16, r)
        add(out, 'ink', l.wood)
        add(out, 'far', l.leaf)
        add(out, 'blossom', l.purple)
        add(out, 'wall', l.white)
      }
      ground(0.84)
      break
    }
    default:
      return false
  }
  return true
}
