// Die Tasten unten beim Aufgabenwechsel (Lektion, Töne und Pinyin üben, Geschichte) und das Bewertungsfenster
// (components/FeedbackSheet.svelte), das aus der Taste wächst und sich beim „Weiter“ wieder in sie zurückzieht.
//
// Was mit den Tasten geschieht, hängt davon ab, was die nächste Aufgabe an derselben Stelle hat (planDock):
//   - Tasten: Die alten werden zu den neuen. Gleich viele behalten ihren Platz und wechseln nur Farbe und Beschriftung
//     (Weiter → Prüfen); eine wird zu mehreren, indem sich alle aus ihr heraus teilen (Weiter → Sprechen, Töne), mehrere
//     zu einer, indem sie aus ihrer Fläche zusammenläuft.
//   - keine: Die Taste geht mit dem, wozu sie gehört, mit der Aufgabe nach links (Auswahl in der Mitte, Paare).
//   - vorher keine: Die neuen Tasten kommen mit der Aufgabe herein.
//
// Bewegt werden nur transform und opacity (wie im Fenster-Morph, lib/morph.ts): Formen werden ungleichmäßig skaliert,
// ihre Ecken je Bild gegen die Verzerrung gerechnet; Farbwechsel sind eine Haut in der alten Farbe, die verblasst.
// Die Übergänge melden sich hier an (taskOut, taskIn, FeedbackSheet); entschieden wird im nächsten Bild vor dem Zeichnen,
// wenn alle bekannt sind.
import { cornerRadius, morphAt, morphStart, type Box } from "../morph";
import {
  CALM,
  EXIT_MORPH,
  EXIT_MS,
  FADE_MS,
  cssEase,
  exitEase,
  still,
  type Spring,
} from "../motion";

/** so lange (ms) bleibt ein gehendes Bewertungsfenster im Baum */
export const SHEET_OUT_MS = EXIT_MORPH.ms + 20;
/** neue Aufgabe kommt so viel später als die alte geht (lib/lesson/task-slide.ts) */
const IN_DELAY = 120;
/** Kurve des Hinausgleitens (wie lib/lesson/task-slide.ts OUT_EASE) */
const OUT_EASE = "cubic-bezier(0.4, 0, 0.9, 0.5)";
/** so lange (ms) gleitet eine Taste, die keine Nachfolgerin hat, mit der Aufgabe hinaus (etwas länger als die Aufgabe, damit man sie gehen sieht) */
const LEAVE_MS = 260;
/** ab diesem Anteil des Zurückziehens beginnen die Tasten, sich zu verwandeln: gleich viele früh, Teilen erst, wenn das Fenster fast in der Taste ist */
const MORPH_AT = { same: 0.3, split: 0.5 };
/** so lange blendet der Inhalt des Fensters beim Zurückziehen aus (ms) */
const CONTENT_OUT_MS = 90;

export type DockPlan = "none" | "morph" | "leave" | "arrive";

/** was mit den Tasten unten geschieht: `o` alte, `n` neue an derselben Stelle */
export function planDock(o: number, n: number): DockPlan {
  if (!o && !n) return "none";
  if (!n) return "leave";
  if (!o) return "arrive";
  return "morph";
}

/** aus welcher alten Taste die neue Nummer `j` wächst; -1: aus der Fläche aller alten (mehrere werden zu einer) */
export function sourceOf(j: number, o: number, n: number): number {
  if (o === n) return j;
  if (o === 1) return 0;
  if (n === 1) return -1;
  return Math.min(o - 1, Math.round((j * (o - 1)) / (n - 1)));
}

/**
 * Ecken einer ungleichmäßig skalierten Fläche als border-radius (oben links, oben rechts, unten rechts, unten links):
 * je Ecke r/sx waagerecht und r/sy senkrecht, damit sie nach der Skalierung rund aussieht
 */
