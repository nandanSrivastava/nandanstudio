import { BLACK_ART, findDesign, MIN_LINE_MM, Theme } from "./designs";
import { CardFont, findFont, NAME_FONTS, TEXT_FONTS } from "./fonts";
import { CardForm, formatDate, isUntouched, Person, SAMPLE } from "./model";
import { at, circle, Ctx, ganesh, petal } from "./motifs";

export const MM = 25.4;
const PT_PER_MM = 72 / MM;
/** Hindi matras fill in below this size on an ordinary press. */
export const MIN_READABLE_PT = 7;

/** Nothing is ever set smaller than this; longer text is refused instead. */
const MIN_PRINT_PT = 5;

export interface Layer { name: string; draw: (ctx: Ctx) => void }
export interface Card {
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  /** One ink: the file must be solid black on white. */
  singleInk: boolean;
  layers: Layer[];
  /** Size of the smallest writing on the card. */
  smallestPt: number;
  /** False when the writing is too long for this card even at the smallest size. */
  fits: boolean;
}

interface Style { font: CardFont; bold?: boolean; size: number; color: string; lh?: number }

/** A piece of the column. Sizes inside are multiples of the base size `s` (mm). */
interface Block {
  layer: string;
  gap: number;
  height: (s: number, w: number) => number;
  draw: (ctx: Ctx, x: number, y: number, w: number, s: number) => void;
}

// Text is measured and drawn at 100px and scaled, so preview and 300 DPI export break lines alike.
const REF = 100;
let ruler: Ctx | null = null;
const getRuler = () => (ruler ??= document.createElement("canvas").getContext("2d")!);
const fontString = (st: Style) => `${st.bold ? st.font.bold : st.font.weight} ${REF}px ${st.font.family}`;

function textWidth(text: string, st: Style, s: number): number {
  const ctx = getRuler();
  ctx.font = fontString(st);
  ctx.textRendering = "geometricPrecision";
  return (ctx.measureText(text).width * st.size * s) / REF;
}

