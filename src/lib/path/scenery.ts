// Landschaften der Handrolle (views/Path.svelte): Jede Einheit hat ihr eigenes Bild im Stil chinesischer Rollenmalerei,
// das man beim Wischen von links nach rechts durchwandert. Aufbau wie in der Tuschmalerei: oben Gipfel, Bauten und
// Himmel (dort ist Platz), in der Mitte Nebel und blasse Hügel (dort liegen Stationen und Beschriftungen), unten ein
// schmaler Streifen mit Wasser, Ufer und Kleinigkeiten. Alles sind schlichte Flächen und Striche in wenigen Tönen; die
// Farben setzt das CSS über die Klasse jeder Form (hell und dunkel). Rein rechnend und mit Startwert je Einheit, damit
// jede Rolle immer gleich aussieht und sich testen lässt.

import { rollRng, type RollLayout } from './roll'
import { add, archBridge, clusterSpots, foreBank, free, auditorium, badmintonNet, bankHall, banquetHall, barePoplar, bareTree, bareWillow, beachUmbrella, bench, between, bigDrum, birdcage, busStop, chessGroup, circle, cityGate, cloudStroke, coastRock, coatPerson, columnCypress, commuter, cornerTower, couple, crescent, crestAt, type Ctx, cumulus, cyclist, donkeyCart, dryingRack, estateGate, f, fan, farmyard, firework, flagpole, floodlight, fountainJets, fruitStand, type ForeKind, fullMoon, gableHouse, gardenPavilion, ginkgo, glassTower, gourd, grandstand, greatWall, gull, hangLantern, hiker, hills, hospital, iceCart, lanternString, type InkShape, inscriptionStone, jianbingCart, junk, kite, longPier, loopTower, lowOrder, lowSpots, magpie, mainBuilding, mandarinDuck, marketHall, massifs, melonCart, mist, moonTable, mountains, movingTruck, multiArchBridge, nest, paifang, parasolTree, pavilion, peachTree, type Peak, type PeakStyle, pennants, persimmonTree, person, plane, planeTree, planter, podium, pomegranate, poplar, potatoStove, rect, redArch, roof, roseFence, scholarTree, shoreTemple, shoulderPole, signGantry, skater, sky, skyline, slabBlock, slabBridge, smooth, snowCaps, sofaCarry, sportsHall, steam, streetBuilding, summerWillow, swallow, taihuRock, tanghulu, tileHouse, tourBoat, tower, towerCrane, trafficLight, train, viaduct, weddingCar, welcomeTent, wheelchair, youngTree, zebra } from './ink'

import { type Bag, dotTree, DRAW_HSK1, emit, midHills, pavilionFine, pine, taihu, willowTree } from './scenery-hsk1'
import { crowdSpots, DRAW_HSK2, flowerTree, walker, winterTree } from './scenery-hsk2'
import { DRAW_HSK4, miniHsk4, SCENES_HSK4, type Hsk4Scene } from './scenery-hsk4'
import { DRAW_HSK5, isHsk5Scene, miniHsk5, SCENES_HSK5 } from './scenery-hsk5'
import { DRAW_HSK6, HSK6_DRAWN, isHsk6Scene, miniHsk6, SCENES_HSK6 } from './scenery-hsk6'

export type { InkClass, InkShape } from './ink'

/**
 * Thema einer Rolle: HSK 1 erzählt Lenas erste Wochen (Frühling bis Herbst), HSK 2 ihren Winter und Frühling in Peking
 * (je acht Rollen), HSK 3 ihr zweites Jahr von Mai bis Dezember (zwölf Rollen), HSK 4 ihr drittes Jahr (zwanzig Rollen,
 * gezeichnet in scenery-hsk4.ts), HSK 5 ihr viertes Jahr (32 Rollen in zwei Teilen, scenery-hsk5.ts), HSK 6 ihr fünftes (36 Rollen in zwei Teilen, scenery-hsk6.ts). Keine Stufe wiederholt ein Motiv einer früheren. Stufen ohne eigene Bilder nehmen die
 * von HSK 1 mit anderem Startwert
 */
export const SCENES_BY_LEVEL = {
  1: ['ankunft', 'zuhause', 'peking', 'reisfelder', 'tageslauf', 'wasserstadt', 'park', 'mauer'],
  2: ['stadt-schnee', 'einkaufsstrasse', 'eissee', 'kraeuter', 'campus', 'fruehlingsfest', 'flug', 'pfirsich'],
  3: [
    'wohnanlage',
    'neue-wege',
    'geschaeftsviertel',
    'krankenhausgarten',
    'sommer',
    'kueste',
    'hochzeit',
    'schuljahr',
    'mondfest',
    'sportfest',
    'herbstberge',
    'jahresende',
  ],
  4: SCENES_HSK4,
  5: SCENES_HSK5,
  6: SCENES_HSK6,
} as const
export type SceneKind = (typeof SCENES_BY_LEVEL)[keyof typeof SCENES_BY_LEVEL][number]
/** die Themen von HSK 1 */
export const SCENES = SCENES_BY_LEVEL[1]

function scenesOf(level: number): readonly SceneKind[] {
  return level in SCENES_BY_LEVEL ? SCENES_BY_LEVEL[level as keyof typeof SCENES_BY_LEVEL] : SCENES
}

/** Thema der Einheit `unit` (Nummer innerhalb der Stufe) auf Stufe `level`; ab Einheit 9 wieder von vorn */
export function sceneOf(unit: number, level = 1): SceneKind {
  const list = level === 6 && unit > HSK6_DRAWN ? SCENES : scenesOf(level)
  return list[(((unit - 1) % list.length) + list.length) % list.length]
}

/** Mittlere Hügel in langen Wellen und darunter ein gegliederter Vordergrund (statt zweier flacher Bänder) */
function fore(c: Ctx, kind: ForeKind, base = 0.74) {
  add(c.out, 'mid', smooth(midHills(c, base, 0.025), false) + ` L${f(c.W + 40)} ${f(c.H)} L-40 ${f(c.H)} Z`)
  foreBank(c, kind)
}

type Item = Parameters<typeof walker>[4]

/** Leute zwischen den Dingen im unteren Streifen: Einzelne mit etwas in der Hand, Paare, Eltern mit Kind; ab und zu ein Baum dazwischen */
function folk(c: Ctx, spots: number[], items: Item[], tree?: (b: Bag, x: number) => void) {
  const { H, r } = c
  const tb: Bag = {}
  crowdSpots(c, 110, [0.42, 0.4], spots, H * 0.19).forEach((x, i) => {
    const dir = r() < 0.5 ? -1 : 1
    if (tree && i % 4 === 3 && free(c, x, H * 0.16)) return tree(tb, x)
    walker(c, x, H * (0.1 + r() * 0.015), dir, items[i % items.length])
    if (i % 3 === 0) walker(c, x + dir * H * 0.055, H * 0.096, dir, '')
    else if (i % 3 === 1) walker(c, x + dir * H * 0.05, H * 0.062, dir, '')
  })
  emit(c, tb)
}

/** Startwert des Zufalls: HSK 1 wie bisher, jede weitere Stufe mit eigenen Werten */
function seedOf(unit: number, level: number, a: number, b: number): number {
  return (level <= 1 ? unit : level * 100 + unit) * a + b
}

/* ------------------------------------------------------------- Rollen von HSK 3 ------------------------------------------------------------- */


/** HSK 3, Wohnung für zwei: Wohnanlage im Mai, Wohnblöcke mit Balkonen und Wäsche, Pappeln, Tor mit Schranke, Umzug */
function wohnanlage(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.2, vary: 0.06, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  // dahinter blasse Hochhäuser (塔楼) als Silhouetten, davor Wohnblöcke in Gruppen, dazwischen Pappelreihen
  const y0 = H * 0.48
  let far = ''
  for (let x = -20 + r() * 40; x < W + 20; x += H * (0.3 + r() * 0.5)) {
    const w = H * (0.09 + r() * 0.04)
    const h = H * (0.24 + r() * 0.08)
    far += rect(x, y0 - H * 0.02 - h, w, h) + rect(x + w * 0.35, y0 - H * 0.02 - h - H * 0.02, w * 0.3, H * 0.02)
  }
  add(out, 'far', far)
  const blocks = { body: '', lines: '', balconies: '', ac: '', poles: '', cloth: '', cloth2: '', cap: '' }
  let trunks = ''
  let crowns = ''
  for (let gx = -H * 0.2 + r() * H * 0.2; gx < W + H * 0.1; ) {
    const n = 1 + Math.floor(r() * 3)
    const gh = H * (0.13 + r() * 0.1)
    const pitched = r() < 0.5
    for (let i = 0; i < n; i++) {
      const w = H * (0.3 + r() * 0.2)
      const h = gh + (i % 2) * H * 0.03 * (r() < 0.5 ? 1 : -1)
      const b = slabBlock(gx, y0, w, h, H, r, pitched)
      for (const k of Object.keys(blocks) as (keyof typeof blocks)[]) blocks[k] += b[k]
      gx += w + H * (0.025 + r() * 0.03)
    }
    // Pappelreihe in der Lücke, verschieden hoch
    const pn = 2 + Math.floor(r() * 4)
    for (let k = 0; k < pn; k++) {
      const p = poplar(gx + k * H * (0.045 + r() * 0.02), y0 + H * 0.01, H * (0.17 + r() * 0.1), r)
      trunks += p.trunk
      crowns += p.crown
    }
    gx += pn * H * 0.055 + H * (0.06 + r() * 0.22)
  }
  add(out, 'arch-far', blocks.body)
  add(out, 'roof', blocks.cap)
  add(out, 'farline', blocks.lines)
  add(out, 'wall', blocks.balconies)
  add(out, 'roof', blocks.ac)
  add(out, 'twig', blocks.poles)
  add(out, 'accent', blocks.cloth)
  add(out, 'blossom', blocks.cloth2)
  add(out, 'farline', trunks)
  add(out, 'arch', crowns)
  mist(c, 0.44, 0.18)
  fore(c, 'wiese', 0.75)
  // unten: Tor mit Schranke am Anfang, dann Umzugswagen, Sofaträger und Rosenzäune
  const gx = between(c, 50, true) - H * 0.12
  const g = estateGate(gx, H * 0.975, H * 0.17)
  add(out, 'arch-far', g.wall)
  add(out, 'wall', g.win + g.arm)
  add(out, 'accent', g.stripes)
  // zwei rote Laternen unter dem Dach des Pförtnerhäuschens
  const ghx = gx + H * 0.17 * 0.24
  for (const lx of [ghx + H * 0.012, ghx + H * 0.072]) {
    const l = hangLantern(lx, H * 0.975 - H * 0.17 * 0.62, H * 0.045)
    add(out, 'accent', l.red)
    add(out, 'glow', l.gold)
  }
  const spots = lowSpots(c, 300 + r() * 60, 190, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 3, 5, 2], [2, 4, 5])
    if (k === 5) {
      // Pavillon im Hof, zwei Nachbarn spielen darunter Karten
      const pv = gardenPavilion(x, H * 0.975, H * 0.24)
      add(out, 'ink', pv.posts + pv.bench)
      add(out, 'roof', pv.tiles)
      person(c, x - H * 0.05, H * 0.085, 1, 'sitz', H * 0.975)
      person(c, x + H * 0.05, H * 0.085, -1, 'sitz', H * 0.975)
    } else if (k === 4) {
      // zwei Nachbarinnen auf der Bank
      add(out, 'ink', bench(x - H * 0.1, H * 0.975, H * 0.2, H * 0.08))
      person(c, x - H * 0.05, H * 0.1, 1, 'sitz', H * 0.975 - H * 0.006)
      person(c, x + H * 0.05, H * 0.1, -1, 'sitz', H * 0.975 - H * 0.006)
    } else if (k === 0) {
      const t = movingTruck(x - H * 0.2, H * 0.975, H * 0.2)
      add(out, 'wall', t.box)
      add(out, 'roof', t.cab + t.cartons)
      add(out, 'arch-far', t.win)
      add(out, 'inkfill', t.wheels)
      add(out, 'ink', t.tape)
    } else if (k === 1) sofaCarry(c, x - H * 0.05, H * 0.1)
    else if (k === 3) {
      // die neuen Nachbarn: Eltern mit kleinem Kind an der Hand
      person(c, x - H * 0.05, H * 0.115, 1, 'geh')
      person(c, x + H * 0.01, H * 0.06, 1, 'geh')
      person(c, x + H * 0.06, H * 0.11, -1, 'steh')
    } else {
      const rf = roseFence(x - H * 0.13, H * 0.975, H * 0.26, H * 0.07, r)
      add(out, 'ink', rf.fence)
      add(out, 'inkfill', rf.leaves)
      add(out, 'blossom', rf.roses)
    }
  })
  // große Pappeln an beiden Rändern
  for (const [x, h] of [
    [16, 0.55],
    [W - 26, 0.5],
  ]) {
    const p = poplar(x, H * 0.975, H * h, r)
    add(out, 'ink', p.trunk)
    add(out, 'inkfill', p.crown)
  }
  folk(c, spots, ['tuete', '', 'rucksack', 'koffer'], (b, x) => dotTree(b, x, H * 0.975, H * (0.2 + r() * 0.05), r))
}