export function radii(
  r: readonly [number, number, number, number],
  sx: number,
  sy: number,
): string {
  const f = (v: number) => Math.round(v * 100) / 100;
  return `${r.map((v) => `${f(v / sx)}px`).join(" ")} / ${r.map((v) => `${f(v / sy)}px`).join(" ")}`;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const round2 = (v: number) => Math.round(v * 100) / 100;
/** weicher Übergang 0 → 1 für t in [0, 1] (außerhalb festgehalten) */
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

interface Pending {
  sheet?: HTMLElement;
  oldPage?: HTMLElement;
  newPage?: HTMLElement;
}
let pend: Pending | null = null;

function schedule(): Pending {
  if (!pend) {
    pend = {};
    requestAnimationFrame(resolve);
  }
  return pend;
}

/** das Bewertungsfenster geht (FeedbackSheet, out:) */
export function noteSheetOut(el: HTMLElement) {
  schedule().sheet = el;
}
/** die alte Aufgabe geht (taskOut) */
export function notePageOut(el: HTMLElement) {
  schedule().oldPage = el;
}
/** die neue Aufgabe kommt (taskIn): Ihre Tasten bleiben unsichtbar, bis entschieden ist, wie sie kommen */
export function notePageIn(el: HTMLElement) {
  for (const b of dockButtons(el)) b.style.opacity = "0";
  schedule().newPage = el;
}

/** Aussehen einer Taste, festgehalten, bevor etwas sie versteckt (getComputedStyle ist live) */
interface Look {
  el: HTMLElement;
  box: Box;
  /** Grund und Rand, wie sie auf dem Seitengrund erscheinen (Deckkraft eingerechnet), damit die Abbilder deckend sind */
  bg: string;
  border: string;
  opacity: number;
  radius: number;
}

function pageBg(): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--bg")
      .trim() || "white"
  );
}

function look(b: HTMLElement): Look {
  const c = getComputedStyle(b);
  const r = b.getBoundingClientRect();
  const o = parseFloat(c.opacity);
  const mix = (col: string) =>
    o >= 1
      ? col
      : `color-mix(in srgb, ${col} ${Math.round(o * 100)}%, ${pageBg()})`;
  return {
    el: b,
    box: { left: r.left, top: r.top, width: r.width, height: r.height },
    bg: mix(c.backgroundColor),
    border: mix(c.borderColor),
    opacity: o,
    radius: cornerRadius(c.borderTopLeftRadius, r.width, r.height),
  };
}

/** zuletzt gedrückte Taste unten: Aus ihr wächst das Bewertungsfenster */
let pressed: (Look & { at: number }) | null = null;
if (typeof document !== "undefined") {
  const note = (e: Event) => {
    const b = (e.target as Element | null)?.closest?.<HTMLElement>(
      ".dock .btn",
    );
    if (b && !(b as HTMLButtonElement).disabled)
      pressed = { ...look(b), at: performance.now() };
  };
  document.addEventListener("pointerdown", note, true);
  document.addEventListener("click", note, true);
}

function visible(b: HTMLElement): boolean {
  return b.offsetWidth > 0 && getComputedStyle(b).visibility !== "hidden";
}
function dockButtons(root: Element): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(".dock .btn")].filter(visible);
}
/** Tasten in der untersten Reihe des Bewertungsfensters */
function sheetButtons(sheet: HTMLElement): HTMLElement[] {
  const r = sheet.getBoundingClientRect();
  return [...sheet.querySelectorAll<HTMLElement>(".btn")].filter((b) => {
    const q = b.getBoundingClientRect();
    return (
      visible(b) && q.width >= 80 && q.height >= 44 && q.bottom > r.bottom - 100
    );
  });
}
const distance = (w: number) => Math.round(Math.min(w / 2, 240));
const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};
const union = (bs: Box[]): Box => {
  const l = Math.min(...bs.map((b) => b.left));
  const t = Math.min(...bs.map((b) => b.top));
  const r = Math.max(...bs.map((b) => b.left + b.width));
  const btm = Math.max(...bs.map((b) => b.top + b.height));
  return { left: l, top: t, width: r - l, height: btm - t };
};
function cornersOf(
  el: HTMLElement,
  w: number,
  h: number,
): [number, number, number, number] {
  const c = getComputedStyle(el);
  const [a, b, d, e] = [
    c.borderTopLeftRadius,
    c.borderTopRightRadius,
    c.borderBottomRightRadius,
    c.borderBottomLeftRadius,
  ].map((v) => cornerRadius(v, w, h));
  return [a, b, d, e];
}

/**
 * Das Fenster zwischen Taste (p = 0) und Fenster (p = 1), Bild für Bild nach der Feder: Form (transform, Ecken), Haut in
 * der Farbe der Taste, Inhalt, der die Verzerrung aufhebt. `out`: von Fenster zu Taste.
 */
