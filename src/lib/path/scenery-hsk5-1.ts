// Landschaften der HSK-5-Rollen 1–8 (Januar bis April von Lenas viertem Jahr), gezeichnet mit dem Werkzeugkasten aus
// ink.ts und den Häuserreihen aus scenery-hsk4.ts; Liste, Zusammenführung und Regeln in scenery-hsk5.ts.

import {
  add,
  bareTree,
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
  figure,
  flakes,
  hangLantern,
  hiker,
  hills,
  lowOrder,
  lowSpots,
  mist,
  mountains,
  nest,
  person,
  rect,
  roof,
  sky,
  steam,
  traveller,
  tree,
} from './ink'
import { drawTown, edgeTrees, house, type MiniKit, newTown, pick } from './scenery-hsk4'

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
  let far = ''
  for (let x = -20 + r() * 30; x < W + 20; x += H * (0.06 + r() * 0.09)) {
    if (r() < 0.25) continue
    const w = H * (0.04 + r() * 0.06)
    far += rect(x, y0 - H * (0.12 + r() * 0.12), w, H * 0.2)
  }
  add(out, 'far', far)
  // der Bahnhof; links und rechts Hotels und Wohnhäuser, in den Lücken Bäume mit roten Laternen fürs Fest
  const sx = between(c, Math.max(W * 0.3, H * 1.2))
  const SW = H * 1.8
  const blocked = (x: number, w: number) => x + w > sx - SW / 2 - H * 0.06 && x < sx + SW / 2 + H * 0.06
  const t = newTown()
  let wood = ''
  let nests = ''
  let snow = ''
  let lred = ''
  let lgold = ''
  let tk = 0
  for (let x = -H * 0.1 + r() * 30; x < W + 20; ) {
    if (blocked(x, H * 0.12)) {
      x = sx + SW / 2 + H * 0.07
      continue
    }
    const n = 1 + Math.floor(r() * 3)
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
  station(c, sx, y0, SW)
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
  // Wohnheime in Gruppen, dazwischen das Heißwasserhaus, Kiefern und kahle Bäume; in der Nacht mehr Licht
  const bh = between(c, W * 0.22)
  let wood = ''
  let pines = ''
  let tk = 0
  for (let x = -H * 0.05 + r() * 20; x < W + 20; ) {
    if (x + H * 0.4 > bh - H * 0.2 && x < bh + H * 0.2) {
      boilerHouse(c, bh - H * 0.17, y0, H * 0.3)
      x = bh + H * 0.22
      continue
    }
    const n = 1 + Math.floor(r() * 2)
    for (let k = 0; k < n; k++) {
      const w = H * (0.32 + r() * 0.22)
      const h = H * (0.15 + r() * 0.06)
      dorm(c, x, y0, w, h, x > W * 0.46 && x < W * 0.9)
      x += w + H * 0.02
      if (x + H * 0.4 > bh - H * 0.2 && x < bh + H * 0.2) break
    }
    const gap = H * (0.12 + r() * 0.16)
    const tx = x + gap / 2
    if (tk++ % 2 === 0) {
      tree(c, 'kiefer', tx, y0 + H * 0.01, H * (0.13 + r() * 0.05), r() < 0.5 ? 1 : -1, true)
    } else wood += bareTree(tx, y0 + H * 0.01, H * (0.12 + r() * 0.05), r, r() < 0.5 ? 1 : -1)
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

/** Geisterwand (影壁) gegenüber dem Tor: Mauer mit Ziegeldach und rundem Ornament in der Mitte */
function screenWall(c: Ctx, cx: number, y: number, w: number) {
  const { H, out } = c
  const h = H * 0.09
  add(out, 'arch-far', rect(cx - w / 2, y - h, w, h))
  add(out, 'roof', roof(cx, y - h, w * 1.12, H * 0.04) + rect(cx - w / 2 - H * 0.004, y - H * 0.012, w + H * 0.008, H * 0.012))
  add(out, 'wall', `M${f(cx - w * 0.3)} ${f(y - h * 0.55)} L${f(cx)} ${f(y - h * 0.88)} L${f(cx + w * 0.3)} ${f(y - h * 0.55)} L${f(cx)} ${f(y - h * 0.22)} Z`)
  add(out, 'accent', `M${f(cx - w * 0.06)} ${f(y - h * 0.55)} a${f(w * 0.06)} ${f(w * 0.06)} 0 1 0 ${f(w * 0.12)} 0 a${f(w * 0.06)} ${f(w * 0.06)} 0 1 0 ${f(-w * 0.12)} 0 Z`)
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

/** Goldfischbecken aus Keramik auf einem Steinsockel, oben eine dünne Eisschicht */
function fishTank(c: Ctx, x: number, y: number, s: number) {
  const { out } = c
  add(out, 'roof', rect(x - s * 0.3, y - s * 0.1, s * 0.6, s * 0.1))
  add(out, 'arch', `M${f(x - s * 0.4)} ${f(y - s * 0.62)} H${f(x + s * 0.4)} Q${f(x + s * 0.42)} ${f(y - s * 0.12)} ${f(x + s * 0.22)} ${f(y - s * 0.1)} H${f(x - s * 0.22)} Q${f(x - s * 0.42)} ${f(y - s * 0.12)} ${f(x - s * 0.4)} ${f(y - s * 0.62)} Z`)
  add(out, 'snow', rect(x - s * 0.42, y - s * 0.66, s * 0.84, s * 0.05))
  add(out, 'twig', `M${f(x - s * 0.3)} ${f(y - s * 0.42)} q${f(s * 0.3)} ${f(s * 0.08)} ${f(s * 0.6)} 0`)
}

/** Granatapfelbaum im Holzkübel, im Winter kahl */
function potTree(c: Ctx, x: number, y: number, s: number) {
  const { r, out } = c
  add(out, 'roof', `M${f(x - s * 0.22)} ${f(y - s * 0.3)} H${f(x + s * 0.22)} L${f(x + s * 0.18)} ${f(y)} H${f(x - s * 0.18)} Z`)
  add(out, 'ink', bareTree(x, y - s * 0.3, s * 0.9, r, 1))
}

/**
 * HSK 5, Xiaoyu bei Haorans Eltern: Februar in alten Hofhäusern von innen gesehen, Halle hinter Halle mit roten Säulen
 * und Gitterfenstern, Geisterwände, Goldfischbecken, Granatapfel im Kübel (天棚鱼缸石榴树), unter den Traufen der
 * Wintervorrat aus Kohl und Briketts; kahle Jujuben, Elstern. Unten Xiaoyu mit Geschenken, die Eltern begrüßen sie
 */
function hofhaus(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * W * 0.2, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  // Dächer der Nachbarhöfe dahinter
  let backRoofs = ''
  for (let x = -20 + r() * 20; x < W + 20; x += H * (0.22 + r() * 0.12)) backRoofs += roof(x, H * 0.36, H * (0.2 + r() * 0.08), H * 0.04) + rect(x - H * 0.09, H * 0.36, H * 0.18, H * 0.05)
  add(out, 'far', backRoofs)
  const y0 = H * 0.48
  // Höfe nacheinander: Haupthalle, Seitenhallen, dazwischen Geisterwände und Bäume; Schmuck im Hof abwechselnd
  let wood = ''
  let kk = Math.floor(r() * 3)
  for (let x = -H * 0.05 + r() * 30; x < W + 40; kk++) {
    const kind = kk % 3
    if (kind === 1) {
      // Geisterwand mit Jujube dahinter
      const sw = H * (0.26 + r() * 0.08)
      wood += bareTree(x + sw * 0.8, y0 - H * 0.02, H * 0.22, r, -1)
      screenWall(c, x + sw / 2, y0, sw)
      x += sw + H * (0.08 + r() * 0.1)
      continue
    }
    // Seitenhalle, Haupthalle, Seitenhalle
    const sideW = H * (0.18 + r() * 0.06)
    const mainW = H * (0.42 + r() * 0.16)
    hall(c, x + sideW / 2, y0, sideW, H * 0.075, 3, r() < 0.4)
    hall(c, x + sideW + H * 0.04 + mainW / 2, y0 - H * 0.01, mainW, H * 0.1, 5, true)
    const x2 = x + sideW + mainW + H * 0.08
    hall(c, x2 + sideW / 2, y0, sideW, H * 0.075, 3, r() < 0.4)
    // im Hof: Fischbecken und Granatapfel, oder Kohl und Briketts
    const mid = x + sideW + H * 0.04 + mainW / 2
    if (kind === 0) {
      fishTank(c, mid - mainW * 0.25, y0 + H * 0.02, H * 0.09)
      potTree(c, mid + mainW * 0.25, y0 + H * 0.02, H * 0.12)
      potTree(c, mid - mainW * 0.42, y0 + H * 0.02, H * 0.1)
    } else winterStore(c, mid - mainW * 0.3, y0 + H * 0.01, H * 0.12)
    x = x2 + sideW + H * (0.1 + r() * 0.1)
  }
  add(out, 'ink', wood)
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

/** Laternenfigur eines Tierkreistiers auf einem Sockel: einfache Umrisse, leuchtend, mit roten Zeichnungen */
function zodiacLantern(c: Ctx, x: number, y: number, s: number, kind: number) {
  const { out } = c
  let body = ''
  let red = ''
  const k = kind % 6
  if (k === 0) {
    // Hase: rundlicher Körper, lange Ohren
    body += `M${f(x - s * 0.3)} ${f(y)} Q${f(x - s * 0.4)} ${f(y - s * 0.4)} ${f(x)} ${f(y - s * 0.42)} Q${f(x + s * 0.3)} ${f(y - s * 0.4)} ${f(x + s * 0.3)} ${f(y)} Z`
    body += circle(x + s * 0.2, y - s * 0.5, s * 0.14)
    body += `M${f(x + s * 0.18)} ${f(y - s * 0.6)} l${f(-s * 0.04)} ${f(-s * 0.3)} l${f(s * 0.07)} 0 Z M${f(x + s * 0.26)} ${f(y - s * 0.6)} l${f(s * 0.03)} ${f(-s * 0.3)} l${f(s * 0.07)} ${f(s * 0.02)} Z`
    red += circle(x + s * 0.25, y - s * 0.52, s * 0.025)
  } else if (k === 1) {
    // Hahn: Körper, hoher Schwanz, roter Kamm
    body += `M${f(x - s * 0.25)} ${f(y - s * 0.2)} Q${f(x - s * 0.5)} ${f(y - s * 0.9)} ${f(x - s * 0.1)} ${f(y - s * 0.5)} L${f(x + s * 0.15)} ${f(y - s * 0.55)} L${f(x + s * 0.18)} ${f(y - s * 0.8)} L${f(x + s * 0.3)} ${f(y - s * 0.7)} L${f(x + s * 0.25)} ${f(y - s * 0.4)} Q${f(x + s * 0.2)} ${f(y - s * 0.12)} ${f(x)} ${f(y - s * 0.12)} Z`
    body += `M${f(x - s * 0.04)} ${f(y - s * 0.12)} V${f(y)} M${f(x + s * 0.06)} ${f(y - s * 0.12)} V${f(y)}`
    red += `M${f(x + s * 0.14)} ${f(y - s * 0.8)} q${f(s * 0.06)} ${f(-s * 0.08)} ${f(s * 0.14)} ${f(-s * 0.02)} l${f(-s * 0.04)} ${f(s * 0.1)} Z`
  } else if (k === 2) {
    // Pferd im Sprung
    body += `M${f(x - s * 0.4)} ${f(y - s * 0.35)} Q${f(x - s * 0.1)} ${f(y - s * 0.5)} ${f(x + s * 0.22)} ${f(y - s * 0.42)} L${f(x + s * 0.4)} ${f(y - s * 0.75)} L${f(x + s * 0.52)} ${f(y - s * 0.66)} L${f(x + s * 0.34)} ${f(y - s * 0.32)} Q${f(x + s * 0.2)} ${f(y - s * 0.18)} ${f(x - s * 0.3)} ${f(y - s * 0.2)} Z`
    body += `M${f(x - s * 0.3)} ${f(y - s * 0.22)} L${f(x - s * 0.42)} ${f(y)} M${f(x - s * 0.22)} ${f(y - s * 0.22)} L${f(x - s * 0.16)} ${f(y)} M${f(x + s * 0.2)} ${f(y - s * 0.24)} L${f(x + s * 0.36)} ${f(y - s * 0.06)} M${f(x + s * 0.14)} ${f(y - s * 0.24)} L${f(x + s * 0.18)} ${f(y)}`
    red += `M${f(x + s * 0.32)} ${f(y - s * 0.7)} q${f(-s * 0.12)} ${f(s * 0.1)} ${f(-s * 0.16)} ${f(s * 0.28)} l${f(s * 0.06)} 0 Z`
  } else if (k === 3) {
    // Ziege mit geschwungenen Hörnern
    body += `M${f(x - s * 0.32)} ${f(y - s * 0.2)} Q${f(x - s * 0.35)} ${f(y - s * 0.5)} ${f(x)} ${f(y - s * 0.48)} Q${f(x + s * 0.22)} ${f(y - s * 0.48)} ${f(x + s * 0.25)} ${f(y - s * 0.2)} Z`
    body += `M${f(x + s * 0.15)} ${f(y - s * 0.45)} L${f(x + s * 0.32)} ${f(y - s * 0.72)} L${f(x + s * 0.44)} ${f(y - s * 0.6)} L${f(x + s * 0.28)} ${f(y - s * 0.4)} Z`
    body += `M${f(x - s * 0.24)} ${f(y - s * 0.2)} V${f(y)} M${f(x - s * 0.12)} ${f(y - s * 0.2)} V${f(y)} M${f(x + s * 0.1)} ${f(y - s * 0.2)} V${f(y)} M${f(x + s * 0.2)} ${f(y - s * 0.2)} V${f(y)}`
    red += `M${f(x + s * 0.3)} ${f(y - s * 0.7)} q${f(-s * 0.12)} ${f(-s * 0.12)} ${f(-s * 0.16)} ${f(s * 0.02)} q${f(s * 0.06)} ${f(-s * 0.06)} ${f(s * 0.12)} ${f(s * 0.04)} Z`
  } else if (k === 4) {
    // Schwein: runder Körper, Rüssel
    body += `M${f(x - s * 0.38)} ${f(y - s * 0.12)} Q${f(x - s * 0.42)} ${f(y - s * 0.5)} ${f(x)} ${f(y - s * 0.5)} Q${f(x + s * 0.4)} ${f(y - s * 0.48)} ${f(x + s * 0.4)} ${f(y - s * 0.2)} Q${f(x + s * 0.3)} ${f(y - s * 0.08)} ${f(x - s * 0.38)} ${f(y - s * 0.12)} Z`
    body += `M${f(x - s * 0.28)} ${f(y - s * 0.12)} V${f(y)} M${f(x + s * 0.24)} ${f(y - s * 0.12)} V${f(y)}`
    red += circle(x + s * 0.42, y - s * 0.3, s * 0.05) + `M${f(x + s * 0.2)} ${f(y - s * 0.48)} l${f(s * 0.08)} ${f(-s * 0.12)} l${f(s * 0.04)} ${f(s * 0.14)} Z`
  } else {
    // Affe, sitzend mit Pfirsich
    body += `M${f(x - s * 0.2)} ${f(y)} Q${f(x - s * 0.28)} ${f(y - s * 0.4)} ${f(x)} ${f(y - s * 0.42)} Q${f(x + s * 0.28)} ${f(y - s * 0.4)} ${f(x + s * 0.2)} ${f(y)} Z`
    body += circle(x, y - s * 0.56, s * 0.15)
    body += `M${f(x - s * 0.2)} ${f(y - s * 0.1)} Q${f(x - s * 0.5)} ${f(y - s * 0.1)} ${f(x - s * 0.45)} ${f(y - s * 0.4)}`
    red += circle(x + s * 0.16, y - s * 0.26, s * 0.08) + circle(x - s * 0.15, y - s * 0.58, s * 0.05) + circle(x + s * 0.15, y - s * 0.58, s * 0.05)
  }
  add(out, 'roof', rect(x - s * 0.46, y, s * 0.92, s * 0.08))
  add(out, 'halo', `M${f(x - s * 0.7)} ${f(y)} a${f(s * 0.7)} ${f(s * 0.5)} 0 0 1 ${f(s * 1.4)} 0 Z`)
  add(out, 'glow', body)
  add(out, 'ink', body)
  add(out, 'accent', red)
}

/**
 * Drachenlaterne: langer Leib in Wellen, zum Schwanz hin dünner, getragen von Stangen, die im Boden stehen; großer Kopf
 * mit offenem Maul, Hörnern und Mähne, Schuppen als rote Punkte, am Ende eine Schwanzflosse
 */
function dragonLantern(c: Ctx, x0: number, x1: number, y: number, s: number) {
  const { out } = c
  const N = 40
  const mid = (k: number) => {
    const t = k / N
    return { x: x0 + (x1 - x0) * t, y: y - s * (0.62 + 0.2 * Math.sin(t * Math.PI * 2.6 + 0.4)), w: s * (0.12 - 0.07 * t) }
  }
  let up = ''
  let dn = ''
  let spikes = ''
  let scales = ''
  for (let k = 0; k <= N; k++) {
    const p = mid(k)
    up += `${k ? ' L' : 'M'}${f(p.x)} ${f(p.y - p.w)}`
    dn = ` L${f(p.x)} ${f(p.y + p.w)}` + dn
    if (k % 3 === 1 && k < N - 2) spikes += `M${f(p.x - s * 0.03)} ${f(p.y - p.w)} l${f(s * 0.03)} ${f(-s * 0.06)} l${f(s * 0.03)} ${f(s * 0.06)} Z`
    if (k % 2 === 0 && k > 1 && k < N - 1) scales += circle(p.x, p.y, p.w * 0.35)
  }
  const body = up + dn + ' Z'
  let poles = ''
  for (const k of [3, 12, 21, 30, 38]) {
    const p = mid(k)
    poles += `M${f(p.x)} ${f(p.y + p.w)} V${f(y)}`
  }
  // Kopf links: Oberkiefer, Unterkiefer, Auge, Hörner, Bart
  const h = mid(0)
  const head =
    `M${f(h.x + s * 0.04)} ${f(h.y - s * 0.13)} Q${f(h.x - s * 0.12)} ${f(h.y - s * 0.22)} ${f(h.x - s * 0.34)} ${f(h.y - s * 0.1)} L${f(h.x - s * 0.36)} ${f(h.y - s * 0.03)}` +
    ` L${f(h.x - s * 0.18)} ${f(h.y - s * 0.02)} L${f(h.x - s * 0.32)} ${f(h.y + s * 0.08)} Q${f(h.x - s * 0.12)} ${f(h.y + s * 0.14)} ${f(h.x + s * 0.04)} ${f(h.y + s * 0.12)} Z`
  const horns = `M${f(h.x - s * 0.04)} ${f(h.y - s * 0.16)} q${f(s * 0.04)} ${f(-s * 0.14)} ${f(s * 0.14)} ${f(-s * 0.2)} M${f(h.x - s * 0.1)} ${f(h.y - s * 0.17)} q${f(s * 0.02)} ${f(-s * 0.12)} ${f(s * 0.1)} ${f(-s * 0.2)}`
  const beard = `M${f(h.x - s * 0.33)} ${f(h.y - s * 0.07)} q${f(-s * 0.08)} ${f(s * 0.02)} ${f(-s * 0.12)} ${f(s * 0.12)} M${f(h.x - s * 0.3)} ${f(h.y + s * 0.07)} q${f(-s * 0.06)} ${f(s * 0.04)} ${f(-s * 0.08)} ${f(s * 0.12)}`
  const t = mid(N)
  const tail = `M${f(t.x)} ${f(t.y - t.w)} l${f(s * 0.16)} ${f(-s * 0.14)} l${f(-s * 0.04)} ${f(s * 0.14)} l${f(s * 0.12)} ${f(s * 0.06)} L${f(t.x)} ${f(t.y + t.w)} Z`
  add(out, 'ink', poles)
  add(out, 'halo', `M${f(x0 - s * 0.4)} ${f(y)} Q${f((x0 + x1) / 2)} ${f(y - s * 1.4)} ${f(x1 + s * 0.4)} ${f(y)} Z`)
  add(out, 'accent', spikes)
  add(out, 'glow', body + head + tail)
  add(out, 'ink', body + head + tail + horns + beard)
  add(out, 'accent', scales + circle(h.x - s * 0.14, h.y - s * 0.1, s * 0.025) + `M${f(h.x + s * 0.04)} ${f(h.y - s * 0.13)} q${f(s * 0.08)} ${f(-s * 0.06)} ${f(s * 0.06)} ${f(s * 0.06)} q${f(s * 0.06)} ${f(s * 0.02)} ${f(-s * 0.02)} ${f(s * 0.1)} Z`)
}

/** Wohnhaus am Ufer in der Neujahrsnacht: helle Fenster mit roten runden Scherenschnitten, umgedrehtes 福 an der Tür */
function festHouse(c: Ctx, x: number, y: number, w: number, h: number) {
  const { H, r, out } = c
  add(out, 'arch-far', rect(x, y - h, w, h))
  add(out, 'roof', roof(x + w / 2, y - h + H * 0.004, w * 1.1, H * 0.045))
  let lit = ''
  let cut = ''
  const n = Math.max(2, Math.floor(w / (H * 0.06)))
  for (let k = 0; k < n; k++) {
    const wx = x + (w * (k + 0.5)) / n - H * 0.017
    if (k === Math.floor(n / 2)) {
      add(out, 'roof', rect(wx, y - h * 0.62, H * 0.034, h * 0.62))
      cut += `M${f(wx + H * 0.017)} ${f(y - h * 0.5)} l${f(H * 0.012)} ${f(H * 0.012)} l${f(-H * 0.012)} ${f(H * 0.012)} l${f(-H * 0.012)} ${f(-H * 0.012)} Z`
      continue
    }
    lit += rect(wx, y - h * 0.7, H * 0.034, h * 0.4)
    if (r() < 0.7) cut += circle(wx + H * 0.017, y - h * 0.5, H * 0.011)
  }
  add(out, 'glow', lit)
  add(out, 'accent', cut)
}

/**
 * HSK 5, Neujahr und die zwölf Tiere: Neujahrsnacht am See, am Ufer eine Laternenschau mit Figuren der Tierkreistiere
 * und einem langen Drachen auf Stangen; dahinter Häuser mit hellen Fenstern, roten Scherenschnitten und umgedrehtem
 * 福 an den Türen. Unten Trommler, Kinder mit Laternen, die Familie auf dem Heimweg
 */
function tierlaternen(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.56)} H-20 Z`)
  add(out, 'moon', crescentMoon(W * 0.8, H * 0.1, H * 0.03))
  let stars = ''
  for (let k = 0; k < W / 50; k++) stars += circle(r() * W, H * (0.02 + r() * 0.24), 0.8 + r() * 0.6)
  add(out, 'star', stars)
  mountains(c, 'far2', 'sanft', { base: 0.38, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.44
  // Häuser in Gruppen am hinteren Ufer
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const w = H * (0.16 + r() * 0.12)
      festHouse(c, x, H * 0.4, w, H * (0.07 + r() * 0.03))
      x += w + H * 0.015
    }
    x += H * (0.15 + r() * 0.25)
  }
  // Laternenschau am Ufer: Tiere, dazwischen der Drache
  const dx = between(c, W * 0.45)
  let kind = Math.floor(r() * 6)
  for (let x = H * 0.25 + r() * 40; x < W - H * 0.2; x += H * (0.3 + r() * 0.12)) {
    if (Math.abs(x - dx) < H * 0.75) continue
    zodiacLantern(c, x, y0, H * (0.2 + r() * 0.05), kind++)
  }
  dragonLantern(c, dx - H * 0.6, dx + H * 0.6, y0, H * 0.3)
  mist(c, 0.47, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 240, H))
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

/** Bergtempel am Hang: Hallen auf Terrassen übereinander, rote Mauern, graue Dächer, weiße Treppe in der Mitte */
function hillTemple(c: Ctx, cx: number, y: number, s: number) {
  const { H, out } = c
  let walls = ''
  let roofs = ''
  let terr = ''
  let lit = ''
  // Hallen den Hang hinauf, jede ein Stück weiter links und höher, verbunden durch eine Treppe
  for (let k = 0; k < 3; k++) {
    const w = s * (0.8 - k * 0.15)
    const hx = cx - k * s * 0.42
    const ty = y - k * s * 0.24
    terr += rect(hx - w * 0.6, ty - s * 0.05, w * 1.2, s * 0.05)
    walls += rect(hx - w / 2, ty - s * 0.05 - s * 0.14, w, s * 0.14)
    roofs += roof(hx, ty - s * 0.19, w * 1.25, s * 0.1)
    lit += rect(hx - s * 0.04, ty - s * 0.05 - s * 0.1, s * 0.08, s * 0.1)
    if (k) terr += `M${f(hx + w * 0.55)} ${f(ty - s * 0.05)} L${f(hx + s * 0.42 - w * 0.2)} ${f(ty + s * 0.24 - s * 0.05)} l${f(s * 0.04)} 0 L${f(hx + w * 0.6)} ${f(ty - s * 0.05)} Z`
  }
  add(out, 'wall', terr)
  add(out, 'accent', walls)
  add(out, 'roof', roofs)
  add(out, 'inkfill', lit)
  void H
}

/**
 * HSK 5, Haoran will kündigen: März in den Westbergen, an allen Hängen blühen Aprikosenbäume weiß und rosa, am Hang ein
 * Tempel mit Hallen auf Terrassen den Hang hinauf; links in der Ferne der Dunst
 * der Stadt mit ihren Türmen. Unten Wanderer, Haoran auf einem Stein, der nachdenkt, ein Picknick unter Blüten
 */
function aprikosen(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.75 + r() * W * 0.15, 0.08)
  // ferne Stadt im Dunst, nur links
  let city = ''
  for (let x = -10; x < Math.min(W * 0.3, H * 1.4); x += H * (0.03 + r() * 0.04)) city += rect(x, H * (0.24 + r() * 0.08), H * (0.025 + r() * 0.025), H * 0.3)
  add(out, 'far2', city)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.22, vary: 0.05, wide: [1.2, 2], gap: [-0.3, 0.1], shoulders: 2 })
  const base = H * 0.5
  const peaks = mountains(c, 'far', 'sanft', { base: 0.5, top: 0.2, vary: 0.08, wide: [0.7, 1.1], gap: [-0.1, 0.3], shoulders: 2, folds: true })
  // Tempel am Hang eines Berges, Steinweg im Zickzack hinauf mit Gabel und Wegstein
  // am Hang des höchsten Bergs in der Mitte der Rolle, nicht unter einer Station
  const mids = peaks.filter((p) => p.x > W * 0.3 && p.x < W * 0.8)
  const top = (mids.length ? mids : peaks).reduce((a, b) => (b.y < a.y ? b : a))
  const tx = top.x + top.w * 0.22
  const ty = crestAt(peaks, base, tx, 'sanft') + H * 0.1
  hillTemple(c, tx, ty, H * 0.24)
  // Aprikosenbäume auf den Hängen, in Gruppen, unten größer
  let wood = ''
  let white = ''
  let pink = ''
  for (let x = 10 + r() * 30; x < W; x += H * (0.04 + r() * 0.08)) {
    if (Math.abs(x - tx) < H * 0.22) continue
    const crest = crestAt(peaks, base, x, 'sanft')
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
  add(out, 'ink', wood)
  add(out, 'wall', white)
  add(out, 'blossom', pink)
  mist(c, 0.46, 0.18)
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
  // Ladenhäuser in Gruppen; um die Mitte zwei unter dem Gerüst
  const sc = [between(c, W * 0.35), between(c, W * 0.75)]
  let willows = ''
  let twigs = ''
  let done = 0
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    const n = 2 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const w = H * (0.14 + r() * 0.08)
      const h = H * (0.14 + r() * 0.04)
      const here = sc.findIndex((m) => Math.abs(x + w / 2 - m) < w * 0.6)
      oldShop(c, x, y0, w, h, r() < 0.45, r() < 0.3)
      if (here >= 0 && !(done & (1 << here))) {
        bambooScaffold(c, x - H * 0.01, y0, w + H * 0.02, h + H * 0.04)
        done |= 1 << here
      }
      x += w + H * 0.006
    }
    const gap = H * (0.1 + r() * 0.14)
    const wl = willowGreen(x + gap / 2, y0 + H * 0.01, H * (0.13 + r() * 0.05), r)
    willows += wl.trunk
    twigs += wl.twigs
    x += gap
  }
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

/** Tanzlöwe: großer Kopf mit Augen, Horn und Fransen, Leib mit Fell, zwei Beinpaare (zwei Tänzer darunter) */
function lion(c: Ctx, x: number, y: number, s: number, dir: number, rear: boolean) {
  const { out } = c
  const d = dir
  // Leib vom Kopf nach hinten, Rücken leicht gewölbt, bei `rear` aufgerichtet
  const hx = x + d * s * 0.32
  const hy = y - s * (rear ? 0.78 : 0.6)
  // Leib als runder Buckel mit Fransen unten und Schwanzbüschel
  const tx = x - d * s * 0.5
  const ty = y - s * 0.42
  const body =
    `M${f(hx - d * s * 0.08)} ${f(hy - s * 0.12)} C${f(hx - d * s * 0.3)} ${f(hy - s * 0.32)} ${f(tx + d * s * 0.05)} ${f(ty - s * 0.36)} ${f(tx)} ${f(ty)}` +
    ` Q${f(tx + d * s * 0.12)} ${f(ty + s * 0.1)} ${f(tx + d * s * 0.25)} ${f(ty + s * 0.04)} L${f(hx - d * s * 0.1)} ${f(hy + s * 0.14)} Z`
  let fur = ''
  for (let k = 0; k <= 8; k++) {
    const t = k / 8
    const fx = hx - d * s * 0.1 + (tx + d * s * 0.25 - (hx - d * s * 0.1)) * t
    const fy = hy + s * 0.14 + (ty + s * 0.04 - (hy + s * 0.14)) * t
    fur += `M${f(fx)} ${f(fy)} l${f(-d * s * 0.01)} ${f(s * 0.07)}`
  }
  fur += `M${f(tx)} ${f(ty)} q${f(-d * s * 0.08)} ${f(-s * 0.04)} ${f(-d * s * 0.1)} ${f(-s * 0.12)} M${f(tx)} ${f(ty)} q${f(-d * s * 0.1)} ${f(s * 0.02)} ${f(-d * s * 0.14)} ${f(-s * 0.04)}`
  const legs =
    `M${f(hx - d * s * 0.12)} ${f(hy + s * 0.12)} l${f(d * s * 0.03)} ${f(y - hy - s * 0.12)} M${f(hx - d * s * 0.2)} ${f(hy + s * 0.12)} l${f(-d * s * 0.04)} ${f(y - hy - s * 0.12)}` +
    ` M${f(tx + d * s * 0.2)} ${f(ty + s * 0.06)} L${f(x - d * s * 0.26)} ${f(y)} M${f(tx + d * s * 0.12)} ${f(ty + s * 0.08)} L${f(x - d * s * 0.36)} ${f(y)}`
  const head = `M${f(hx - s * 0.16)} ${f(hy)} a${f(s * 0.16)} ${f(s * 0.15)} 0 1 0 ${f(s * 0.32)} 0 a${f(s * 0.16)} ${f(s * 0.15)} 0 1 0 ${f(-s * 0.32)} 0 Z`
  const mouth = `M${f(hx + d * s * 0.02)} ${f(hy + s * 0.04)} q${f(d * s * 0.1)} ${f(s * 0.06)} ${f(d * s * 0.16)} ${f(-s * 0.02)}`
  const eyes = circle(hx + d * s * 0.06, hy - s * 0.05, s * 0.04) + circle(hx - d * s * 0.04, hy - s * 0.06, s * 0.035)
  const horn = `M${f(hx - s * 0.02)} ${f(hy - s * 0.15)} l${f(s * 0.03)} ${f(-s * 0.08)} l${f(s * 0.03)} ${f(s * 0.08)} Z`
  add(out, 'accent', body)
  add(out, 'glow', head + horn)
  add(out, 'ink', legs + mouth + head)
  add(out, 'spark', fur)
  add(out, 'wall', eyes)
  add(out, 'inkfill', circle(hx + d * s * 0.065, hy - s * 0.05, s * 0.015) + circle(hx - d * s * 0.035, hy - s * 0.06, s * 0.013))
}

/** Pfahlfeld für den Löwentanz (梅花桩): Pfähle verschiedener Höhe mit Plattformen, auf zweien ein Löwe */
function lionPoles(c: Ctx, cx: number, y: number, s: number) {
  const { H, out } = c
  const tops: [number, number][] = []
  let poles = ''
  let plates = ''
  const hs = [0.5, 0.75, 1, 0.85, 0.6, 0.9, 0.7]
  hs.forEach((h, k) => {
    const px = cx - s * 0.9 + k * s * 0.3
    const py = y - s * h
    poles += rect(px - H * 0.004, py, H * 0.008, y - py)
    plates += rect(px - s * 0.07, py - H * 0.006, s * 0.14, H * 0.006)
    tops.push([px, py - H * 0.006])
  })
  add(out, 'accent', poles)
  add(out, 'roof', plates)
  // Löwe auf zwei Pfählen: Hinterbeine auf dem einen, Vorderbeine auf dem nächsten
  const [ax, ay] = tops[1]
  lion(c, ax + s * 0.15, ay, s * 0.5, 1, true)
  const [bx, by] = tops[5]
  lion(c, bx, by, s * 0.5, -1, false)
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
 * HSK 5, Eröffnung mit Löwentanz: März, Haorans Laden öffnet in der alten Ladenstraße. Vor dem Laden tanzen zwei Löwen
 * auf hohen Pfählen, ein roter aufblasbarer Bogen steht über dem Eingang, Blumenkörbe auf Ständern säumen die Straße,
 * Ballonsäulen. Unten das rote Band mit der Seidenblume zum Durchschneiden, Trommeln und Becken, die Schlange am Fenster
 */
function loewentanz(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.6 + r() * 200, 0.08)
  mountains(c, 'far2', 'sanft', { base: 0.4, top: 0.27, vary: 0.04, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const back = newTown()
  for (let x = -20 + r() * 30; x < W + 20; x += H * (0.26 + r() * 0.2)) {
    const w = H * (0.18 + r() * 0.12)
    house(back, x, y0 - H * 0.06, w, H * (0.16 + r() * 0.08), H, r, pick(r, ['balkon', 'raster', 'paar'] as const), pick(r, ['flach', 'haus', 'schild'] as const), false, 0)
  }
  add(out, 'far', back.body)
  add(out, 'far2', back.win + back.trim + back.roof)
  // Haorans Laden in der Mitte mit Bogen und Pfählen davor, links und rechts Ladenhäuser und Blumenkörbe
  const shop = between(c, W * 0.42)
  const sw = H * 0.3
  let stands = ''
  let flowers = ''
  let reds = ''
  let leaves = ''
  let wood = ''
  let twigs = ''
  for (let x = -H * 0.05 + r() * 30; x < W + 20; ) {
    if (x + H * 0.2 > shop - sw && x < shop + sw + H * 0.7) {
      x = shop + sw + H * 0.72
      continue
    }
    const n = 2 + Math.floor(r() * 2)
    for (let k = 0; k < n; k++) {
      const w = H * (0.14 + r() * 0.08)
      oldShop(c, x, y0, w, H * (0.14 + r() * 0.04), r() < 0.7, r() < 0.3)
      x += w + H * 0.006
    }
    const gap = H * (0.1 + r() * 0.12)
    const wl = willowGreen(x + gap / 2, y0 + H * 0.01, H * (0.13 + r() * 0.05), r)
    wood += wl.trunk
    twigs += wl.twigs
    x += gap
  }
  add(out, 'ink', wood)
  add(out, 'leaf', twigs)
  // der Laden: breiter, frisch gestrichen, großes Schild, davor der Bogen und Ballonsäulen
  oldShop(c, shop - sw / 2, y0, sw, H * 0.17, true, false)
  add(out, 'accent', rect(shop - sw * 0.35, y0 - H * 0.115, sw * 0.7, H * 0.03))
  add(out, 'glow', rect(shop - sw * 0.3, y0 - H * 0.108, sw * 0.6, H * 0.016))
  const ba = balloonArch(shop, y0, sw * 0.9, H * 0.2)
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
  for (let k = 0; k < 4; k++) {
    const fb = flowerBasket(shop - sw * 1.3 + (k > 1 ? sw * 2.6 : 0) + (k % 2) * H * 0.06 * (k > 1 ? 1 : -1), y0, H * 0.16)
    stands += fb.stand
    flowers += fb.flowers
    reds += fb.red
    leaves += fb.leaf
  }
  add(out, 'ink', stands)
  add(out, 'leaf', leaves)
  add(out, 'blossom', flowers)
  add(out, 'accent', reds)
  lionPoles(c, shop + sw + H * 0.35, y0, H * 0.3)
  mist(c, 0.48, 0.16)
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
  // dicke Rispen, über die obere Hälfte des Buschs verteilt, Spitzen nach oben
  for (let k = 0; k < 15; k++) {
    const a = 0.15 + (k / 14) * (Math.PI - 0.3) + (r() - 0.5) * 0.2
    const rad = 0.65 + r() * 0.35
    const px = x - Math.cos(a) * bw * rad
    const py = y - h * 0.48 - Math.sin(a) * h * 0.34 * rad
    const ph = h * (0.13 + r() * 0.05)
    const tilt = -Math.cos(a) * ph * 0.25
    const cone = `M${f(px - ph * 0.32)} ${f(py)} Q${f(px - ph * 0.3 + tilt)} ${f(py - ph * 0.8)} ${f(px + tilt)} ${f(py - ph * 1.1)} Q${f(px + ph * 0.3 + tilt)} ${f(py - ph * 0.8)} ${f(px + ph * 0.32)} ${f(py)} Q${f(px)} ${f(py + ph * 0.18)} ${f(px - ph * 0.32)} ${f(py)} Z`
    if (k % 3 === 1) white += cone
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
  // der Tempel: Torhalle, zwei Haupthallen, dazwischen Mauern; Hutong-Häuser und Haorans Laden in den Lücken
  let wood = ''
  let purple = ''
  let leafs = ''
  let white = ''
  let kk = 0
  for (let x = -H * 0.05 + r() * 30; x < W + 20; kk++) {
    if (kk % 2 === 0) {
      // Tempelabschnitt: Mauer, Halle, Fliederbüsche davor
      const w = H * (0.36 + r() * 0.12)
      add(out, 'accent', rect(x - H * 0.06, y0 - H * 0.06, w + H * 0.12, H * 0.06))
      add(out, 'roof', rect(x - H * 0.065, y0 - H * 0.068, w + H * 0.13, H * 0.01))
      templeHall(c, x + w / 2, y0 - H * 0.03, w, H * (0.1 + r() * 0.03), kk % 4 === 0)
      for (let q = 0; q < 3; q++) {
        const l = lilac(x + w * (0.05 + q * 0.45) + (r() - 0.5) * H * 0.04, y0 + H * 0.01, H * (0.17 + r() * 0.05), r)
        wood += l.wood
        leafs += l.leaf
        purple += l.purple
        white += l.white
      }
      x += w + H * (0.14 + r() * 0.08)
    } else {
      // Gasse mit grauen Häusern; eins davon Haorans Laden mit Dampf und Schild
      const n = 2 + Math.floor(r() * 2)
      for (let q = 0; q < n; q++) {
        const w = H * (0.12 + r() * 0.06)
        const h = H * (0.07 + r() * 0.02)
        add(out, 'arch-far', rect(x, y0 - h, w, h))
        add(out, 'roof', roof(x + w / 2, y0 - h + H * 0.004, w * 1.1, H * 0.04))
        if (q === 1) {
          add(out, 'glow', rect(x + w * 0.2, y0 - h * 0.7, w * 0.6, h * 0.45))
          add(out, 'accent', rect(x + w * 0.15, y0 - h - H * 0.002, w * 0.7, H * 0.016))
          add(out, 'ripple', steam(x + w * 0.5, y0 - h - H * 0.02, H * 0.08))
        } else add(out, 'roof', rect(x + w * 0.35, y0 - h * 0.7, w * 0.3, h * 0.7))
        x += w + H * 0.008
      }
      const gap = H * (0.08 + r() * 0.1)
      const l = lilac(x + gap / 2, y0 + H * 0.01, H * 0.16, r)
      wood += l.wood
      leafs += l.leaf
      purple += l.purple
      white += l.white
      x += gap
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
  draw({ W: k.W, H: s, r: () => 0.5, pts: [], seal: { x: -999, y: 0 }, out: tmp })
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
      scaled(k, 64, (c) => station(c, 50, y, 76))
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
        dorm(c, 26, y, 34, 22, false)
        dorm(c, 62, y, 22, 16, true)
        boilerHouse(c, 4, y, 16)
      })
      ground(0.84)
      break
    }
    case 'hofhaus': {
      hills2(0.72, 'sanft', 0.46, [50, 70], [-8, 6])
      scaled(k, 90, (c) => {
        hall(c, 46, y, 40, 7, 5, true)
        screenWall(c, 14, y, 16)
      })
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
      scaled(k, 60, (c) => hillTemple(c, 40, H * 0.5, 15))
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
        lionPoles(c, 50, y, 18)
      })
      ground(0.84)
      break
    }
    case 'flieder': {
      hills2(0.72, 'sanft', 0.46, [50, 70], [-8, 6])
      scaled(k, 80, (c) => templeHall(c, 42, y - 2, 34, 9, false))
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