/** HSK 3, In Haorans Firma: Geschäftsviertel am Juniabend, Glastürme mit Abendsonne, Turm mit Schleife, Baukräne */
function geschaeftsviertel(c: Ctx) {
  const { W, H, r, out } = c
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.5)} H-20 Z`)
  // tief stehende Sonne, halb hinter den Türmen
  add(out, 'sun', circle(W * 0.52 + r() * 80, H * 0.3, H * 0.07))
  for (let x = 200 + r() * 200; x < W - 120; x += 460 + r() * 260) add(out, 'cloud', cloudStroke(x, H * (0.08 + r() * 0.06), 60 + r() * 40))
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.26, vary: 0.05, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // Baukräne zwischen den Türmen
  let frames = ''
  let heavy = ''
  let loads = ''
  for (let x = W * 0.18 + r() * 80; x < W - 80; x += W * 0.42 + r() * 120) {
    const cr = towerCrane(x, y0, H * (0.36 + r() * 0.06), r() < 0.5 ? 1 : -1)
    frames += cr.frame
    heavy += cr.heavy
    loads += cr.load
  }
  add(out, 'midline', frames)
  add(out, 'arch', heavy)
  add(out, 'roof', loads)
  // Türme in Gruppen, der Turm mit Schleife nur einmal
  const t = { body: '', lines: '', shine: '', lit: '' }
  const loopAt = between(c, W * 0.62)
  let loop = false
  for (let x = -H * 0.1 + r() * H * 0.1; x < W + H * 0.1; ) {
    if (!loop && x > loopAt - H * 0.2) {
      const lt = loopTower(x, y0, H * 0.3, H * 0.34)
      add(out, 'arch-far', lt.body)
      add(out, 'farline', lt.lines)
      loop = true
      x += H * 0.42
      continue
    }
    // eine Gruppe aus drei bis sechs Türmen, die höchsten in der Mitte, danach Luft
    const n = 3 + Math.floor(r() * 4)
    for (let i = 0; i < n; i++) {
      const w = H * (0.07 + r() * 0.06)
      const peak = 1 - Math.abs(i - (n - 1) / 2) / n
      const h = H * (0.12 + peak * 0.16 + r() * 0.08)
      const g = glassTower(x, y0, w, h, Math.floor(r() * 3), r)
      t.body += g.body
      t.lines += g.lines
      t.shine += g.shine
      t.lit += g.lit
      x += w + H * (0.01 + r() * 0.025)
    }
    x += H * (0.25 + r() * 0.35)
  }
  add(out, 'arch-far', t.body)
  add(out, 'farline', t.lines)
  add(out, 'halo', t.shine)
  add(out, 'glow', t.lit)
  mist(c, 0.45, 0.17)
  add(out, 'mid', hills(r, W, H * 0.75, H * 0.02, 220, H))
  add(out, 'ground', `M-20 ${f(H * 0.955)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  // unten auf dem Platz: Leute mit Aktentasche, Pflanzkästen, eine Bushaltestelle
  const spots = lowSpots(c, 160 + r() * 60, 180, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [0, 1, 2])
    if (k === 0 || k === 2) {
      commuter(c, x - H * 0.03, H * 0.11, i % 3 ? 1 : -1)
      if (k === 2) commuter(c, x + H * 0.05, H * 0.105, -1)
    } else if (k === 1) {
      const p = planter(x - H * 0.09, H * 0.975, H * 0.18, H * 0.04)
      add(out, 'arch', p.box)
      add(out, 'inkfill', p.bush)
    } else {
      const b = busStop(x - H * 0.08, H * 0.975, H * 0.11)
      add(out, 'ink', b.frame)
      add(out, 'glow', b.panel)
      add(out, 'accent', b.sign)
    }
  })
  // Glasfront am linken Rand, ganz nah
  const edge = glassTower(-H * 0.06, H * 0.975, H * 0.12, H * 0.72, 0, r)
  add(out, 'arch', edge.body)
  add(out, 'farline', edge.lines)
  add(out, 'halo', edge.shine)
  folk(c, spots, ['', 'tuete', 'rucksack'], (b, x) => dotTree(b, x, H * 0.975, H * (0.2 + r() * 0.05), r))
}

/** HSK 3, Opa im Krankenhaus: Krankenhaus am Junimorgen, Garten mit Schnurbäumen und blühenden Granatäpfeln, Taiji, Bänke */
function krankenhausgarten(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, 90 + r() * 60, 0.12)
  mountains(c, 'far2', 'sanft', { base: 0.43, top: 0.22, vary: 0.06, wide: [1.2, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  const y0 = H * 0.48
  // das Krankenhaus einmal in der Mitte, rundherum Schnurbäume auf dem Gelände
  const hw = H * 1.7
  const hx = between(c, W * 0.42) - hw * 0.45
  const ho = hospital(hx, y0, hw, H)
  add(out, 'arch-far', ho.body)
  add(out, 'farline', ho.lines)
  add(out, 'wall', ho.glass)
  add(out, 'arch', ho.garden)
  let trunks = ''
  let crowns = ''
  let fl = ''
  // Bäume in Gruppen von ein bis drei, verschieden groß, dazwischen freie Wiese
  for (let x = 30 + r() * 60; x < W - 20; x += H * (0.5 + r() * 0.5)) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.16 + r() * 0.06)
      if (tx > hx - H * 0.08 && tx < hx + hw + H * 0.08) continue
      const t = scholarTree(tx, y0 + H * 0.01, H * (0.12 + r() * 0.12), r)
      trunks += t.trunk
      crowns += t.crown
      fl += t.flowers
    }
  }
  add(out, 'farline', trunks)
  add(out, 'arch', crowns)
  add(out, 'wall', fl)
  mist(c, 0.45, 0.17)
  fore(c, 'wiese', 0.75)
  // unten im Garten: Bank mit Opa und Besuch, Rollstuhl, Taiji, Obststand, blühende Granatäpfel
  const spots = lowSpots(c, 180 + r() * 60, 180, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 4, 1, 6, 5, 3, 2], [4, 2, 0, 6])
    if (k === 6) {
      // ein alter Herr spielt Erhu auf dem Hocker
      const s2 = H * 0.11
      person(c, x, s2, 1, 'sitz', H * 0.975)
      add(out, 'ink', rect(x - s2 * 0.1, H * 0.975 - s2 * 0.36, s2 * 0.3, s2 * 0.04) + `M${f(x + s2 * 0.22)} ${f(H * 0.975 - s2 * 0.3)} V${f(H * 0.975 - s2 * 1.1)} M${f(x + s2 * 0.02)} ${f(H * 0.975 - s2 * 0.52)} L${f(x + s2 * 0.5)} ${f(H * 0.975 - s2 * 0.46)}`)
      add(out, 'inkfill', rect(x + s2 * 0.17, H * 0.975 - s2 * 0.42, s2 * 0.1, s2 * 0.1))
    } else if (k === 5) {
      // alter Herr führt seinen Vogel aus: der Käfig hängt an seiner Hand
      const hand = person(c, x, H * 0.115, 1, 'schau')
      const cage = birdcage(hand.x, hand.y, H * 0.085)
      add(out, 'ink', cage.cage)
      add(out, 'accent', cage.bird)
    } else if (k === 0) {
      add(out, 'ink', bench(x - H * 0.1, H * 0.975, H * 0.2, H * 0.08))
      person(c, x - H * 0.06, H * 0.1, 1, 'sitz', H * 0.975 - H * 0.006)
      person(c, x + H * 0.05, H * 0.1, -1, 'sitz', H * 0.975 - H * 0.006)
    } else if (k === 1) {
      const wc = wheelchair(x + H * 0.03, H * 0.975, H * 0.13, 1)
      add(out, 'ink', wc.frame)
      add(out, 'ink', wc.wheels)
      person(c, x + H * 0.03, H * 0.09, 1, 'sitz', H * 0.975 - H * 0.025)
      person(c, wc.grip.x - H * 0.04, H * 0.11, 1, 'schieb')
    } else if (k === 2) {
      person(c, x - H * 0.04, H * 0.11, 1, 'taiji')
      person(c, x + H * 0.05, H * 0.105, 1, 'taiji')
    } else if (k === 3) {
      const fs = fruitStand(x - H * 0.06, H * 0.975, H * 0.13)
      add(out, 'ink', fs.frame)
      add(out, 'roof', fs.basket)
      add(out, 'glow', fs.bananas)
      add(out, 'accent', fs.apples)
      add(out, 'wall', fs.shade)
    } else {
      const p = pomegranate(x, H * 0.975, H * 0.17, r)
      add(out, 'ink', p.stems)
      add(out, 'inkfill', p.leaves)
      add(out, 'accent', p.flowers)
    }
  })
  // Schnurbaum am linken Rand, zum größten Teil außerhalb des Bilds
  const big = scholarTree(-6, H * 0.975, H * 0.5, r)
  add(out, 'ink', big.trunk)
  add(out, 'inkfill', big.crown)
  add(out, 'wall', big.flowers)
  const p = pomegranate(W - 16, H * 0.975, H * 0.22, r)
  add(out, 'ink', p.stems)
  add(out, 'inkfill', p.leaves)
  add(out, 'accent', p.flowers)
  folk(c, spots, ['tuete', '', ''], (b, x) => dotTree(b, x, H * 0.975, H * (0.2 + r() * 0.05), r))
}

/**
 * HSK 3, Mit dem Zug nach Qingdao: Qingdao im Juli, Fischerdörfer mit grauen Dächern am grünen Hang, die Felsgipfel des Laoshan mit
 * Tempel, langer Steg mit Huilan-Pavillon, Dschunken mit Lattensegeln, Algenfelder in der Bucht, Strand mit Trockengestellen
 */