function sheetMorph(
  sheet: HTMLElement,
  btn: Look,
  spring: Spring,
  out: boolean,
  slide = 0,
) {
  const win = boxOf(sheet);
  const own = cornersOf(sheet, win.width, win.height);
  const start = morphStart(btn.box, win, btn.radius, own[0]);
  const skin = document.createElement("span");
  skin.dataset.skin = "";
  Object.assign(skin.style, {
    position: "absolute",
    inset: "-1px",
    borderRadius: "inherit",
    background: btn.bg,
    pointerEvents: "none",
    zIndex: "1",
    // nach dem Kommen weg (fill backwards), nach dem Gehen bleibt das letzte Bild stehen (fill forwards)
    opacity: "0",
  });
  sheet.append(skin);
  const inner = sheet.querySelector<HTMLElement>(".fb-inner");
  const steps = Math.max(12, Math.round(spring.ms / 16));
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const e = spring.ease(i / steps);
    const p = out ? 1 - e : e;
    const f = morphAt(p, start, 1);
    const r = own.map((v) => lerp(btn.radius, v, p));
    // `slide`: zieht sich zurück und gleitet dabei mit der Aufgabe hinaus (die Taste hat keine Nachfolgerin)
    const u = slide ? Math.min(1, (i / steps) * (spring.ms / LEAVE_MS)) : 0;
    return {
      ...f,
      x: f.x - slide * exitEase(u),
      radius: radii([r[0], r[1], r[2], r[3]], f.sx, f.sy),
      fade: Math.min(1, p / 0.3) * (1 - u),
      // beim Zurückziehen ist der Inhalt fort, bevor das Fenster merklich schrumpft (sonst würde der Text mit kleiner)
      content: out
        ? round2(1 - smooth((i / steps) * (spring.ms / CONTENT_OUT_MS)))
        : f.content,
    };
  });
  const timing: KeyframeAnimationOptions = {
    duration: spring.ms,
    easing: "linear",
    fill: out ? "forwards" : "backwards",
  };
  sheet.animate(
    // die Haut gleicht der Taste genau, darum ist das Fenster von Anfang an deckend; beim Zurückziehen blendet es am Ende
    // aus, dann liegt schon das Abbild der Taste darüber, das sich weiter verwandeln kann
    frames.map((f) => ({
      transform: `translate(${f.x}px, ${f.y}px) scale(${f.sx}, ${f.sy})`,
      borderRadius: f.radius,
      opacity: out ? f.fade : 1,
    })),
    timing,
  );
  skin.animate(
    frames.map((f) => ({ opacity: f.skin })),
    timing,
  );
  inner?.animate(
    frames.map((f) => ({
      transform: `scale(${f.cx}, ${f.cy})`,
      opacity: f.content,
    })),
    timing,
  );
  if (!out) setTimeout(() => skin.remove(), spring.ms + 20);
}

/** wie das Bewertungsfenster erscheint (FeedbackSheet, in:): aus der Taste, die es geöffnet hat; null: von unten wie bisher */
export function sheetIn(node: HTMLElement): number | null {
  clearOut(node);
  const from = pressed;
  pressed = null;
  if (still() || !from || performance.now() - from.at > 900) return null;
  // so, wie die Taste jetzt aussieht (nach dem Prüfen oft schon gedämpft), sonst blitzte ihre alte Farbe auf
  sheetMorph(
    node,
    from.el.isConnected && visible(from.el) ? look(from.el) : from,
    CALM,
    false,
  );
  return CALM.ms;
}

/**
 * Kommt eine Antwort, während das alte Fenster noch geht (gleich nach „Weiter“), nimmt Svelte denselben Knoten wieder
 * auf, statt einen neuen zu bauen. Was das Zurückziehen hinterlassen hat, muss dann weg: Seine Bilder bleiben stehen
 * (fill forwards), sonst stünde das Fenster nach dem Kommen wieder klein und unsichtbar da, und die Taste darin bliebe
 * ausgeblendet. CSS-Animationen (das Häkchen) bleiben.
 */
export function clearOut(node: HTMLElement) {
  if (pend?.sheet === node) delete pend.sheet;
  for (const a of node.getAnimations?.({ subtree: true }) ?? [])
    if (!("animationName" in a) && !("transitionProperty" in a)) a.cancel();
  node.querySelectorAll(":scope > [data-skin]").forEach((s) => s.remove());
  node
    .querySelectorAll<HTMLElement>(".btn")
    .forEach((b) => (b.style.opacity = ""));
}