function drawText(ctx: Ctx, text: string, x: number, mid: number, st: Style, s: number, align: CanvasTextAlign, squeeze = 1) {
  const size = st.size * s * squeeze;
  ctx.save();
  // The visual middle of Devanagari, headline included, is about 0.3em above the baseline.
  ctx.translate(x, mid + size * 0.3);
  ctx.scale(size / REF, size / REF);
  ctx.font = fontString(st);
  // Without this Chrome snaps letters to whole pixels and Hindi words come apart.
  ctx.textRendering = "geometricPrecision";
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = st.color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function greedy(words: string[], widths: number[], space: number, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  let used = 0;
  words.forEach((word, i) => {
    if (line && used + space + widths[i] > max) {
      lines.push(line);
      line = word;
      used = widths[i];
    } else {
      used += (line ? space : 0) + widths[i];
      line = line ? `${line} ${word}` : word;
    }
  });
  if (line) lines.push(line);
  return lines;
}

/** Wraps, then narrows the measure while the line count holds, so no single word is left hanging. */
function wrap(text: string, st: Style, s: number, w: number): string[] {
  return text.split("\n").flatMap((para) => {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const widths = words.map((x) => textWidth(x, st, s));
    const space = textWidth(" ", st, s);
    const best = greedy(words, widths, space, w);
    if (best.length === 1) return best;
    let lo = Math.max(w / 2, ...widths);
    let hi = w;
    for (let i = 0; i < 7 && lo < hi; i++) {
      const mid = (lo + hi) / 2;
      if (greedy(words, widths, space, mid).length > best.length) lo = mid;
      else hi = mid;
    }
    return greedy(words, widths, space, hi);
  });
}

function paragraph(layer: string, text: string, st: Style, gap: number, measure = 1): Block {
  const lh = st.lh ?? 1.36;
  return {
    layer,
    gap,
    height: (s, w) => wrap(text, st, s, w * measure).length * lh * st.size * s,
    draw(ctx, x, y, w, s) {
      wrap(text, st, s, w * measure).forEach((line, i) => {
        // A single word wider than the card is squeezed rather than cut off.
        const squeeze = Math.min(1, w / textWidth(line, st, s));
        drawText(ctx, line, x + w / 2, y + (i + 0.5) * lh * st.size * s, st, s, "center", squeeze);
      });
    },
  };
}

/** One line that shrinks to the width; names should never break in two. */
function oneLine(layer: string, text: string, st: Style, gap: number): Block {
  const lh = st.lh ?? 1.36;
  const squeeze = (s: number, w: number) => Math.min(1, w / textWidth(text, st, s));
  return {
    layer,
    gap,
    height: (s, w) => lh * st.size * s * squeeze(s, w),
    draw(ctx, x, y, w, s) {
      const q = squeeze(s, w);
      drawText(ctx, text, x + w / 2, y + (lh * st.size * s * q) / 2, st, s, "center", q);
    },
  };
}

const stackHeight = (blocks: Block[], s: number, w: number, spread = 1) =>
  blocks.reduce((sum, b, i) => sum + (i ? b.gap * s * spread : 0) + b.height(s, w), 0);

/** Side-by-side columns whose rows line up, even when one name had to shrink. */
function columns(layer: string, cols: Block[][], gap: number): Block {
  const gutter = 1.6;
  const colW = (s: number, w: number) => (w - gutter * s * (cols.length - 1)) / cols.length;
  const rows = Array.from({ length: Math.max(...cols.map((c) => c.length)) }, (_, j) => j);
  const rowH = (j: number, s: number, cw: number) => Math.max(...cols.map((c) => c[j]?.height(s, cw) ?? 0));
  const rowGap = (j: number, s: number) => (j ? Math.max(...cols.map((c) => c[j]?.gap ?? 0)) * s : 0);
  return {
    layer,
    gap,
    height: (s, w) => rows.reduce((sum, j) => sum + rowGap(j, s) + rowH(j, s, colW(s, w)), 0),
    draw(ctx, x, y, w, s) {
      const cw = colW(s, w);
      let cy = y;
      for (const j of rows) {
        cy += rowGap(j, s);
        cols.forEach((c, i) => c[j]?.draw(ctx, x + i * (cw + gutter * s), cy, cw, s));
        cy += rowH(j, s, cw);
      }
    },
  };
}

function divider(t: Theme, single: boolean, gap: number): Block {
  return {
    layer: "Divider",
    gap,
    height: (s) => 0.9 * s,
    draw(ctx, x, y, w, s) {
      const cx = x + w / 2;
      const cy = y + 0.45 * s;
      const half = Math.min(w * 0.34, 9 * s);
      ctx.fillStyle = t.accent;
      for (const d of [-1, 1]) {
        // A tapering line fades to nothing on a screen, so one-ink cards get an even one.
        const near = single ? MIN_LINE_MM / 2 : 0.07 * s;
        const far = single ? near : 0;
        ctx.beginPath();
        ctx.moveTo(cx + d * 1.3 * s, cy - near);
        ctx.lineTo(cx + d * half, cy - far);
        ctx.lineTo(cx + d * half, cy + far);
        ctx.lineTo(cx + d * 1.3 * s, cy + near);
        ctx.fill();
        circle(ctx, cx + d * 1.15 * s, cy, (single ? 0.17 : 0.13) * s);
        ctx.fill();
      }
      for (let i = 0; i < 4; i++) {
        at(ctx, cx, cy, (i * Math.PI) / 2, 1, () => {
          petal(ctx, 0.75 * s, 0.5 * s);
          ctx.fill();
        });
      }
    },
  };
}

function eventTable(rows: string[][], t: Theme, font: CardFont, gap: number): Block {
  const head: Style = { font, bold: true, size: 1.12, color: t.name };
  const cell: Style = { font, size: 1, color: t.ink };
  const styles = [head, cell, cell];
  const used = [0, 1, 2].filter((c) => rows.some((r) => r[c]));
  const space = 1.3;
  const widths = (s: number) => used.map((c) => Math.max(...rows.map((r) => textWidth(r[c], styles[c], s))));
  const total = (s: number) => widths(s).reduce((a, b) => a + b, 0) + space * s * (used.length - 1);
  const stacked = (s: number, w: number) => total(s) > w;
  const lineH = 1.45;
  const second = (r: string[]) => [r[1], r[2]].filter(Boolean).join(", ");
  const stackedRow = (r: string[]) => (r[0] ? 1.6 : 0) + (second(r) ? 1.45 : 0) + 0.25;
  return {
    layer: "Events",
    gap,
    height: (s, w) => (stacked(s, w) ? rows.reduce((a, r) => a + stackedRow(r), -0.25) * s : rows.length * lineH * s),
    draw(ctx, x, y, w, s) {
      if (stacked(s, w)) {
        let cy = y;
        for (const r of rows) {
          let yy = cy;
          if (r[0]) {
            drawText(ctx, r[0], x + w / 2, yy + 0.8 * s, head, s, "center", Math.min(1, w / textWidth(r[0], head, s)));
            yy += 1.6 * s;
          }
          const line = second(r);
          if (line) drawText(ctx, line, x + w / 2, yy + 0.72 * s, cell, s, "center", Math.min(1, w / textWidth(line, cell, s)));
          cy += stackedRow(r) * s;
        }
        return;
      }
      const ws = widths(s);
      const left = x + (w - total(s)) / 2;
      rows.forEach((r, i) => {
        let cx = left;
        used.forEach((c, k) => {
          drawText(ctx, r[c], cx, y + (i + 0.5) * lineH * s, styles[c], s, "left");
          cx += ws[k] + space * s;
        });
      });
    },
  };
}

function personBlocks(p: Person, side: "groom" | "bride", t: Theme, nameFont: CardFont, textFont: CardFont): Block[] {
  const layer = side === "groom" ? "Groom" : "Bride";
  const body: Style = { font: textFont, size: 1, color: t.ink };
  const out: Block[] = [];
  const name = [p.prefix, p.name].map((x) => x.trim()).filter(Boolean).join(" ");
  if (p.name.trim()) out.push(oneLine(`${layer} name`, name, { font: nameFont, size: 2.7, color: t.name, lh: 1.32 }, 0));
  const child = side === "groom" ? "सुपुत्र" : "सुपुत्री";
  const grandchild = side === "groom" ? "सुपौत्र" : "सुपौत्री";
  if (p.parents.trim()) out.push(paragraph(`${layer} family`, `${child} : ${p.parents.trim()}`, body, 0.05));
  if (p.grandparents.trim()) out.push(paragraph(`${layer} family`, `${grandchild} : ${p.grandparents.trim()}`, body, 0));
  if (p.address.trim()) out.push(paragraph(`${layer} family`, p.address.trim(), body, 0));
  return out;
}

function buildBlocks(f: CardForm, t: Theme, wide: boolean, single: boolean): Block[] {
  const nameFont = findFont(NAME_FONTS, f.nameFont);
  const textFont = findFont(TEXT_FONTS, f.textFont);
  const body: Style = { font: textFont, size: 1, color: t.ink };
  const strong: Style = { font: textFont, bold: true, size: 1.05, color: t.name };
  const blocks: Block[] = [];

  if (f.showGanesh) {
    const tall = wide ? 4.4 : 5.8;
    blocks.push({
      layer: "Ganesh",
      gap: 0,
      height: (s) => tall * s,
      draw: (ctx, x, y, w, s) => ganesh(ctx, x + w / 2, y, tall * s, t.name, t.panel, t.accent === t.name ? t.panel : t.accent, single ? t.panel : "#ffffff", single ? MIN_LINE_MM : 0),
    });
  }
  if (f.mantra.trim()) blocks.push(paragraph("Mantra", f.mantra, strong, 0.35));
  if (f.shlok.trim()) blocks.push(paragraph("Shlok", f.shlok, { ...body, size: 0.9, lh: 1.36 }, 0.2));
  if (f.message.trim()) blocks.push(paragraph("Invitation", f.message, body, 0.7, wide ? 0.85 : 1));

  const pair = (["groom", "bride"] as const).map((side) => personBlocks(f[side], side, t, nameFont, textFont));
  if (f.side === "bride") pair.reverse();
  const people = pair.filter((b) => b.length);
  const sang: Style = { font: nameFont, size: 1.5, color: t.accent, lh: 1.4 };
  if (wide && people.length === 2) {
    blocks.push(columns("Couple", people, 0.7));
  } else {
    people.forEach((b, i) => {
      if (i) blocks.push(oneLine("Sang", "संग", sang, 0.15));
      b.forEach((x, j) => blocks.push(j ? x : { ...x, gap: i ? 0.1 : 0.7 }));
    });
  }

  const rows = f.events
    .map((e) => [e.name.trim(), formatDate(e.date), e.time.trim()])
    .filter((r) => r[1] || r[2]);
  if (rows.length) blocks.push(divider(t, single, 0.7), eventTable(rows, t, textFont, 0.5));
  if (f.venue.trim()) blocks.push(paragraph("Venue", `विवाह स्थल : ${f.venue.trim()}`, strong, 0.5));

  const foot: Block[][] = [];
  const small: Style = { ...body, size: 0.92, lh: 1.34 };
  if (f.hosts.trim()) foot.push([paragraph("Hosts", "दर्शनाभिलाषी", strong, 0), paragraph("Hosts", f.hosts, small, 0)]);
  if (f.welcomers.trim()) foot.push([paragraph("Hosts", "स्वागताकांक्षी", strong, 0), paragraph("Hosts", f.welcomers, small, 0)]);
  if (foot.length) blocks.push(divider(t, single, 0.6), columns("Hosts", foot, 0.4));
  if (f.phone.trim()) blocks.push(oneLine("Phone", `मो० : ${f.phone.trim()}`, { ...strong, size: 1 }, 0.4));
  return blocks;
}

/** `forFile` swaps the preview ink and paper of a one-ink card for black on white. */
export function buildCard(form: CardForm, bleedMm: number, forFile = false): Card {
  const f = isUntouched(form) ? { ...form, ...SAMPLE } : form;
  const w = form.widthIn * MM;
  const h = form.heightIn * MM;
  const design = findDesign(form.design);
  const singleInk = design.print === "single";
  const theme = singleInk && forFile ? BLACK_ART : design.themes[form.theme] ?? design.themes[0];
  const box = design.content(w, h);
  const blocks = buildBlocks(f, theme, w / h > 1.15, singleInk);

  // Largest base size whose column still fits the box.
  const floor = MIN_PRINT_PT / (0.9 * PT_PER_MM);
  let lo = floor;
  let hi = Math.max(floor, Math.min(box.w, box.h) * 0.062);
  if (stackHeight(blocks, hi, box.w) <= box.h) lo = hi;
  for (let i = 0; i < 18 && hi - lo > 0.005; i++) {
    const mid = (lo + hi) / 2;
    if (stackHeight(blocks, mid, box.w) <= box.h) lo = mid;
    else hi = mid;
  }
  const s = lo;
  const natural = stackHeight(blocks, s, box.w);

  // Share spare height between the gaps, up to a limit, then centre what is left.
  const gaps = blocks.reduce((a, b, i) => a + (i ? b.gap * s : 0), 0);
  const spread = gaps > 0 ? Math.max(1, Math.min(2.4, 1 + (box.h - natural) / gaps)) : 1;
  let y = box.y + Math.max(0, (box.h - stackHeight(blocks, s, box.w, spread)) / 2);

  const layers: Layer[] = [...design.layers(w, h, bleedMm, theme)];
  blocks.forEach((b, i) => {
    if (i) y += b.gap * s * spread;
    const top = y;
    y += b.height(s, box.w);
    const draw = (ctx: Ctx) => b.draw(ctx, box.x, top, box.w, s);
    const last = layers[layers.length - 1];
    // Neighbouring pieces of one subject share a layer, so they move together in Photoshop.
    if (last.name === b.layer) {
      const before = last.draw;
      layers[layers.length - 1] = { name: last.name, draw: (ctx) => { before(ctx); draw(ctx); } };
    } else {
      layers.push({ name: b.layer, draw });
    }
  });

  return {
    widthMm: w,
    heightMm: h,
    bleedMm,
    singleInk,
    layers,
    smallestPt: s * 0.9 * PT_PER_MM,
    fits: natural <= box.h + 0.01,
  };
}

/** Draws layers on a canvas whose origin is the outer (bleed) corner. */
export function paint(ctx: Ctx, card: Card, pxPerMm: number, layers: Layer[]) {
  for (const layer of layers) {
    ctx.save();
    ctx.scale(pxPerMm, pxPerMm);
    ctx.translate(card.bleedMm, card.bleedMm);
    layer.draw(ctx);
    ctx.restore();
  }
}