function kueste(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.6 + r() * 100, 0.1)
  const y0 = H * 0.47
  // Hügel mit Dörfern links, die Felsgipfel des Laoshan rechts; dazwischen offenes Meer
  const hillsL: Peak[] = []
  for (let x = -H * 0.2; x < W * 0.4; x += H * (0.5 + r() * 0.3)) hillsL.push({ x, y: H * (0.2 + r() * 0.06), w: H * (0.6 + r() * 0.3) })
  hillsL.push({ x: W * 0.4, y: H * 0.32, w: H * 0.5 })
  const lao: Peak[] = []
  for (let x = W * 0.78; x < W + H * 0.4; x += H * (0.16 + r() * 0.14))
    lao.push({ x, y: H * (0.1 + r() * 0.16 + (x < W * 0.82 ? 0.1 : 0)), w: H * (0.22 + r() * 0.16) })
  add(out, 'water', `M-20 ${f(y0 - H * 0.04)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  add(out, 'far', skyline(hillsL, y0, H, 'sanft') + skyline(lao, y0, H, 'steil'))
  // Granit: Risse von den Gipfeln abwärts und runde Blöcke an den Hängen
  let cracks = ''
  for (const p of lao) {
    const rise = y0 - p.y
    cracks += `M${f(p.x - p.w * 0.04)} ${f(p.y + rise * 0.08)} q${f(-p.w * 0.06)} ${f(rise * 0.2)} ${f(-p.w * 0.16)} ${f(rise * 0.34)}`
    cracks += `M${f(p.x + p.w * 0.05)} ${f(p.y + rise * 0.14)} q${f(p.w * 0.02)} ${f(rise * 0.16)} ${f(p.w * 0.12)} ${f(rise * 0.26)}`
  }
  add(out, 'farline', cracks)
  // Dörfer am Hang: Häuser von hinten nach vorn, dazwischen Baumgruppen
  const onSlope = (peaks: Peak[], style: PeakStyle, x: number) => {
    const crest = crestAt(peaks, y0, x, style)
    return crest < y0 - H * 0.04 ? crest + (y0 - crest) * (0.15 + r() * 0.65) : null
  }
  const houses: { x: number; y: number; w: number; k: number }[] = []
  for (const pk of hillsL) {
    const n = 1 + Math.floor(r() * 2)
    for (let q = 0; q < n; q++) {
      const cx = pk.x + (r() - 0.5) * pk.w * 0.9
      const m = 3 + Math.floor(r() * 4)
      for (let i = 0; i < m; i++) {
        const x = cx + (r() - 0.5) * H * 0.4
        if (x < -10 || x > W + 10) continue
        const y = onSlope(hillsL, 'sanft', x)
        if (y === null) continue
        houses.push({ x, y, w: H * (0.03 + r() * 0.02), k: r() })
      }
    }
  }
  let trees = ''
  for (let x = -10 + r() * 30; x < W * 0.5; x += H * (0.06 + r() * 0.1)) {
    const y = onSlope(hillsL, 'sanft', x)
    if (y === null) continue
    for (let k = 0; k < 3; k++) trees += circle(x + (k - 1) * H * 0.012, y - H * (0.01 + (k % 2) * 0.008), H * (0.009 + r() * 0.006))
  }
  add(out, 'arch', trees)
  let blocks = ''
  for (let x = W * 0.76; x < W + 10; x += H * (0.04 + r() * 0.07)) {
    const y = onSlope(lao, 'steil', x)
    if (y === null) continue
    const b = H * (0.01 + r() * 0.012)
    blocks += `M${f(x - b)} ${f(y)} Q${f(x - b)} ${f(y - b * 1.1)} ${f(x)} ${f(y - b * 1.1)} Q${f(x + b * 1.2)} ${f(y - b)} ${f(x + b)} ${f(y)} Z`
  }
  add(out, 'arch-far', blocks)
  houses.sort((a, b) => a.y - b.y)
  for (const h of houses) {
    const fh = tileHouse(h.x, h.y, h.w, h.w * 0.62, h.k)
    add(out, 'wall', fh.wall)
    add(out, 'roof', fh.tiles)
    add(out, 'arch-far', fh.win)
  }
  // Tempel am Fuß der Felsen, nahe am Wasser
  const tx = between(c, W * 0.8)
  const tp = shoreTemple(tx, y0 - H * 0.025, H * 0.075)
  add(out, 'accent', tp.red)
  add(out, 'roof', tp.tiles)
  // Steg vom Fuß der Stadt hinaus mit Pavillon
  // der Pavillon an der Spitze steht zwischen zwei Stationen, nie hinter einer
  const px0 = W * 0.36
  const px1 = between(c, px0 + Math.min(W * 0.18, H * 1.4)) + H * 0.05
  const pier = longPier(px0, px1, y0 + H * 0.005, H)
  add(out, 'arch', pier.deck + pier.hall)
  add(out, 'ink', pier.posts)
  add(out, 'glow', pier.roofs)
  // Algenfelder: Reihen von Schwimmern an Leinen, nur wo keine Station davor steht
  let lines = ''
  let floats = ''
  for (let x = W * 0.5 + r() * 60; x < W * 0.76; x += 240 + r() * 180) {
    const len = H * (0.3 + r() * 0.15)
    for (let row = 0; row < 3; row++) {
      const yy = y0 + H * (0.006 + row * 0.012)
      const x0 = x + row * H * 0.05
      lines += `M${f(x0)} ${f(yy)} H${f(x0 + len)}`
      for (let fx = x0; fx <= x0 + len; fx += H * 0.03) floats += circle(fx, yy, 1.3)
    }
  }
  add(out, 'farline', lines)
  add(out, 'arch', floats)
  // Dschunken mit roten Lattensegeln am Horizont, eine größere nah vor dem Dorf; dazu das Ausflugsboot beim Steg
  let hulls = ''
  let sails = ''
  let battens = ''
  let masts = ''
  const ships = [] as { x: number; y: number; s: number; d: number }[]
  for (let x = W * 0.5 + r() * 60; x < W * 0.74; x += 110 + r() * 140)
    ships.push({ x, y: y0 - H * 0.004 + r() * H * 0.02, s: H * (0.045 + r() * 0.03), d: r() < 0.5 ? 1 : -1 })
  ships.push({ x: between(c, W * 0.2), y: y0 + H * 0.07, s: H * 0.12, d: 1 })
  for (const sh of ships) {
    const j = junk(sh.x, sh.y, sh.s, sh.d)
    hulls += j.hull
    sails += j.sail
    battens += j.battens
    masts += j.mast
  }
  add(out, 'arch', hulls)
  add(out, 'ink', masts)
  add(out, 'accent', sails)
  add(out, 'farline', battens)
  const tb = tourBoat(px1 + H * 0.25, y0 + H * 0.05, H * 0.16)
  add(out, 'arch', tb.hull)
  add(out, 'wall', tb.cabin)
  add(out, 'arch-far', tb.win)
  add(out, 'ink', tb.flag)
  let gulls = ''
  for (let i = 0; i < 5; i++) gulls += gull(W * (0.15 + i * 0.17) + r() * 60, H * (0.1 + r() * 0.14), H * 0.025)
  add(out, 'bird', gulls)
  mist(c, 0.46, 0.16)
  // Wellenlinien nur nahe am Strand, damit die Beschriftungen frei bleiben
  let waves = ''
  for (let x = r() * 40; x < W; x += 60 + r() * 70) waves += `M${f(x)} ${f(H * 0.86)} q${f(8)} -3 ${f(16)} 0 t${f(16)} 0`
  add(out, 'ripple', waves)
  // Strand: Sand, Schirme, Leute, Trockengestelle mit Fisch und Tintenfisch
  add(out, 'ground', `M-20 ${f(H * 0.905)} Q${f(W * 0.25)} ${f(H * 0.89)} ${f(W * 0.5)} ${f(H * 0.905)} T${f(W + 20)} ${f(H * 0.9)} V${f(H + 2)} H-20 Z`)
  const spots = lowSpots(c, 180 + r() * 60, 180, 34)
  spots.forEach((x, i) => {
    const k = i % 5
    if (k === 0 || k === 3) {
      const u = beachUmbrella(x - H * 0.02, H * 0.98, H * 0.16, i % 2 ? 1 : -1)
      add(out, 'ink', u.pole)
      add(out, 'accent', u.red)
      add(out, 'wall', u.white)
      if (k === 3) person(c, x + H * 0.06, H * 0.09, -1, 'sitz', H * 0.975)
    } else if (k === 1) {
      // Haoran fotografiert
      const hand = person(c, x, H * 0.11, 1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.01, hand.y - H * 0.008, H * 0.03, H * 0.022))
    } else if (k === 2) {
      const d = dryingRack(x - H * 0.08, H * 0.975, H * 0.16, H * 0.12)
      add(out, 'ink', d.posts)
      add(out, 'inkfill', d.hang)
    } else {
      person(c, x - H * 0.03, H * 0.08, 1, 'steh')
      add(out, 'accent', `M${f(x - H * 0.06)} ${f(H * 0.975 - H * 0.04)} a${f(H * 0.032)} ${f(H * 0.012)} 0 1 0 ${f(H * 0.064)} 0 a${f(H * 0.032)} ${f(H * 0.012)} 0 1 0 ${f(-H * 0.064)} 0 Z`)
      person(c, x + H * 0.04, H * 0.06, -1, 'steh')
    }
  })
  const rk = coastRock(-6, H * 0.93, H * 0.2, H * 0.14)
  add(out, 'arch', rk.rock)
  add(out, 'ripple', rk.foam)
  folk(c, spots, ['', 'schirm', 'tuete'])
}

/** HSK 3, Eine Hochzeit: Festsaal im August mit Laternen und Spruchbändern, roter Hochzeitsbogen, Hochzeitsauto, Brautpaar, Kreppmyrten, Elstern, Mandarinenten */
function hochzeit(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.3 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.43, top: 0.2, vary: 0.06, wide: [1.2, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  const y0 = H * 0.48
  // der Festsaal einmal, rechts und links Kreppmyrten in Gruppen
  const bw = H * 1.1
  const bx = between(c, W * 0.5) - bw / 2
  const hh = H * 0.17
  const hall = banquetHall(bx, y0, bw, hh)
  add(out, 'arch-far', hall.body)
  add(out, 'wall', hall.win)
  add(out, 'roof', hall.cornice)
  add(out, 'accent', hall.swags)
  add(out, 'glow', hall.bows)
  // zwei Elstern auf dem Gesims des Mittelteils, einander zugewandt
  const ey = y0 - hh * 1.555
  const mp1 = magpie(bx + bw * 0.43, ey, H * 0.065, 1)
  const mp2 = magpie(bx + bw * 0.57, ey, H * 0.065, -1)
  add(out, 'inkfill', mp1.body + mp2.body)
  add(out, 'wall', mp1.belly + mp2.belly)
  // Garten um den Saal: Kreppmyrten in Gruppen, ein Teich mit Zickzackbrücke und Pavillon, Laternenschnüre
  const gb: Bag = {}
  // Haine statt Bäume im Takt: dicht beieinander, dann eine Lücke, die Bäume verschieden groß und tief
  for (const p of clusterSpots(r, 30 + r() * 60, W - 20, [H * 0.08, H * 0.16], [2, 4], [H * 0.35, H * 0.8])) {
    if (p.x > bx - H * 0.12 && p.x < bx + bw + H * 0.12) continue
    flowerTree(gb, p.x, y0 + H * (0.01 + p.dy * 0.02), H * (0.13 + r() * 0.13), r, 'blossom')
  }
  emit(c, gb)
  let cords = ''
  let reds = ''
  for (const k of [-0.75, 0.75]) {
    const lx = bx + bw / 2 + k * bw * 0.5
    const s2 = lanternString(lx - H * 0.12, lx + H * 0.12, y0 - H * 0.13, H * 0.015, 5, 2.4)
    cords += s2.line
    reds += s2.bodies
  }
  add(out, 'twig', cords)
  add(out, 'accent', reds)
  mist(c, 0.45, 0.17)
  fore(c, 'wiese', 0.75)
  // unten: roter Hochzeitsbogen mit rotem Teppich, Hochzeitsauto, Brautpaar, Teich mit Mandarinenten, Gäste
  const spots = lowSpots(c, 160 + r() * 60, 185, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4, 5], [4, 5])
    if (k === 4) {
      // Gäste stoßen an
      person(c, x - H * 0.04, H * 0.11, 1, 'schau')
      person(c, x + H * 0.04, H * 0.105, -1, 'schau')
    } else if (k === 5) {
      const tb: Bag = {}
      flowerTree(tb, x, H * 0.975, H * 0.24, r, 'blossom')
      emit(c, tb)
    } else if (k === 0) {
      const a = redArch(x, H * 0.975, H * 0.24, H * 0.2)
      add(out, 'accent', a.red + rect(x - H * 0.04, H * 0.97, H * 0.08, H * 0.008))
      add(out, 'glow', a.gold)
      add(out, 'roof', a.base)
    } else if (k === 1) {
      const car = weddingCar(x - H * 0.14, H * 0.975, H * 0.26)
      add(out, 'arch', car.body)
      add(out, 'wall', car.win)
      add(out, 'inkfill', car.wheels)
      add(out, 'blossom', car.flowers)
      add(out, 'ink', car.ribbons)
    } else if (k === 2) couple(c, x - H * 0.04, H * 0.12)
    else {
      add(out, 'water', `M${f(x - H * 0.2)} ${f(H * 0.975)} Q${f(x)} ${f(H * 0.92)} ${f(x + H * 0.2)} ${f(H * 0.975)} Q${f(x)} ${f(H * 1.0)} ${f(x - H * 0.2)} ${f(H * 0.975)} Z`)
      for (const [dx, dir] of [
        [-0.07, 1],
        [0.07, -1],
      ] as const) {
        const d = mandarinDuck(x + H * dx, H * 0.968, H * 0.075, dir)
        add(out, 'inkfill', d.body)
        add(out, 'accent', d.color)
        add(out, 'glow', d.gold)
      }
      add(out, 'ripple', `M${f(x - H * 0.1)} ${f(H * 0.978)} h${f(H * 0.05)} M${f(x + H * 0.05)} ${f(H * 0.98)} h${f(H * 0.05)}`)
    }
  })
  // Gäste zwischen den Dingen: mit Geschenken, Kinder, ein Fotograf
  crowdSpots(c, 120, [0.45, 0.4], spots, H * 0.2).forEach((x, i) => {
    const dir = i % 2 ? -1 : 1
    if (i % 3 === 0) {
      walker(c, x, H * 0.1, dir, 'tuete')
      walker(c, x + dir * H * 0.06, H * 0.096, dir, '')
    } else if (i % 3 === 1) {
      walker(c, x, H * 0.06, dir, '')
      walker(c, x + H * 0.05, H * 0.055, -dir, '')
    } else {
      const hand = walker(c, x, H * 0.1, dir, '')
      add(out, 'inkfill', rect(hand.x - H * 0.006, hand.y - H * 0.02, H * 0.024, H * 0.016))
    }
  })
  // große Kreppmyrte links, auf ihrem Ast zwei Elstern
  const eb: Bag = {}
  flowerTree(eb, H * 0.1, H * 0.975, H * 0.5, r, 'blossom')
  emit(c, eb)
  const m1 = magpie(H * 0.2, H * 0.975 - H * 0.4, H * 0.06, -1)
  add(out, 'inkfill', m1.body)
  add(out, 'wall', m1.belly)
}

/** HSK 3, Zu Gast am Mittherbstfest: Vollmond mit Jadehase über dem See, Spiegelung, Duftblüten und Taihu-Steine, Familie am Tisch */
function mondfest(c: Ctx) {
  const { W, H, r, out } = c
  const mx = between(c, W * 0.3)
  const moon = fullMoon(mx, H * 0.17, H * 0.095)
  add(out, 'halo', moon.glow)
  add(out, 'glow', moon.disc)
  add(out, 'arch-far', moon.rabbit)
  for (let x = 160 + r() * 200; x < W - 120; x += 420 + r() * 300) {
    if (Math.abs(x - mx) < H * 0.25) continue
    add(out, 'cloud', cloudStroke(x, H * (0.1 + r() * 0.1), 60 + r() * 50))
  }
  // fernes Ufer mit Hügeln, darunter der See mit dem Mondweg
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.06, wide: [1.2, 2.0], gap: [-0.3, 0.2], shoulders: 2 })
  add(out, 'water', `M-20 ${f(H * 0.42)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  let path = ''
  for (let k = 0; k < 9; k++) {
    const yy = H * (0.43 + k * 0.016)
    const ww = H * (0.02 + k * 0.012) * (0.7 + r() * 0.5)
    path += rect(mx - ww / 2 + (r() - 0.5) * 6, yy, ww, 1.6)
  }
  add(out, 'glow', path)
  // Uferstreifen mit Duftblütenbäumen und Zierfelsen, im Wasser gespiegelt angedeutet
  add(out, 'far', `M-20 ${f(H * 0.47)} Q${f(W * 0.3)} ${f(H * 0.455)} ${f(W * 0.6)} ${f(H * 0.47)} T${f(W + 20)} ${f(H * 0.465)} V${f(H * 0.49)} H-20 Z`)
  // Ufer: Duftblütenbäume in Gruppen, Weiden, Zierfelsen, ein Pavillon über dem Wasser mit Zickzackbrücke
  const pv = between(c, W * 0.72)
  const sb: Bag = {}
  for (let x = 30 + r() * 60; x < W - 20; x += H * (0.2 + r() * 0.34)) {
    if (Math.abs(x - mx) < H * 0.12 || Math.abs(x - pv) < H * 0.3) continue
    const k = r()
    if (k < 0.2) taihu(sb, x, H * 0.47, H * (0.08 + r() * 0.05), r)
    else if (k < 0.4) willowTree(sb, x, H * 0.47, H * (0.16 + r() * 0.06), r, r() < 0.5 ? 1 : -1)
    else flowerTree(sb, x, H * 0.47, H * (0.13 + r() * 0.06), r, 'glow', true)
  }
  emit(c, sb, ['arch', 'farline', 'inkfill', 'ink', 'twig', 'leaf', 'ground', 'glow'])
  add(out, 'arch-far', pavilionFine(pv, H * 0.49, H * 0.13) + rect(pv - H * 0.3, H * 0.488, H * 0.24, 2) + `M${f(pv - H * 0.3)} ${f(H * 0.49)} v4 M${f(pv - H * 0.2)} ${f(H * 0.49)} v4 M${f(pv - H * 0.1)} ${f(H * 0.49)} v4`)
  add(out, 'ripple', `M${f(pv - H * 0.06)} ${f(H * 0.5)} h${f(H * 0.12)} M${f(pv - H * 0.04)} ${f(H * 0.51)} h${f(H * 0.08)}`)
  // Flusslaternen treiben auf dem See
  let lamps = ''
  let lglow = ''
  for (let x = r() * 200; x < W; x += 140 + r() * 220) {
    const y = H * (0.5 + r() * 0.05)
    lamps += rect(x - 2.5, y - 2.5, 5, 3)
    lglow += circle(x, y - 1.5, 5)
  }
  add(out, 'halo', lglow)
  add(out, 'glow', lamps)
  mist(c, 0.48, 0.15)
  foreBank(c, 'wiese')
  // unten: die Familie am runden Tisch mit Mondkuchen, Kinder schauen zum Mond, Zierfelsen
  const spots = lowSpots(c, 180 + r() * 60, 190, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [2, 4])
    if (k === 3) {
      // ein Paar schaut zum Mond, sie zeigt hinauf
      person(c, x - H * 0.03, H * 0.11, -1, 'schau')
      person(c, x + H * 0.03, H * 0.115, -1, 'steh')
    } else if (k === 4) {
      const tb: Bag = {}
      flowerTree(tb, x, H * 0.975, H * 0.2, r, 'glow')
      emit(c, tb)
    } else if (k === 0) {
      const t = moonTable(x, H * 0.975, H * 0.16)
      add(out, 'ink', t.table)
      add(out, 'roof', t.pot)
      add(out, 'glow', t.cakes)
      person(c, x - H * 0.14, H * 0.1, 1, 'sitz')
      person(c, x + H * 0.14, H * 0.1, -1, 'sitz')
    } else if (k === 1) {
      // Oma erzählt, zwei Kinder hören zu und schauen zum Mond
      person(c, x - H * 0.08, H * 0.1, 1, 'sitz')
      person(c, x + H * 0.0, H * 0.065, -1, 'schau')
      person(c, x + H * 0.06, H * 0.06, -1, 'schau')
    } else {
      const t = taihuRock(x, H * 0.975, H * 0.13, r)
      add(out, 'arch', t.rock)
      add(out, 'wall', t.holes)
    }
  })
  // Kinder mit Hasenlaternen, Spaziergänger
  crowdSpots(c, 120, [0.45, 0.4], spots, H * 0.22).forEach((x, i) => {
    const dir = i % 2 ? -1 : 1
    if (i % 2 === 0) {
      const hand = walker(c, x, H * 0.065, dir, '')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(dir * H * 0.02)} ${f(-H * 0.02)} v${f(H * 0.015)}`)
      add(out, 'glow', `M${f(hand.x + dir * H * 0.005)} ${f(hand.y)} a${f(H * 0.016)} ${f(H * 0.011)} 0 1 0 ${f(H * 0.032)} 0 a${f(H * 0.016)} ${f(H * 0.011)} 0 1 0 ${f(-H * 0.032)} 0 Z`)
      add(out, 'accent', circle(hand.x + dir * H * 0.03, hand.y - H * 0.004, 1.2))
      walker(c, x + dir * H * 0.07, H * 0.105, dir, '')
    } else {
      walker(c, x, H * 0.1, dir, '')
      walker(c, x + dir * H * 0.05, H * 0.095, dir, '')
    }
  })
  const eb: Bag = {}
  flowerTree(eb, H * 0.08, H * 0.975, H * 0.48, r, 'glow')
  flowerTree(eb, W - 26, H * 0.975, H * 0.46, r, 'glow')
  emit(c, eb)
}

/** HSK 3, Mit dem Rad durch die Stadt: Hauptstraße im Mai, Bank mit roter Tafel und Steinlöwen, senkrechte Ladenschilder, Jianbing-Dreirad, Wegweiser über der Straße, junge Bäume, Kreuzung mit Ampel, Radfahrer */
function neueWege(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.25 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.25, vary: 0.05, wide: [1.4, 2.2], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const bankX = between(c, W * 0.32)
  const bankW = H * 0.62
  const st = { body: '', win: '', shop: '', frame: '', sign: '', cap: '' }
  let trunks = ''
  let crowns = ''
  let stakes = ''
  for (let x = -20 + r() * 30; x < W + 20; ) {
    if (x + H * 0.4 > bankX - bankW * 0.6 && x < bankX + bankW * 0.6) {
      x = bankX + bankW * 0.6
      continue
    }
    const w = H * (0.18 + r() * 0.22)
    const h = H * (0.12 + r() * 0.18)
    const b = streetBuilding(x, y0, w, h, H, r)
    for (const k of Object.keys(st) as (keyof typeof st)[]) st[k] += b[k]
    // senkrechte Ladenschilder an der Fassade, wie überall in China
    if (r() < 0.6) st.sign += rect(x + w * (0.06 + r() * 0.1), y0 - h * 0.78, H * 0.028, h * 0.46)
    x += w
    // in manchen Lücken eine Reihe frisch gepflanzter Bäume
    if (r() < 0.45) {
      for (let k = 0; k < 2; k++) {
        const t = youngTree(x + H * (0.05 + k * 0.08), y0 + H * 0.01, H * (0.13 + r() * 0.03), r)
        trunks += t.trunk
        crowns += t.crown
        stakes += t.stakes
      }
      x += H * 0.2
    } else x += H * (0.01 + r() * 0.04)
  }
  add(out, 'arch-far', st.body)
  add(out, 'wall', st.win)
  add(out, 'roof', st.shop + st.cap)
  add(out, 'twig', st.frame)
  add(out, 'accent', st.sign)
  const bank = bankHall(bankX, y0, bankW, H * 0.2)
  add(out, 'arch', bank.body)
  add(out, 'wall', bank.cols + bank.steps)
  add(out, 'accent', bank.sign)
  add(out, 'glow', rect(bankX - bankW * 0.3, y0 - H * 0.2 * 0.83, bankW * 0.6, H * 0.2 * 0.05))
  add(out, 'arch-far', bank.lions)
  add(out, 'farline', trunks + stakes)
  add(out, 'arch', crowns)
  // Wegweiser über der Straße vor den Häusern
  for (const fx of [0.55, 0.86]) {
    const gx = between(c, W * fx) - H * 0.16
    const g = signGantry(gx, y0 + H * 0.03, H * 0.32, H * 0.22)
    add(out, 'ink', g.posts)
    add(out, 'arch', g.boards)
    add(out, 'snow', g.arrows)
  }
  mist(c, 0.45, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.012, 260, H))
  add(out, 'ground', hills(r, W, H * 0.94, H * 0.004, 260, H))
  const spots = lowSpots(c, 170 + r() * 60, 160, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 3, 2])
    if (k === 0) {
      // Kreuzung: Zebrastreifen, Ampel auf Rot, eine Verkehrshelferin mit Fähnchen
      add(out, 'wall', zebra(x - H * 0.16, H * 0.985, H * 0.32, H * 0.025))
      const t = trafficLight(x + H * 0.17, H * 0.975, H * 0.3, -1, false)
      add(out, 'ink', t.pole)
      add(out, 'inkfill', t.box)
      add(out, 'accent', t.red)
      const hand = person(c, x - H * 0.05, H * 0.11, 1, 'schau')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y + H * 0.01)} V${f(hand.y - H * 0.05)}`)
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y - H * 0.05)} l${f(H * 0.04)} ${f(H * 0.012)} l${f(-H * 0.04)} ${f(H * 0.012)} Z`)
    } else if (k === 1) cyclist(c, x - H * 0.06, H * 0.16, i % 2 ? -1 : 1)
    else if (k === 2) {
      // Jianbing zum Frühstück vom Dreirad
      const j = jianbingCart(x - H * 0.1, H * 0.975, H * 0.16)
      add(out, 'arch', j.cart)
      add(out, 'wall', j.glass)
      add(out, 'ink', j.wheels + j.ink)
      add(out, 'accent', j.shade)
      person(c, x + H * 0.12, H * 0.11, -1, 'schau')
    } else if (k === 3) {
      // Lena sucht den Weg auf dem Handy
      const hand = person(c, x, H * 0.11, -1, 'schau')
      add(out, 'inkfill', rect(hand.x - H * 0.01, hand.y - H * 0.005, H * 0.016, H * 0.024))
    } else {
      const t = trafficLight(x - H * 0.1, H * 0.975, H * 0.28, 1, true)
      add(out, 'ink', t.pole)
      add(out, 'inkfill', t.box)
      add(out, 'leaf', t.green)
      add(out, 'wall', zebra(x - H * 0.02, H * 0.985, H * 0.28, H * 0.025))
      person(c, x + H * 0.08, H * 0.11, 1, 'geh')
    }
  })
  for (const [x, h] of [
    [-2, 0.5],
    [W - 20, 0.44],
  ]) {
    const t = planeTree(x, H * 0.975, H * h, r)
    add(out, 'ink', t.trunk)
    add(out, 'inkfill', t.crown)
    add(out, 'farline', t.spots)
  }
  folk(c, spots, ['rucksack', '', 'tuete'], (b, x) => dotTree(b, x, H * 0.975, H * (0.2 + r() * 0.05), r))
}

/** HSK 3, Einkaufen bei 35 Grad: Hitze im Juli, Haufenwolken, Sonnenschirmbäume, Markthalle, Melonenwagen, Xiangqi im Schatten, Wasserspiel */
function sommer(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.7 + r() * 100, 0.1)
  let clouds = ''
  for (let x = 160 + r() * 160; x < W - 160; x += H * (1.5 + r() * 1.2)) clouds += cumulus(x, H * (0.3 + r() * 0.04), H * (0.5 + r() * 0.4), H * (0.17 + r() * 0.08), r)
  add(out, 'halo', clouds)
  add(out, 'farline', clouds)
  mountains(c, 'far2', 'sanft', { base: 0.44, top: 0.32, vary: 0.04, wide: [1.6, 2.4], gap: [-0.3, 0.1], shoulders: 1 })
  const y0 = H * 0.48
  const hallX = between(c, W * 0.42)
  const hallW = H * 0.7
  // niedrige Häuser in drei Formen (ein Stock, zwei Stöcke mit Balkon, Hofmauer mit rotem Tor), nie zweimal dieselbe nacheinander
  let houses = ''
  let win = ''
  let ac = ''
  let gates = ''
  let rails = ''
  let last = -1
  for (let x = -10 + r() * 30; x < W; ) {
    let kind = Math.floor(r() * 3)
    if (kind === last) kind = (kind + 1 + Math.floor(r() * 2)) % 3
    last = kind
    const w = kind === 2 ? H * (0.3 + r() * 0.16) : H * (0.2 + r() * 0.18)
    if (x + w > hallX - hallW * 0.55 && x < hallX + hallW * 0.55) {
      x = hallX + hallW * 0.55
      continue
    }
    if (kind === 0) {
      const h = H * (0.07 + r() * 0.04)
      houses += rect(x, y0 - h, w, h)
      ac += roof(x + w / 2, y0 - h + H * 0.004, w * 1.1, H * 0.045)
      for (let k = 0; k < Math.floor(w / (H * 0.06)); k++) {
        win += rect(x + H * 0.02 + k * H * 0.06, y0 - h + H * 0.025, H * 0.03, H * 0.022)
        if (r() < 0.4) ac += rect(x + H * 0.052 + k * H * 0.06, y0 - h + H * 0.03, H * 0.016, H * 0.012)
      }
    } else if (kind === 1) {
      const h = H * (0.15 + r() * 0.04)
      houses += rect(x, y0 - h, w, h)
      ac += roof(x + w / 2, y0 - h + H * 0.004, w * 1.08, H * 0.05)
      rails += `M${f(x)} ${f(y0 - h * 0.52)} H${f(x + w)}`
      for (const fy of [y0 - h * 0.85, y0 - h * 0.4])
        for (let k = 0; k < Math.floor(w / (H * 0.07)); k++) {
          win += rect(x + H * 0.025 + k * H * 0.07, fy, H * 0.028, H * 0.024)
          if (r() < 0.3) ac += rect(x + H * 0.056 + k * H * 0.07, fy + H * 0.006, H * 0.016, H * 0.012)
        }
    } else {
      // Hofmauer mit Ziegelkappe und rotem Tor, dahinter das Dach des Hauses im Hof
      const wh = H * 0.05
      houses += rect(x + w * 0.15, y0 - wh - H * 0.06, w * 0.7, H * 0.06)
      ac += roof(x + w / 2, y0 - wh - H * 0.056, w * 0.86, H * 0.05)
      houses += rect(x, y0 - wh, w, wh)
      ac += `M${f(x - H * 0.008)} ${f(y0 - wh)} H${f(x + w + H * 0.008)} L${f(x + w)} ${f(y0 - wh - H * 0.012)} H${f(x)} Z`
      const gx = x + w * (0.25 + r() * 0.4)
      gates += rect(gx, y0 - wh * 0.85, H * 0.034, wh * 0.85)
      ac += roof(gx + H * 0.017, y0 - wh - H * 0.004, H * 0.07, H * 0.028)
    }
    x += w + H * (0.06 + r() * 0.22)
  }
  add(out, 'arch-far', houses)
  add(out, 'wall', win)
  add(out, 'roof', ac)
  add(out, 'farline', rails)
  add(out, 'accent', gates)
  const m = marketHall(hallX - hallW / 2, y0, hallW, H * 0.12)
  add(out, 'arch', m.body)
  add(out, 'roof', m.roof)
  add(out, 'arch-far', m.open)
  add(out, 'accent', m.sign)
  add(out, 'roof', m.crates)
  add(out, 'glow', m.fruit)
  // Bäume in Gruppen von eins bis drei mit Lücken dazwischen: Sonnenschirmbäume, Trauerweiden, Säulenzypressen, jede verschieden groß
  let trunks = ''
  let crowns = ''
  let dark = ''
  for (let x = 40 + r() * 80; x < W - 30; x += H * (0.35 + r() * 0.85)) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.1 + r() * 0.12)
      if (Math.abs(tx - hallX) < hallW * 0.6) continue
      const kind = r()
      const ty = y0 + H * (0.01 + r() * 0.02)
      if (kind < 0.5) {
        const t = parasolTree(tx, ty, H * (0.2 + r() * 0.18), r)
        trunks += t.trunk
        crowns += t.crown
      } else if (kind < 0.8) {
        const t = summerWillow(tx, ty, H * (0.22 + r() * 0.12), r)
        trunks += t.trunk
        crowns += t.crown
      } else dark += columnCypress(tx, ty, H * (0.16 + r() * 0.12), r)
    }
  }
  add(out, 'farline', trunks)
  add(out, 'arch', crowns)
  add(out, 'leaf', dark)
  mist(c, 0.45, 0.16)
  fore(c, 'wiese', 0.76)
  const spots = lowSpots(c, 170 + r() * 60, 160, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [1, 4, 3])
    if (k === 0) melonCart(c, x - H * 0.13, H * 0.19)
    else if (k === 1) chessGroup(c, x - H * 0.03, H * 0.115)
    else if (k === 2) {
      const ic = iceCart(x - H * 0.12, H * 0.975, H * 0.17)
      add(out, 'wall', ic.box)
      add(out, 'blossom', ic.quilt)
      add(out, 'inkfill', ic.wheels)
      add(out, 'ink', ic.sign)
      add(out, 'glow', ic.pop)
      const hand = person(c, x + H * 0.09, H * 0.085, -1, 'schau')
      add(out, 'glow', `M${f(hand.x - H * 0.006)} ${f(hand.y - H * 0.006)} l${f(H * 0.006)} ${f(H * 0.018)} l${f(H * 0.006)} ${f(-H * 0.018)} Z`)
      add(out, 'blossom', circle(hand.x, hand.y - H * 0.01, H * 0.008))
    } else if (k === 3) {
      const fj = fountainJets(x - H * 0.13, H * 0.975, H * 0.26, H * 0.14)
      add(out, 'ripple', fj.jets)
      add(out, 'ink', fj.drops)
      person(c, x - H * 0.06, H * 0.085, 1, 'geh')
      person(c, x + H * 0.08, H * 0.08, -1, 'geh')
    } else {
      // jemand fächelt sich im Gehen Luft zu
      const hand = person(c, x, H * 0.13, 1, 'schau')
      add(out, 'roof', fan(hand.x, hand.y, H * 0.12))
    }
  })
  const t = parasolTree(-4, H * 0.975, H * 0.5, r)
  add(out, 'ink', t.trunk)
  add(out, 'inkfill', t.crown)
  folk(c, spots, ['schirm', '', 'tuete', 'spiess'], (b, x) => willowTree(b, x, H * 0.975, H * 0.26, r, r() < 0.5 ? 1 : -1))
}

/** HSK 3, Das neue Semester: Semesterbeginn im September, Hauptgebäude mit Turm, Zedern, Begrüßungszelte, Inschriftstein, Militärtraining */
function schuljahr(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.55 + r() * 120, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.24, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  // flache Lehrgebäude als ferne Reihe, in der Mitte das Hauptgebäude
  const mainX = between(c, W * 0.38)
  const mainW = H * 1.0
  let far = ''
  let farWin = ''
  for (let x = -20 + r() * 40; x < W + 20; ) {
    const w = H * (0.35 + r() * 0.3)
    if (x + w > mainX - mainW * 0.55 && x < mainX + mainW * 0.55) {
      x = mainX + mainW * 0.55 + H * 0.1
      continue
    }
    const h = H * (0.08 + r() * 0.07)
    far += rect(x, y0 - h, w, h)
    for (let fy = y0 - h + H * 0.02; fy < y0 - H * 0.02; fy += H * 0.03) farWin += rect(x + w * 0.05, fy, w * 0.9, H * 0.01)
    x += w + H * (0.2 + r() * 0.4)
  }
  add(out, 'arch-far', far)
  add(out, 'farline', farWin)
  const mb = mainBuilding(mainX, y0, mainW, H * 0.2, H)
  add(out, 'arch', mb.body)
  add(out, 'roof', mb.caps)
  add(out, 'wall', mb.win)
  add(out, 'ink', mb.spire)
  add(out, 'accent', mb.star)
  // Zedern in Gruppen, nicht vor dem Hauptgebäude
  const pb: Bag = {}
  for (let x = 30 + r() * 60; x < W - 30; x += H * (0.3 + r() * 0.5)) {
    if (Math.abs(x - mainX) < mainW * 0.55) continue
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      if (k === 1) dotTree(pb, x + k * H * 0.08, y0 + H * 0.02, H * (0.15 + r() * 0.08), r, true)
      else pine(pb, x + k * H * 0.08, y0 + H * 0.02, H * (0.18 + r() * 0.1), r, r() < 0.5 ? 1 : -1, true)
    }
  }
  emit(c, pb)
  mist(c, 0.45, 0.16)
  fore(c, 'wiese', 0.76)
  const spots = lowSpots(c, 170 + r() * 60, 165, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4], [3, 2, 4])
    if (k === 0) {
      const t = welcomeTent(x - H * 0.13, H * 0.975, H * 0.26, H * 0.16)
      add(out, 'ink', t.poles + t.table)
      add(out, 'accent', t.canopy + t.banner)
      add(out, 'wall', t.valance + t.papers)
      person(c, x - H * 0.04, H * 0.1, 1, 'sitz', H * 0.975)
      person(c, x + H * 0.2, H * 0.12, -1, 'steh')
    } else if (k === 1) {
      const s = inscriptionStone(x - H * 0.1, H * 0.975, H * 0.2, H * 0.14, r)
      add(out, 'arch', s.rock)
      add(out, 'roof', s.base)
      add(out, 'spark-red', s.script)
    } else if (k === 2) {
      // Militärtraining der Neuen (军训): zwei Reihen, davor der Ausbilder
      for (let row = 0; row < 2; row++)
        for (let j = 0; j < 3; j++) person(c, x - H * 0.1 + j * H * 0.06 + row * H * 0.03, H * 0.09, 1, 'steh', H * 0.975 - row * H * 0.012)
      person(c, x + H * 0.15, H * 0.11, -1, 'schau')
    } else if (k === 3) {
      // Morgens Texte laut lesen
      const hand = person(c, x - H * 0.04, H * 0.12, 1, 'schau')
      add(out, 'wall', rect(hand.x - H * 0.005, hand.y - H * 0.01, H * 0.03, H * 0.022))
      const h2 = person(c, x + H * 0.06, H * 0.11, -1, 'schau')
      add(out, 'wall', rect(h2.x - H * 0.025, h2.y - H * 0.01, H * 0.03, H * 0.022))
    } else {
      const tb: Bag = {}
      pine(tb, x, H * 0.975, H * 0.26, r, 1)
      emit(c, tb)
    }
  })
  for (const [x, h] of [
    [6, 0.5],
    [W - 18, 0.44],
  ]) {
    const tb: Bag = {}
    pine(tb, x + (x < W / 2 ? H * 0.06 : -H * 0.04), H * 0.975, H * h, r, x < W / 2 ? 1 : -1)
    emit(c, tb)
  }
  folk(c, spots, ['rucksack', 'koffer', '', 'rucksack'])
}

/** HSK 3, Sportfest: Oktober, Tribüne mit Zuschauern, Flutlicht, Fahnen und Wimpel, Sporthalle; unten die Laufbahn */
function sportfest(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.8 + r() * 80, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.27, vary: 0.04, wide: [1.5, 2.3], gap: [-0.3, 0.1], shoulders: 1 })
  const y0 = H * 0.48
  const hallX = between(c, W * 0.7)
  const hallW = H * 0.75
  // Tribünen in Abschnitten, zwischen ihnen Flutlichtmasten und Fahnen
  let stands = ''
  let posts = ''
  let roofs = ''
  const crowd = ['', '', '']
  let poles = ''
  let panels = ''
  let lamps = ''
  let fpoles = ''
  let flagsA = ''
  let flagsB = ''
  let banners = ''
  for (let x = -10 + r() * 40; x < W; ) {
    const w = H * (0.7 + r() * 0.5)
    if (x + w > hallX - hallW * 0.6 && x < hallX + hallW * 0.6) {
      x = hallX + hallW * 0.6
      continue
    }
    const g = grandstand(x, y0, w, H * 0.16, r)
    stands += g.body
    posts += g.posts
    roofs += g.roofD
    // rotes Spruchband unter dem Tribünendach
    banners += rect(x + w * 0.07, y0 - H * 0.16 * 0.99, w * 0.86, H * 0.16 * 0.11)
    g.crowd.forEach((d, k) => (crowd[k] += d))
    x += w + H * 0.06
    const fl = floodlight(x, y0, H * 0.3)
    poles += fl.pole
    panels += fl.panel
    lamps += fl.lamps
    // drei Fahnen neben dem Mast
    for (let k = 0; k < 3; k++) {
      const fp = flagpole(x + H * (0.06 + k * 0.05), y0, H * (0.2 + (k % 2) * 0.03))
      fpoles += fp.pole
      if (k % 2) flagsB += fp.flag
      else flagsA += fp.flag
    }
    x += H * 0.25
  }
  add(out, 'arch', stands)
  add(out, 'ink', posts)
  add(out, 'roof', roofs)
  add(out, 'accent', banners)
  add(out, 'accent', crowd[0])
  add(out, 'glow', crowd[1])
  add(out, 'inkfill', crowd[2])
  add(out, 'ink', poles + fpoles)
  add(out, 'wall', panels)
  add(out, 'glow', lamps)
  add(out, 'accent', flagsA)
  add(out, 'glow', flagsB)
  const sh = sportsHall(hallX, y0, hallW, H * 0.2)
  add(out, 'arch', sh.body)
  add(out, 'roof', sh.roofD)
  add(out, 'wall', sh.glass)
  mist(c, 0.45, 0.16)
  add(out, 'mid', hills(r, W, H * 0.76, H * 0.01, 260, H))
  // Laufbahn mit Bahnlinien
  add(out, 'ground', `M-20 ${f(H * 0.9)} H${f(W + 20)} V${f(H + 2)} H-20 Z`)
  add(out, 'roof', `M-20 ${f(H * 0.915)} H${f(W + 20)} V${f(H * 0.99)} H-20 Z`)
  add(out, 'snow', rect(-20, H * 0.94, W + 40, 1.2) + rect(-20, H * 0.965, W + 40, 1.2))
  const spots = lowSpots(c, 170 + r() * 60, 160, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 5, 1, 2, 3, 4], [0, 4, 3, 5])
    if (k === 5) {
      // Trommler feuern an
      const dr = bigDrum(x, H * 0.975, H * 0.2)
      add(out, 'ink', dr.stand)
      add(out, 'accent', dr.drum)
      add(out, 'glow', dr.gold)
      const hand = person(c, x + H * 0.11, H * 0.12, -1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} l${f(-H * 0.03)} ${f(H * 0.02)}`)
      return
    }
    if (k === 0) {
      person(c, x - H * 0.06, H * 0.13, 1, 'lauf')
      person(c, x + H * 0.04, H * 0.125, 1, 'lauf', H * 0.96)
    } else if (k === 1) {
      // Ziel: zwei Pfosten mit Band, die Siegerin reißt es
      add(out, 'ink', `M${f(x - H * 0.1)} ${f(H * 0.975)} V${f(H * 0.88)} M${f(x + H * 0.1)} ${f(H * 0.975)} V${f(H * 0.88)}`)
      add(out, 'spark-red', `M${f(x - H * 0.1)} ${f(H * 0.9)} Q${f(x - H * 0.04)} ${f(H * 0.905)} ${f(x - H * 0.01)} ${f(H * 0.93)} M${f(x + H * 0.1)} ${f(H * 0.9)} Q${f(x + H * 0.05)} ${f(H * 0.91)} ${f(x + H * 0.03)} ${f(H * 0.935)}`)
      person(c, x, H * 0.13, 1, 'jubel')
    } else if (k === 2) {
      const p = podium(x - H * 0.08, H * 0.975, H * 0.32)
      add(out, 'wall', p.steps)
      for (const [px, py, j] of p.tops) {
        person(c, px, H * 0.1, 1, j === 1 ? 'jubel' : 'steh', py)
        add(out, 'glow', circle(px + H * 0.005, py - H * 0.06, H * 0.008))
      }
    } else if (k === 3) {
      const n = badmintonNet(x - H * 0.04, H * 0.975, H * 0.08, H * 0.1)
      add(out, 'ink', n.posts)
      add(out, 'twig', n.net)
      const h1 = person(c, x - H * 0.13, H * 0.12, 1, 'jubel')
      add(out, 'ink', `M${f(h1.x)} ${f(h1.y)} l${f(H * 0.01)} ${f(-H * 0.03)}`)
      add(out, 'wall', circle(h1.x + H * 0.04, h1.y - H * 0.06, H * 0.006))
      person(c, x + H * 0.12, H * 0.115, -1, 'schau')
    } else {
      // Zuschauer mit Wimpel
      const hand = person(c, x - H * 0.03, H * 0.11, 1, 'jubel')
      add(out, 'ink', `M${f(hand.x)} ${f(hand.y)} v${f(-H * 0.04)}`)
      add(out, 'accent', `M${f(hand.x)} ${f(hand.y - H * 0.04)} l${f(H * 0.035)} ${f(H * 0.01)} l${f(-H * 0.035)} ${f(H * 0.01)} Z`)
      person(c, x + H * 0.05, H * 0.08, -1, 'jubel')
    }
  })
  // Wimpelketten an den Rändern, zwischen zwei Masten
  for (const x0 of [-4, W - H * 0.42]) {
    const p = pennants(x0 + H * 0.02, H * 0.8, x0 + H * 0.4, H * 0.81, 9)
    add(out, 'ink', `M${f(x0 + H * 0.02)} ${f(H * 0.975)} V${f(H * 0.79)} M${f(x0 + H * 0.4)} ${f(H * 0.975)} V${f(H * 0.8)}`)
    add(out, 'twig', p.line)
    add(out, 'accent', p.flags[0])
    add(out, 'glow', p.flags[1])
  }
  folk(c, spots, ['', 'rucksack', ''])
}