function resolve() {
  const p = pend;
  pend = null;
  if (!p) return;
  const { sheet, oldPage, newPage } = p;
  const newBtns = newPage ? dockButtons(newPage) : [];
  // Aussehen festhalten, bevor etwas versteckt wird
  const olds = (
    sheet ? sheetButtons(sheet) : oldPage ? dockButtons(oldPage) : []
  ).map(look);
  const news = newBtns.map((b) => {
    b.style.opacity = "";
    const l = look(b);
    b.style.opacity = "0";
    return l;
  });
  // hinter dem Fenster liegen noch die Tasten der alten Aufgabe (etwa „Prüfen“): Sie gehen nicht mehr sichtbar
  if (sheet && oldPage)
    oldPage
      .querySelectorAll<HTMLElement>(".dock")
      .forEach((el) => (el.style.visibility = "hidden"));
  const reveal = () => newBtns.forEach((b) => (b.style.opacity = ""));
  const d = distance(
    Math.min(
      (oldPage ?? newPage ?? sheet)?.offsetWidth ?? innerWidth,
      innerWidth,
    ),
  );
  const layer = document.body;

  const plan = planDock(olds.length, news.length);
  if (still()) {
    sheet?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: FADE_MS,
      fill: "forwards",
    });
    if (!sheet)
      oldPage
        ?.querySelectorAll<HTMLElement>(".dock")
        .forEach((el) => (el.style.visibility = "hidden"));
    reveal();
    newBtns.forEach((b) =>
      b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS }),
    );
    return;
  }

  // 1. das Fenster zieht sich in seine Taste zurück; ein Abbild der Taste liegt darüber und übernimmt
  let at = 0;
  if (sheet) {
    if (olds.length) {
      // es zieht sich dorthin zurück, wo die Tasten danach stehen (bei gleicher Zahl fast dieselbe Stelle), sonst in die eigene
      const target = {
        ...olds[0],
        box: union((plan === "morph" ? news : olds).map((l) => l.box)),
      };
      olds.forEach((l) => (l.el.style.opacity = "0"));
      sheetMorph(sheet, target, EXIT_MORPH, true, plan === "leave" ? d : 0);
      at = Math.round(
        EXIT_MORPH.ms *
          (olds.length === news.length ? MORPH_AT.same : MORPH_AT.split),
      );
    } else {
      sheet.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: "translateY(24px)" },
        ],
        { duration: EXIT_MS, easing: OUT_EASE, fill: "forwards" },
      );
    }
  }

  // 2. die Tasten
  if (plan === "morph") {
    if (!sheet) olds.forEach((l) => (l.el.style.opacity = "0"));
    morphButtons(olds, news, at, reveal, layer);
  } else if (plan === "leave") {
    if (sheet) leaveButtons(olds, d, layer);
    else
      for (const el of oldPage?.querySelectorAll<HTMLElement>(".dock-inner") ??
        [])
        el.animate(
          [
            { translate: "0 0", opacity: 1 },
            { translate: `${-d}px 0`, opacity: 0 },
          ],
          { duration: EXIT_MS, easing: OUT_EASE, fill: "forwards" },
        );
  } else if (plan === "arrive") {
    reveal();
    for (const el of newPage?.querySelectorAll<HTMLElement>(".dock-inner") ??
      []) {
      const a = el.animate(
        [
          { transform: `translateX(${d}px)`, opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { transform: "none", opacity: 1 },
        ],
        {
          duration: CALM.ms,
          delay: IN_DELAY,
          easing: cssEase(CALM),
          fill: "both",
        },
      );
      a.finished.then(() => a.cancel()).catch(() => {});
    }
  }
}

/** Abbild einer Taste: Form in der Größe von `box` (ohne Beschriftung) */
function shape(
  box: Box,
  l: Pick<Look, "bg" | "border" | "radius">,
  layer: HTMLElement,
): HTMLElement {
  const g = document.createElement("div");
  Object.assign(g.style, {
    position: "fixed",
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    boxSizing: "border-box",
    border: `1px solid ${l.border}`,
    borderRadius: `${l.radius}px`,
    background: l.bg,
    transformOrigin: "0 0",
    zIndex: "60",
    pointerEvents: "none",
  });
  layer.append(g);
  return g;
}

/** Beschriftung einer Taste an ihrer Stelle, ohne eigenen Grund (eine Kopie der Taste) */
function caption(l: Look, layer: HTMLElement): HTMLElement {
  const c = l.el.cloneNode(true) as HTMLElement;
  c.removeAttribute("disabled");
  c.removeAttribute("id");
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = "";
  Object.assign(c.style, {
    position: "fixed",
    left: `${l.box.left}px`,
    top: `${l.box.top}px`,
    width: `${l.box.width}px`,
    height: `${l.box.height}px`,
    minHeight: "0",
    margin: "0",
    background: "transparent",
    borderColor: "transparent",
    boxShadow: "none",
    transition: "none",
    color: getComputedStyle(l.el).color,
    opacity: String(l.opacity),
    zIndex: "61",
    pointerEvents: "none",
  });
  layer.append(c);
  return c;
}