/** HSK 3, Herbstfotos für Hamburg: November auf dem Land, rote und gelbe Blätter an den Bergen, Fluss mit Steinbrücke, Dörfer mit Kakibäumen, Mais und Chili an der Traufe, Eselkarren, Tragestange */
function herbstberge(c: Ctx) {
  const { W, H, r, out } = c
  sky(c, W * 0.35 + r() * 120, 0.08)
  const far = mountains(c, 'far', 'sanft', { base: 0.47, top: 0.14, vary: 0.08, wide: [0.9, 1.5], gap: [-0.2, 0.15], shoulders: 2, folds: true })
  // rotes und gelbes Laub an den Hängen: Haine aus kleinen Kronen, dazwischen kahle Stellen
  let red = ''
  let gold = ''
  for (let x = 10 + r() * 30; x < W; x += H * (0.025 + r() * 0.05)) {
    const crest = crestAt(far, H * 0.47, x, 'sanft')
    if (crest > H * 0.43) continue
    const cy = crest + (H * 0.47 - crest) * (0.3 + r() * 0.6)
    const isRed = r() < 0.65
    const n = 4 + Math.floor(r() * 6)
    for (let k = 0; k < n; k++) {
      const px = x + (r() - 0.5) * H * 0.08
      const py = cy + (r() - 0.5) * H * 0.03
      if (py < crestAt(far, H * 0.47, px, 'sanft') + H * 0.012) continue
      const d = circle(px, py, H * (0.007 + r() * 0.006))
      if (isRed === r() < 0.85) red += d
      else gold += d
    }
  }
  add(out, 'accent', red)
  add(out, 'glow', gold)
  mist(c, 0.42, 0.12)
  // Fluss im Tal, eine flache Steinbrücke zwischen zwei Stationen
  add(out, 'water', `M-20 ${f(H * 0.53)} Q${f(W * 0.25)} ${f(H * 0.5)} ${f(W * 0.5)} ${f(H * 0.53)} T${f(W + 20)} ${f(H * 0.52)} V${f(H * 0.6)} Q${f(W * 0.75)} ${f(H * 0.62)} ${f(W * 0.5)} ${f(H * 0.6)} T-20 ${f(H * 0.61)} Z`)
  add(out, 'midline', `M-20 ${f(H * 0.53)} Q${f(W * 0.25)} ${f(H * 0.5)} ${f(W * 0.5)} ${f(H * 0.53)} T${f(W + 20)} ${f(H * 0.52)} M-20 ${f(H * 0.61)} Q${f(W * 0.25)} ${f(H * 0.62)} ${f(W * 0.5)} ${f(H * 0.6)} T${f(W + 20)} ${f(H * 0.6)}`)
  let rip = ''
  for (let x = r() * 40; x < W; x += 36 + r() * 50) rip += `M${f(x)} ${f(H * (0.555 + r() * 0.035))} h${f(12 + r() * 16)}`
  add(out, 'ripple', rip)
  // Dörfer am Ufer: graue Dächer zwischen den Stationen, hinter dem Fluss
  for (let x = 140 + r() * 120; x < W - 120; x += 360 + r() * 260) {
    const vx = between(c, x)
    const n = 3 + Math.floor(r() * 3)
    const hs: { x: number; y: number; w: number; k: number }[] = []
    for (let i = 0; i < n; i++) hs.push({ x: vx + (i - n / 2) * H * 0.09 + r() * H * 0.02, y: H * (0.515 - (i % 2) * 0.014), w: H * (0.06 + r() * 0.025), k: r() * 0.6 })
    hs.sort((a, b) => a.y - b.y)
    for (const h of hs) {
      const th = tileHouse(h.x, h.y, h.w, h.w * 0.6, h.k)
      add(out, 'wall', th.wall)
      add(out, 'roof', th.tiles)
      add(out, 'arch-far', th.win)
    }
    const p = persimmonTree(vx + (n / 2) * H * 0.09 + H * 0.04, H * 0.52, H * 0.18, r)
    add(out, 'ink', p.wood)
    add(out, 'accent', p.fruit)
  }
  const bx = between(c, W * 0.52) - H * 0.2
  const br = slabBridge(bx, H * 0.575, H * 0.4, H * 0.05)
  add(out, 'arch', br.piers)
  add(out, 'roof', br.deck)
  foreBank(c, 'feld')
  const spots = lowSpots(c, 170 + r() * 60, 160, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3, 4, 5], [1, 4, 0, 2])
    if (k === 0) {
      const fy = farmyard(x - H * 0.12, H * 0.975, H * 0.15, H * 0.13)
      add(out, 'wall', fy.wall)
      add(out, 'roof', fy.tiles)
      add(out, 'arch-far', fy.door)
      add(out, 'glow', fy.corn)
      add(out, 'accent', fy.chili)
    } else if (k === 1) {
      const p = persimmonTree(x, H * 0.975, H * 0.3, r)
      add(out, 'ink', p.wood)
      add(out, 'accent', p.fruit)
    } else if (k === 2) {
      hiker(c, x - H * 0.06, H * 0.12, 1)
      hiker(c, x + H * 0.05, H * 0.11, 1)
    } else if (k === 3) {
      const dc = donkeyCart(x + H * 0.04, H * 0.975, H * 0.2, -1)
      add(out, 'inkfill', dc.body)
      add(out, 'ink', dc.ink)
      add(out, 'glow', dc.load)
      person(c, x - H * 0.14, H * 0.12, -1, 'geh')
    } else if (k === 4) {
      shoulderPole(c, x, H * 0.14, 1)
    } else {
      const g = ginkgo(x, H * 0.975, H * 0.3, r)
      add(out, 'ink', g.trunk)
      add(out, 'glow', g.crown)
    }
  })
  const g = ginkgo(24, H * 0.975, H * 0.55, r)
  add(out, 'ink', g.trunk)
  add(out, 'glow', g.crown)
  const g2 = ginkgo(W - 30, H * 0.975, H * 0.45, r)
  add(out, 'ink', g2.trunk)
  add(out, 'glow', g2.crown)
  folk(c, spots, ['', 'tuete', 'rucksack'])
}

/** HSK 3, Der Neujahrsabend: Dezemberabend, Aula mit roten Laternen und Neujahrsabend auf der Bühne, kahle Bäume mit Elsternnestern, Süßkartoffelofen, Tanghulu */
function jahresende(c: Ctx) {
  const { W, H, r, out } = c
  // Der Himmel wird über die Rolle hin zum Abend, das Licht in den Fenstern ist warm
  add(out, 'dusk', `M-20 0 H${f(W + 20)} V${f(H * 0.6)} H-20 Z`)
  sky(c, null, 0.1)
  mountains(c, 'far2', 'sanft', { base: 0.42, top: 0.22, vary: 0.05, wide: [1.3, 2.1], gap: [-0.3, 0.1], shoulders: 2 })
  const y0 = H * 0.48
  const audX = between(c, W * 0.6)
  const audW = H * 0.85
  // Häuser in vier Formen, nie zweimal dieselbe nacheinander: schmale Wohntürme, alte Lehrgebäude mit großem grauem Dach,
  // eine Reihe Hofhäuser mit einer Laternenkette, lange Wohnblöcke mit Stufen; überall warmes Licht in einigen Fenstern
  let blocks = ''
  let near = ''
  let lit = ''
  let tiles = ''
  let lred = ''
  let lgold = ''
  let chains = ''
  const windows = (x: number, top: number, w: number, dx: number, dy: number, p: number) => {
    for (let fy = top + H * 0.02; fy < y0 - H * 0.025; fy += dy)
      for (let fx = x + H * 0.02; fx < x + w - H * 0.025; fx += dx) if (r() < p) lit += rect(fx, fy, H * 0.016, H * 0.013)
  }
  let last = -1
  for (let x = -20 + r() * 40; x < W + 20; ) {
    let kind = Math.floor(r() * 4)
    if (kind === last) kind = (kind + 1 + Math.floor(r() * 3)) % 4
    last = kind
    const w = [H * (0.12 + r() * 0.06), H * (0.36 + r() * 0.16), H * (0.42 + r() * 0.14), H * (0.3 + r() * 0.2)][kind]
    if (x + w > audX - audW * 0.6 && x < audX + audW * 0.6) {
      x = audX + audW * 0.6 + H * 0.05
      continue
    }
    if (kind === 0) {
      // Wohnturm, oben ein kleiner Aufbau
      const h = H * (0.19 + r() * 0.07)
      blocks += rect(x, y0 - h, w, h) + rect(x + w * 0.3, y0 - h - H * 0.02, w * 0.4, H * 0.02)
      windows(x, y0 - h, w, H * 0.032, H * 0.028, 0.4)
    } else if (kind === 1) {
      // altes Lehrgebäude der Uni: breit, niedrig, großes graues Walmdach, Mittelteil etwas höher
      const h = H * (0.08 + r() * 0.03)
      near += rect(x, y0 - h, w, h) + rect(x + w * 0.38, y0 - h - H * 0.03, w * 0.24, H * 0.03)
      tiles += roof(x + w / 2, y0 - h + H * 0.004, w * 1.12, H * 0.06) + roof(x + w / 2, y0 - h - H * 0.026, w * 0.34, H * 0.05)
      windows(x, y0 - h, w, H * 0.04, H * 0.03, 0.55)
    } else if (kind === 2) {
      // Hofhäuser (胡同) mit grauen Dächern und hellen Türen
      const n = 3 + Math.floor(r() * 2)
      const hw = w / n
      const eaves: number[] = []
      for (let k = 0; k < n; k++) {
        const hx = x + k * hw
        const h = H * (0.05 + r() * 0.025)
        near += rect(hx + hw * 0.06, y0 - h, hw * 0.88, h)
        tiles += roof(hx + hw / 2, y0 - h + H * 0.004, hw * 1.05, H * 0.04)
        lit += rect(hx + hw * 0.35, y0 - h * 0.7, hw * 0.3, h * 0.35)
        eaves.push(y0 - h + H * 0.004)
      }
      // eine Kette mit kleinen Laternen über die Gasse, von der ersten bis zur letzten Traufe gespannt
      const ax = x
      const bx = x + w
      const ay = eaves[0]
      const by = eaves[n - 1]
      const sag = Math.max(ay, by) + H * 0.02
      const cx = (ax + bx) / 2
      chains += `M${f(ax)} ${f(ay)} Q${f(cx)} ${f(2 * sag - (ay + by) / 2)} ${f(bx)} ${f(by)}`
      const m = Math.max(3, Math.round((bx - ax) / (H * 0.08)))
      for (let q = 1; q < m; q++) {
        const t = q / m
        const px = (1 - t) * (1 - t) * ax + 2 * t * (1 - t) * cx + t * t * bx
        const py = (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * (2 * sag - (ay + by) / 2) + t * t * by
        const l = hangLantern(px, py, H * 0.032)
        lred += l.red
        lgold += l.gold
      }
    } else {
      // langer Wohnblock, die rechte Hälfte zwei Stockwerke niedriger
      const h = H * (0.13 + r() * 0.05)
      const cut = w * (0.45 + r() * 0.2)
      blocks += rect(x, y0 - h, cut, h) + rect(x + cut, y0 - h * 0.7, w - cut, h * 0.7)
      windows(x, y0 - h, cut, H * 0.04, H * 0.03, 0.35)
      windows(x + cut, y0 - h * 0.7, w - cut, H * 0.04, H * 0.03, 0.35)
    }
    x += w + H * (0.08 + r() * 0.3)
  }
  add(out, 'arch-far', blocks)
  add(out, 'arch', near)
  add(out, 'roof', tiles)
  add(out, 'glow', lit)
  add(out, 'ink', chains)
  add(out, 'accent', lred)
  add(out, 'glow', lgold)
  const a = auditorium(audX, y0, audW, H * 0.24)
  add(out, 'arch', a.body)
  add(out, 'arch-far', a.glass)
  add(out, 'halo', a.beams)
  add(out, 'roof', a.stage)
  add(out, 'accent', a.curtain)
  add(out, 'ink', a.singer + a.bannerPosts)
  add(out, 'accent', a.banner)
  add(out, 'glow', a.win)
  // rote Laternen unter dem Gesims der Aula
  for (let k = 0; k < 5; k++) {
    const l = hangLantern(audX - audW * 0.44 + k * audW * 0.22, y0 - H * 0.24, H * 0.075)
    add(out, 'accent', l.red)
    add(out, 'glow', l.gold)
  }
  // Bäume im Winter, gemischt und verschieden hoch: hohe kahle Pappeln mit Elsternnestern, breite kahle Bäume,
  // hängende Weidenzweige und dunkle Zypressen, die grün bleiben; in Gruppen mit Lücken dazwischen
  let trees = ''
  let nests = ''
  let ntwigs = ''
  let evergreen = ''
  for (let x = 30 + r() * 60; x < W - 30; x += H * (0.3 + r() * 0.8)) {
    const n = 1 + Math.floor(r() * 3)
    for (let k = 0; k < n; k++) {
      const tx = x + k * H * (0.08 + r() * 0.1)
      if (Math.abs(tx - audX) < audW * 0.6) continue
      const ty = y0 + H * (0.01 + r() * 0.02)
      const kind = r()
      if (kind < 0.35) {
        const pp = barePoplar(tx, ty, H * (0.3 + r() * 0.12), r)
        trees += pp.wood
        if (r() < 0.7) {
          const ns = nest(pp.nest.x, pp.nest.y, H * 0.02)
          nests += ns.ball
          ntwigs += ns.twigs
        }
      } else if (kind < 0.6) {
        const h = H * (0.16 + r() * 0.14)
        trees += bareTree(tx, ty, h, r, r() < 0.5 ? 1 : -1)
        if (r() < 0.3) {
          const ns = nest(tx + h * 0.06, ty - h * 0.72, H * 0.016)
          nests += ns.ball
          ntwigs += ns.twigs
        }
      } else if (kind < 0.78) trees += bareWillow(tx, ty, H * (0.2 + r() * 0.08), r)
      else {
        evergreen += columnCypress(tx, ty, H * (0.16 + r() * 0.1), r)
      }
    }
  }
  add(out, 'leaf', evergreen)
  add(out, 'twig', trees + ntwigs)
  add(out, 'inkfill', nests)
  mist(c, 0.45, 0.16)
  fore(c, 'schnee', 0.76)
  const spots = lowSpots(c, 170 + r() * 60, 165, 34)
  spots.forEach((x, i) => {
    const k = lowOrder(i, [0, 1, 2, 3], [2, 3, 1])
    if (k === 0) {
      const p = potatoStove(x - H * 0.1, H * 0.975, H * 0.2)
      add(out, 'arch', p.drum)
      add(out, 'ink', p.frame + p.pipe)
      add(out, 'ripple', p.smoke)
      add(out, 'glow', p.potatoes)
      coatPerson(c, x + H * 0.13, H * 0.12, -1, 'steh')
    } else if (k === 1) tanghulu(c, x - H * 0.03, H * 0.12)
    else if (k === 2) {
      // auf dem Weg zum Neujahrsabend
      coatPerson(c, x - H * 0.07, H * 0.13, 1)
      coatPerson(c, x + H * 0.02, H * 0.12, 1)
    } else {
      const hand = coatPerson(c, x, H * 0.13, -1, 'schau')
      add(out, 'roof', rect(hand.x - H * 0.01, hand.y - H * 0.005, H * 0.018, H * 0.026))
    }
  })
  for (const [x, h, d] of [
    [8, 0.55, 1],
    [W - 20, 0.48, -1],
  ]) {
    add(out, 'ink', bareTree(x, H * 0.975, H * h, r, d))
    const n = nest(x + d * H * h * 0.05, H * 0.975 - H * h * 0.7, H * 0.03)
    add(out, 'inkfill', n.ball)
    add(out, 'ink', n.twigs)
  }
  folk(c, spots, ['tuete', 'spiess', '', 'tuete'], (b, x) => winterTree(b, x, H * 0.975, H * 0.26, r, r() < 0.5 ? 1 : -1, true))
}


const DRAW: Record<SceneKind, (c: Ctx) => void> = {
  ...DRAW_HSK1,
  ...DRAW_HSK2,
  wohnanlage,
  'neue-wege': neueWege,
  geschaeftsviertel,
  krankenhausgarten,
  sommer,
  kueste,
  hochzeit,
  schuljahr,
  mondfest,
  sportfest,
  herbstberge,
  jahresende,
  ...DRAW_HSK4,
  ...DRAW_HSK5,
  ...DRAW_HSK6,
}

/** alle Formen der Landschaft einer Rolle, von hinten nach vorn */
export function rollLandscape(unit: number, l: RollLayout, level = 1): InkShape[] {
  const c: Ctx = {
    W: l.width,
    H: l.height,
    r: rollRng(seedOf(unit, level, 7919, 17)),
    pts: l.pts,
    seal: l.seal,
    out: [],
  }
  DRAW[sceneOf(unit, level)](c)
  return c.out
}

/**
 * Kleines Bild einer Rolle für die Übersicht „Alle Rollen“ (Breite `W`, Höhe `H`, etwa 112 × 44): dieselbe Bergform und
 * das Kennzeichen der großen Rolle, links und in der Mitte, weil rechts oben das Siegel sitzt
 */
export function miniLandscape(unit: number, W: number, H: number, level = 1): InkShape[] {
  const out: InkShape[] = []
  const r = rollRng(seedOf(unit, level, 31, 7))
  const hills2 = (base: number, style: PeakStyle, top: number, wide: [number, number], gap: [number, number]) => {
    const m = massifs(r, W, {
      base: H * base,
      top: H * top,
      vary: H * 0.12,
      wide,
      gap,
      shoulders: 1,
    })
    add(out, 'far', skyline(m.peaks, H * base, H, style, 1.5))
    return m.peaks
  }
  const ground = (y: number, wet = false) =>
    add(out, wet ? 'water' : 'ground', `M-2 ${f(H * y)} H${f(W + 2)} V${f(H + 2)} H-2 Z`)
  const kind = sceneOf(unit, level)
  switch (kind) {
    case 'ankunft':
      hills2(0.8, 'sanft', 0.32, [40, 64], [-8, 10])
      add(out, 'arch', paifang(38, H * 0.8, 24))
      ground(0.8, true)
      add(out, 'blossom', circle(8, 6, 1.6) + circle(14, 9, 1.6) + circle(20, 5, 1.6))
      add(out, 'ink', 'M0 3 L10 7 L18 6 L24 9')
      break
    case 'zuhause':
      hills2(0.78, 'sanft', 0.3, [44, 70], [-10, 6])
      ground(0.86)
      add(out, 'arch', rect(22, H * 0.86 - 7, 40, 7))
      add(out, 'roof', roof(42, H * 0.86 - 9, 14, 5) + rect(20, H * 0.86 - 8.5, 44, 1.6))
      add(
        out,
        'accent',
        circle(36, H * 0.86 - 10, 1.6) + circle(48, H * 0.86 - 10, 1.6) + rect(41, H * 0.86 - 5, 2.4, 5),
      )
      break
    case 'peking': {
      hills2(0.6, 'sanft', 0.28, [40, 60], [-10, 8])
      add(out, 'arch', `M-2 ${f(H * 0.62)} H${f(W + 2)} V${f(H * 0.76)} H-2 Z`)
      const g = cityGate(36, H * 0.76, 28)
      add(out, 'arch', g.wall + g.tower)
      ground(0.76)
      break
    }
    case 'reisfelder':
      hills2(0.84, 'karst', 0.14, [14, 22], [-4, 6])
      ground(0.82, true)
      add(out, 'ink', 'M30 39 q6 3 12 0 M33 38 l5 -7')
      break
    case 'tageslauf': {
      hills2(0.8, 'sanft', 0.4, [40, 60], [-8, 8])
      add(out, 'sun', circle(12, H * 0.28, 4))
      add(out, 'moon', crescent(66, H * 0.22, 4))
      const t = tower(38, H * 0.8, 18)
      add(out, 'arch', t.base + t.hall)
      ground(0.8)
      break
    }
    case 'wasserstadt': {
      hills2(0.6, 'sanft', 0.36, [50, 80], [0, 10])
      const a = gableHouse(14, H * 0.78, 18, 11)
      const b = gableHouse(34, H * 0.78, 22, 13)
      add(out, 'wall', a.wall + b.wall)
      add(out, 'roof', a.caps + b.caps)
      ground(0.78, true)
      add(out, 'arch', archBridge(66, H * 0.8, 22))
      break
    }
    case 'park': {
      hills2(0.8, 'sanft', 0.38, [40, 60], [0, 12])
      add(out, 'arch', pavilion(38, H * 0.8, 20))
      const k = kite(66, H * 0.26, 3)
      add(out, 'accent', k.body)
      add(out, 'ink', k.tail)
      ground(0.8, true)
      break
    }
    case 'mauer': {
      const peaks = hills2(0.86, 'steil', 0.12, [26, 40], [-10, 2])
      const wall = greatWall(peaks, H * 0.86, 'steil', -4, W + 4, 1, 40, 0.4)
      add(out, 'arch', wall.wall + wall.towers)
      ground(0.88)
      break
    }
    case 'stadt-schnee': {
      const m = massifs(r, W, { base: H * 0.7, top: H * 0.3, vary: H * 0.1, wide: [40, 64], gap: [-8, 8], shoulders: 1 })
      add(out, 'far', skyline(m.peaks, H * 0.7, H, 'sanft', 1.5))
      add(out, 'snow', snowCaps(m.main, m.peaks, H * 0.7, 'sanft', 0.3))
      add(out, 'arch', viaduct(4, 84, H * 0.56, H * 0.2).replace(/h6 l2/g, 'h3 l1') + train(30, H * 0.56, 12, 3).cars)
      ground(0.82)
      add(out, 'accent', rect(66, H * 0.82 - 10, 5, 5))
      add(out, 'ink', `M68.5 ${f(H * 0.82)} v-5`)
      break
    }
    case 'einkaufsstrasse': {
      hills2(0.6, 'sanft', 0.3, [50, 80], [-10, 4])
      for (const [x, w] of [
        [6, 20],
        [28, 22],
        [52, 18],
      ]) {
        add(out, 'arch', rect(x, H * 0.82 - 14, w, 14))
        add(out, 'roof', roof(x + w / 2, H * 0.82 - 13, w * 1.15, 4))
        add(out, 'glow', rect(x + 3, H * 0.82 - 9, w - 6, 4))
      }
      add(out, 'accent', rect(26, H * 0.82 - 22, 2.5, 9) + rect(50, H * 0.82 - 20, 2.5, 8))
      ground(0.82)
      break
    }
    case 'eissee': {
      const m = massifs(r, W, { base: H * 0.6, top: H * 0.26, vary: H * 0.1, wide: [40, 64], gap: [-8, 8], shoulders: 1 })
      add(out, 'far', skyline(m.peaks, H * 0.6, H, 'sanft', 1.5))
      add(out, 'snow', snowCaps(m.main, m.peaks, H * 0.6, 'sanft', 0.3))
      ground(0.6, true)
      const s = skater(40, H * 0.9, 14, 1)
      add(out, 'ink', s.body)
      add(out, 'inkfill', s.head)
      add(out, 'accent', s.scarf)
      add(out, 'ink', `M14 ${f(H * 0.6)} V${f(H * 0.3)} M14 ${f(H * 0.42)} l-5 -6 M14 ${f(H * 0.38)} l6 -7`)
      break
    }
    case 'kraeuter': {
      hills2(0.62, 'steil', 0.14, [30, 46], [-10, 4])
      ground(0.84)
      add(out, 'arch', rect(14, H * 0.84 - 10, 26, 10) + roof(27, H * 0.84 - 9, 34, 5))
      const g = gourd(50, H * 0.84 - 10, 3)
      add(out, 'ink', g.arm)
      add(out, 'accent', g.body)
      add(out, 'ink', steam(72, H * 0.8, 12))
      break
    }
    case 'campus': {
      add(out, 'star', circle(10, 6, 0.9) + circle(22, 12, 0.9) + circle(60, 5, 0.9) + circle(48, 14, 0.9))
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 4])
      add(out, 'arch', rect(14, H * 0.82 - 16, 52, 16))
      add(out, 'glow', rect(18, H * 0.82 - 13, 6, 4) + rect(30, H * 0.82 - 13, 6, 4) + rect(42, H * 0.82 - 7, 6, 4) + rect(54, H * 0.82 - 13, 6, 4))
      ground(0.82)
      add(out, 'snow', rect(12, H * 0.82 - 17.5, 56, 1.6))
      break
    }
    case 'fruehlingsfest': {
      const fw = firework(22, 12, 9, 10, r)
      add(out, 'spark-red', fw.rays)
      const fw2 = firework(56, 9, 6, 8, r)
      add(out, 'spark', fw2.rays)
      add(out, 'arch', rect(4, H * 0.82 - 9, 70, 9))
      add(out, 'roof', roof(20, H * 0.82 - 8, 32, 5) + roof(56, H * 0.82 - 8, 32, 5))
      let lanterns = ''
      for (let x = 12; x < 72; x += 10) lanterns += `M${f(x - 1.6)} ${f(H * 0.56)} a1.6 2 0 1 0 3.2 0 a1.6 2 0 1 0 -3.2 0 Z`
      add(out, 'ink', `M6 ${f(H * 0.5)} Q40 ${f(H * 0.62)} 76 ${f(H * 0.5)}`)
      add(out, 'accent', lanterns)
      ground(0.82)
      break
    }
    case 'flug': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 4])
      add(out, 'arch', plane(24, 12, 22, 14))
      add(out, 'arch', rect(34, H * 0.62, W, 8))
      const ct = cornerTower(56, H * 0.62, 26)
      add(out, 'arch', ct.hall)
      add(out, 'roof', ct.roofs)
      ground(0.8, true)
      break
    }
    case 'pfirsich': {
      hills2(0.62, 'sanft', 0.34, [44, 64], [-8, 8])
      ground(0.62, true)
      add(out, 'arch', multiArchBridge(46, H * 0.66, 56, 7).body)
      const t = peachTree(12, H, 34, r)
      add(out, 'ink', t.branches)
      add(out, 'blossom', t.blossoms)
      add(out, 'ink', swallow(70, 8, 4, -1))
      break
    }
    case 'wohnanlage': {
      hills2(0.66, 'sanft', 0.34, [50, 76], [-8, 6])
      for (const [x, w, h] of [
        [8, 30, 16],
        [44, 26, 20],
      ]) {
        add(out, 'arch', rect(x, H * 0.84 - h, w, h))
        let b = ''
        for (let y = H * 0.84 - h + 3; y < H * 0.84 - 2; y += 4) b += rect(x + 2, y, w - 4, 1.4)
        add(out, 'wall', b)
      }
      add(out, 'roof', `M42.5 ${f(H * 0.84 - 20)} L45 ${f(H * 0.84 - 23)} H68 L70.5 ${f(H * 0.84 - 20)} Z`)
      add(out, 'inkfill', `M78 ${f(H * 0.84 - 22)} C82 ${f(H * 0.84 - 16)} 82 ${f(H * 0.84 - 6)} 78 ${f(H * 0.84 - 4)} C74 ${f(H * 0.84 - 6)} 74 ${f(H * 0.84 - 16)} 78 ${f(H * 0.84 - 22)} Z`)
      ground(0.84)
      break
    }
    case 'geschaeftsviertel': {
      hills2(0.7, 'sanft', 0.42, [50, 70], [-8, 4])
      add(out, 'sun', circle(40, H * 0.5, 5))
      add(out, 'arch', rect(6, H * 0.84 - 26, 9, 26) + rect(17, H * 0.84 - 18, 8, 18) + `M58 ${f(H * 0.84)} L60 ${f(H * 0.84 - 30)} H66 L64 ${f(H * 0.84 - 4)} Z` + rect(60, H * 0.84 - 30, 18, 6) + `M72 ${f(H * 0.84)} L74 ${f(H * 0.84 - 24)} H79 L78 ${f(H * 0.84)} Z` + rect(56, H * 0.84 - 4, 22, 4))
      add(out, 'ink', `M34 ${f(H * 0.84)} V${f(H * 0.84 - 30)} M26 ${f(H * 0.84 - 30)} H50 M46 ${f(H * 0.84 - 30)} V${f(H * 0.84 - 20)}`)
      ground(0.84)
      break
    }
    case 'krankenhausgarten': {
      hills2(0.72, 'sanft', 0.38, [44, 66], [-8, 6])
      add(out, 'sun', circle(10, H * 0.24, 4))
      add(out, 'arch', rect(22, H * 0.84 - 10, 22, 10) + rect(46, H * 0.84 - 22, 12, 22) + rect(60, H * 0.84 - 12, 14, 12))
      let g = ''
      for (let y = H * 0.84 - 19; y < H * 0.84 - 2; y += 3.2) g += rect(47.5, y, 9, 1.2)
      add(out, 'wall', g)
      add(out, 'inkfill', `M4 ${f(H * 0.84 - 8)} Q4 ${f(H * 0.84 - 20)} 14 ${f(H * 0.84 - 18)} Q22 ${f(H * 0.84 - 18)} 22 ${f(H * 0.84 - 9)} Z`)
      add(out, 'ink', `M13 ${f(H * 0.84)} V${f(H * 0.84 - 9)}`)
      add(out, 'accent', circle(80, H * 0.84 - 4, 1.4) + circle(84, H * 0.84 - 7, 1.4))
      ground(0.84)
      break
    }
    case 'kueste': {
      add(out, 'far', `M-2 ${f(H * 0.66)} Q14 ${f(H * 0.3)} 34 ${f(H * 0.5)} Q40 ${f(H * 0.58)} 46 ${f(H * 0.66)} Z`)
      add(out, 'far', `M86 ${f(H * 0.66)} L92 ${f(H * 0.38)} L96 ${f(H * 0.46)} L102 ${f(H * 0.18)} L107 ${f(H * 0.4)} L114 ${f(H * 0.3)} V${f(H * 0.66)} Z`)
      ground(0.66, true)
      add(out, 'wall', rect(6, H * 0.5, 5, 3.4) + rect(16, H * 0.44, 5, 3.4) + rect(26, H * 0.52, 5, 3.4))
      add(out, 'roof', roof(8.5, H * 0.5 + 0.3, 7, 2.6) + roof(18.5, H * 0.44 + 0.3, 7, 2.6) + roof(28.5, H * 0.52 + 0.3, 7, 2.6))
      add(out, 'arch', rect(40, H * 0.64, 24, 1.8))
      add(out, 'glow', roof(64, H * 0.62, 12, 4) + roof(64, H * 0.52, 8, 4))
      add(out, 'roof', rect(60, H * 0.56, 8, 2.6))
      const j = junk(78, H * 0.68, 13, -1)
      add(out, 'arch', j.hull)
      add(out, 'ink', j.mast)
      add(out, 'accent', j.sail)
      add(out, 'farline', j.battens)
      break
    }
    case 'hochzeit': {
      hills2(0.66, 'sanft', 0.34, [50, 70], [-8, 6])
      add(out, 'arch', rect(6, H * 0.84 - 14, 44, 14))
      add(out, 'roof', roof(28, H * 0.84 - 13.5, 24, 6))
      let w = ''
      for (let x = 9; x < 48; x += 5) w += rect(x, H * 0.84 - 11, 2.4, 7)
      add(out, 'wall', w)
      const ra = redArch(66, H * 0.84, 18, 17)
      add(out, 'accent', ra.red)
      add(out, 'glow', ra.gold + ra.base)
      ground(0.84)
      break
    }
    case 'mondfest': {
      hills2(0.62, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'halo', circle(30, H * 0.3, 10))
      add(out, 'glow', circle(30, H * 0.3, 7))
      ground(0.62, true)
      add(out, 'glow', rect(27, H * 0.7, 6, 1.2) + rect(25, H * 0.78, 10, 1.2) + rect(23, H * 0.86, 14, 1.2))
      add(out, 'inkfill', circle(64, H * 0.48, 6) + circle(70, H * 0.44, 6) + circle(76, H * 0.5, 5))
      add(out, 'glow', circle(64, H * 0.44, 0.9) + circle(71, H * 0.4, 0.9) + circle(75, H * 0.48, 0.9))
      break
    }
    case 'neue-wege': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'sun', circle(14, H * 0.24, 4))
      add(out, 'arch', rect(4, H * 0.84 - 16, 14, 16) + rect(64, H * 0.84 - 20, 12, 20) + rect(78, H * 0.84 - 13, 12, 13))
      let w = ''
      for (const [x, n, h] of [
        [4, 3, 16],
        [64, 3, 20],
        [78, 3, 13],
      ])
        for (let y = H * 0.84 - h + 3; y < H * 0.84 - 3; y += 3.5) for (let k = 0; k < n; k++) w += rect(x + 2 + k * 4, y, 2, 1.5)
      add(out, 'wall', w)
      // Bank mit Säulen
      add(out, 'arch', rect(22, H * 0.84 - 14, 22, 14) + rect(21, H * 0.84 - 16, 24, 2))
      add(out, 'wall', rect(24, H * 0.84 - 12, 2, 12) + rect(29, H * 0.84 - 12, 2, 12) + rect(34, H * 0.84 - 12, 2, 12) + rect(39, H * 0.84 - 12, 2, 12))
      add(out, 'glow', rect(28, H * 0.84 - 15.6, 10, 1.4))
      // Wegweiser über der Straße
      add(out, 'ink', `M48 ${f(H * 0.84)} V${f(H * 0.84 - 22)} M60 ${f(H * 0.84)} V${f(H * 0.84 - 22)} M48 ${f(H * 0.84 - 21)} H60`)
      add(out, 'arch', rect(49, H * 0.84 - 20, 10, 6))
      add(out, 'snow', `M53.5 ${f(H * 0.84 - 15)} V${f(H * 0.84 - 18)} H52.5 L54 ${f(H * 0.84 - 19.5)} L55.5 ${f(H * 0.84 - 18)} H54.5 V${f(H * 0.84 - 15)} Z`)
      ground(0.84)
      break
    }
    case 'sommer': {
      hills2(0.72, 'sanft', 0.44, [50, 70], [-8, 6])
      let cl = ''
      for (const [x, y, rr] of [
        [29, 0.4, 4.5],
        [35, 0.32, 6.5],
        [43, 0.33, 6],
        [49, 0.4, 4.5],
        [39, 0.42, 5],
      ])
        cl += circle(x, H * y, rr)
      add(out, 'halo', cl)
      add(out, 'sun', circle(70, H * 0.22, 4))
      add(out, 'ink', `M12 ${f(H * 0.84)} V${f(H * 0.84 - 14)}`)
      add(out, 'inkfill', `M2 ${f(H * 0.84 - 13)} Q2 ${f(H * 0.84 - 26)} 12 ${f(H * 0.84 - 26)} Q22 ${f(H * 0.84 - 26)} 22 ${f(H * 0.84 - 13)} Q12 ${f(H * 0.84 - 10)} 2 ${f(H * 0.84 - 13)} Z`)
      // Melonen auf dem Wagen
      add(out, 'ink', `M50 ${f(H * 0.84 - 4)} H72 M52 ${f(H * 0.84 - 1.5)} m-1.5 0 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 M70 ${f(H * 0.84 - 1.5)} m-1.5 0 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0`)
      add(out, 'inkfill', circle(54, H * 0.84 - 7, 3) + circle(60, H * 0.84 - 7, 3) + circle(66, H * 0.84 - 7, 3) + circle(57, H * 0.84 - 12, 3) + circle(63, H * 0.84 - 12, 3))
      add(out, 'accent', `M57 ${f(H * 0.84 - 15)} a3 3 0 0 0 6 0 Z`)
      ground(0.84)
      break
    }
    case 'schuljahr': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'arch', rect(24, H * 0.84 - 10, 40, 10) + rect(36, H * 0.84 - 16, 16, 16) + rect(41, H * 0.84 - 20, 6, 4))
      add(out, 'ink', `M44 ${f(H * 0.84 - 20)} V${f(H * 0.84 - 27)}`)
      add(out, 'accent', circle(44, H * 0.84 - 28, 1.3))
      let w = ''
      for (let y = H * 0.84 - 14; y < H * 0.84 - 2; y += 3) for (let x = 38; x < 50; x += 3) w += rect(x, y, 1.4, 1.5)
      for (let x = 26; x < 62; x += 3) if (x < 36 || x > 51) w += rect(x, H * 0.84 - 7, 1.4, 1.5)
      add(out, 'wall', w)
      // Zedern: schmale Kegel mit gezackten Etagen
      let t = ''
      for (const [x, h] of [
        [8, 24],
        [17, 17],
        [76, 20],
      ]) {
        const y = H * 0.84 - 1
        const left: string[] = []
        const right: string[] = []
        for (let i = 1; i <= 4; i++) {
          const ty = y - h + (h * i) / 4
          const tw = (h * 0.3 * i) / 4
          left.push(`L${f(x - tw)} ${f(ty)}`, `L${f(x - tw * 0.5)} ${f(ty - 0.8)}`)
          right.unshift(`L${f(x + tw * 0.5)} ${f(ty - 0.8)}`, `L${f(x + tw)} ${f(ty)}`)
        }
        left.pop()
        right.shift()
        t += `M${f(x)} ${f(y - h)} ${left.join(' ')} ${right.join(' ')} Z`
      }
      add(out, 'inkfill', t)
      ground(0.84)
      break
    }
    case 'sportfest': {
      hills2(0.7, 'sanft', 0.44, [50, 70], [-8, 6])
      add(out, 'arch', `M4 ${f(H * 0.84)} V${f(H * 0.84 - 4)} L8 ${f(H * 0.84 - 12)} H50 L54 ${f(H * 0.84 - 4)} V${f(H * 0.84)} Z`)
      add(out, 'roof', rect(3, H * 0.84 - 19, 52, 2))
      add(out, 'ink', `M6 ${f(H * 0.84 - 12)} V${f(H * 0.84 - 18)} M29 ${f(H * 0.84 - 12)} V${f(H * 0.84 - 18)} M52 ${f(H * 0.84 - 12)} V${f(H * 0.84 - 18)} M62 ${f(H * 0.84)} V${f(H * 0.84 - 22)} M68 ${f(H * 0.84)} V${f(H * 0.84 - 20)}`)
      let dots = ''
      let reds = ''
      for (let x = 9; x < 50; x += 3) {
        dots += circle(x, H * 0.84 - 9, 1)
        if (x % 2) reds += circle(x + 1, H * 0.84 - 6, 1)
        else dots += circle(x + 1, H * 0.84 - 6, 1)
      }
      add(out, 'inkfill', dots)
      add(out, 'accent', reds + `M62 ${f(H * 0.84 - 22)} h6 v4 h-6 Z`)
      add(out, 'glow', `M68 ${f(H * 0.84 - 20)} h6 v4 h-6 Z`)
      ground(0.84)
      add(out, 'roof', rect(0, H * 0.88, 92, H * 0.08))
      break
    }
    case 'herbstberge': {
      hills2(0.66, 'sanft', 0.24, [40, 62], [-8, 4])
      let red = ''
      let gold = ''
      for (const [x, y, k] of [
        [10, 0.52, 0],
        [14, 0.55, 1],
        [30, 0.44, 0],
        [34, 0.46, 0],
        [46, 0.5, 1],
        [52, 0.42, 0],
        [56, 0.45, 1],
        [70, 0.5, 0],
        [74, 0.52, 0],
      ]) {
        const d = circle(x, H * y, 2)
        if (k) gold += d
        else red += d
      }
      add(out, 'accent', red)
      ground(0.7, true)
      add(out, 'roof', rect(30, H * 0.68, 22, 1.5))
      add(out, 'ink', `M84 ${f(H * 0.84)} V${f(H * 0.84 - 10)}`)
      for (let k = 0; k < 14; k++) gold += circle(84 + Math.cos(k * 2.4) * 3.6 * Math.sqrt((k + 1) / 14), H * 0.84 - 15 + Math.sin(k * 2.4) * 6 * Math.sqrt((k + 1) / 14), 1.8)
      add(out, 'glow', gold)
      break
    }
    case 'jahresende': {
      hills2(0.7, 'sanft', 0.4, [50, 70], [-8, 6])
      add(out, 'arch', rect(26, H * 0.84 - 18, 34, 18))
      add(out, 'arch', rect(33, H * 0.84 - 15, 20, 15))
      add(out, 'accent', rect(33, H * 0.84 - 15, 3, 13) + rect(50, H * 0.84 - 15, 3, 13) + rect(32, H * 0.84 - 19, 22, 2.4))
      add(out, 'halo', `M38 ${f(H * 0.84 - 15)} L41 ${f(H * 0.84 - 4)} H45 L48 ${f(H * 0.84 - 15)} Z`)
      add(out, 'glow', rect(28, H * 0.84 - 15, 3, 3) + rect(28, H * 0.84 - 9, 3, 3) + rect(55, H * 0.84 - 15, 3, 3) + rect(55, H * 0.84 - 9, 3, 3))
      add(out, 'ink', `M12 ${f(H * 0.84)} V${f(H * 0.84 - 24)} M12 ${f(H * 0.84 - 12)} L6 ${f(H * 0.84 - 20)} M12 ${f(H * 0.84 - 16)} L18 ${f(H * 0.84 - 24)} M76 ${f(H * 0.84)} V${f(H * 0.84 - 20)} M76 ${f(H * 0.84 - 10)} L82 ${f(H * 0.84 - 18)}`)
      add(out, 'inkfill', circle(16, H * 0.84 - 21, 2.2) + circle(80, H * 0.84 - 16, 2))
      ground(0.84)
      break
    }
    default:
      if (isHsk6Scene(kind)) miniHsk6(kind, { out, W, H, hills2, ground })
      else if (isHsk5Scene(kind)) miniHsk5(kind, { out, W, H, hills2, ground })
      else miniHsk4(kind as Hsk4Scene, { out, W, H, hills2, ground })
  }
  return out
}