/**
 * Die alten Tasten werden zu den neuen: Jede neue wächst aus der alten an ihrer Stelle (sourceOf). Die Form hat schon
 * Größe und Farbe der neuen Taste und wird von der alten Lage her skaliert; darüber liegt eine Haut in der alten Farbe,
 * die verblasst. Die Beschriftung blendet über.
 */
function morphButtons(
  olds: Look[],
  news: Look[],
  delay: number,
  done: () => void,
  layer: HTMLElement,
) {
  const o = olds.length;
  const n = news.length;
  const spring = CALM;
  const steps = Math.max(12, Math.round(spring.ms / 16));
  const made: HTMLElement[] = [];
  // gleich viele: Die Beschriftung blendet an Ort und Stelle über. Teilen oder Zusammenlaufen: erst geht die alte, die
  // neuen erscheinen, wenn ihre Formen sich gelöst haben, und wachsen dabei leicht in ihre Größe
  const split = o !== n;
  const fadeOut = (ol: Look) => {
    const a = caption(ol, layer);
    a.animate(
      split
        ? [
            { opacity: ol.opacity, transform: "scale(1)" },
            { opacity: 0, transform: "scale(0.94)" },
          ]
        : [{ opacity: ol.opacity }, { opacity: 0 }],
      { duration: split ? 100 : 120, delay, easing: "ease-in", fill: "both" },
    );
    made.push(a);
  };
  const gone = new Set<number>();
  news.forEach((nl, j) => {
    const src = sourceOf(j, o, n);
    const ol = olds[Math.max(0, src)];
    const from = src >= 0 ? ol.box : union(olds.map((l) => l.box));
    const to = nl.box;
    const g = shape(to, nl, layer);
    const skin = document.createElement("span");
    Object.assign(skin.style, {
      position: "absolute",
      inset: "-1px",
      borderRadius: "inherit",
      background: ol.bg,
      pointerEvents: "none",
    });
    g.append(skin);
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const e = spring.ease(i / steps);
      const sx = lerp(from.width / to.width, 1, e);
      const sy = lerp(from.height / to.height, 1, e);
      const r = lerp(ol.radius, nl.radius, e);
      return {
        transform: `translate(${lerp(from.left - to.left, 0, e)}px, ${lerp(from.top - to.top, 0, e)}px) scale(${sx}, ${sy})`,
        borderRadius: radii([r, r, r, r], sx, sy),
      };
    });
    g.animate(frames, {
      duration: spring.ms,
      delay,
      easing: "linear",
      fill: "both",
    });
    skin.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: Math.round(spring.ms * 0.4),
      delay,
      easing: "ease-in-out",
      fill: "both",
    });
    made.push(g);
    // alte Beschriftung (je alte Taste einmal) blendet aus, die neue ein
    if (src >= 0 && !gone.has(src)) {
      gone.add(src);
      fadeOut(ol);
    }
    const b = caption(nl, layer);
    b.animate(
      split
        ? [
            { opacity: 0, transform: "scale(0.92)" },
            { opacity: nl.opacity, transform: "scale(1)" },
          ]
        : [{ opacity: 0 }, { opacity: nl.opacity }],
      {
        duration: split ? 220 : 200,
        delay: delay + (split ? Math.round(spring.ms * 0.35) : 100),
        easing: split ? cssEase(CALM) : "ease-out",
        fill: "both",
      },
    );
    made.push(b);
  });
  if (n === 1 && o > 1) olds.forEach(fadeOut);
  setTimeout(
    () => {
      done();
      made.forEach((el) => el.remove());
    },
    delay + spring.ms + 10,
  );
}

/** Abbild der alten Tasten: Das Fenster zieht sich in sie zurück, während sie mit der Aufgabe nach links hinausgehen */
function leaveButtons(olds: Look[], d: number, layer: HTMLElement) {
  const steps = Math.max(8, Math.round(LEAVE_MS / 16));
  const frames = Array.from({ length: steps + 1 }, (_, i) => ({
    transform: `translateX(${-d * exitEase(i / steps)}px)`,
    opacity: 1 - i / steps,
  }));
  for (const ol of olds) {
    for (const el of [shape(ol.box, ol, layer), caption(ol, layer)]) {
      el.animate(frames, {
        duration: LEAVE_MS,
        easing: "linear",
        fill: "both",
      });
      setTimeout(() => el.remove(), LEAVE_MS + 20);
    }
  }
}
