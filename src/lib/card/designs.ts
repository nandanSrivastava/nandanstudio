import type { DesignId, PrintMode } from "./model";
import { at, circle, Ctx, fish, leaf, lotus, marigold, petal, tileRect } from "./motifs";

export interface Theme {
  label: string;
  /** Card ground, and the colour used for the picker swatch. */
  ground: string;
  /** Colour behind the writing. */
  panel: string;
  ink: string;
  name: string;
  accent: string;
  second: string;
  third: string;
}

export interface Box { x: number; y: number; w: number; h: number }

export interface Design {
  id: DesignId;
  print: PrintMode;
  label: string;
  note: string;
  themes: Theme[];
  /** Area the writing may use, for a trimmed card of w × h mm. */
  content(w: number, h: number): Box;
  /** Named layers, back to front. Each may paint past the trim edge by `bleed` mm. */
  layers(w: number, h: number, bleed: number, t: Theme): { name: string; draw: (ctx: Ctx) => void }[];
}

/** Ornament size: 1 on a 5 inch wide card, following the shorter side. */
const unit = (w: number, h: number) => Math.min(w, h) / 127;

const ground = (w: number, h: number, b: number, color: string) => ({
  name: "Background",
  draw: (ctx: Ctx) => {
    ctx.fillStyle = color;
    // 1 mm over: a half-covered edge pixel would give the PSD an alpha channel old software misreads.
    ctx.fillRect(-b - 1, -b - 1, w + 2 * b + 2, h + 2 * b + 2);
  },
});

// ---------------------------------------------------------------- Mithila

const mithila: Design = {
  id: "mithila",
  print: "multi",
  label: "मिथिला",
  note: "मछली और कमल का बॉर्डर",
  themes: [
    { label: "लाल", ground: "#c4161c", panel: "#fffaf0", ink: "#231815", name: "#b3121a", accent: "#c4161c", second: "#f2a900", third: "#1c7a46" },
    { label: "हरा", ground: "#14653c", panel: "#fffdf2", ink: "#1d1d1b", name: "#14653c", accent: "#14653c", second: "#f2a900", third: "#c4161c" },
    { label: "नीला", ground: "#1d3f8f", panel: "#fffdf6", ink: "#1a1a22", name: "#a8123e", accent: "#1d3f8f", second: "#f2a900", third: "#c4161c" },
  ],
  content(w, h) {
    const u = unit(w, h);
    const m = 18.6 * u;
    return { x: m, y: m, w: w - 2 * m, h: h - 2 * m };
  },
  layers(w, h, b, t) {
    const u = unit(w, h);
    const line = "#1a1210";
    const frame = (ctx: Ctx, inset: number, lw: number, color = line) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw * u;
      ctx.strokeRect(inset * u, inset * u, w - 2 * inset * u, h - 2 * inset * u);
    };
    return [
      ground(w, h, b, t.ground),
      {
        name: "Panel",
        draw: (ctx) => {
          ctx.fillStyle = t.panel;
          ctx.fillRect(4 * u, 4 * u, w - 8 * u, h - 8 * u);
        },
      },
      {
        name: "Border",
        draw: (ctx) => {
          // Leaf teeth, then a double line with the fine hatching Mithila painters fill gaps with.
          frame(ctx, 4, 0.5);
          tileRect(ctx, 4 * u, 4 * u, w - 8 * u, h - 8 * u, 3 * u, (s, i) => {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(s * 0.5, u * 0.4, s * 0.5, 2.3 * u);
            ctx.quadraticCurveTo(s * 0.5, u * 0.4, s, 0);
            ctx.closePath();
            ctx.fillStyle = i % 2 ? t.second : t.accent;
            ctx.fill();
            ctx.strokeStyle = line;
            ctx.lineWidth = 0.22 * u;
            ctx.stroke();
          });
          frame(ctx, 7, 0.35);
          frame(ctx, 8.2, 0.35);
          tileRect(ctx, 7 * u, 7 * u, w - 14 * u, h - 14 * u, 0.8 * u, (s) => {
            ctx.strokeStyle = line;
            ctx.lineWidth = 0.14 * u;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(s, 1.2 * u);
            ctx.stroke();
          });
          frame(ctx, 16.6, 0.35);
          frame(ctx, 17.4, 0.6, t.accent);
        },
      },
      {
        name: "Fish and lotus",
        draw: (ctx) => {
          const corner = 8.4 * u;
          const mid = 4.1 * u;
          const inset = 8.2 * u + corner;
          const iw = w - 2 * inset;
          const ih = h - 2 * inset;
          const sides = [
            { px: inset, py: 8.2 * u, rot: 0, len: iw },
            { px: w - 8.2 * u, py: inset, rot: Math.PI / 2, len: ih },
            { px: w - inset, py: h - 8.2 * u, rot: Math.PI, len: iw },
            { px: 8.2 * u, py: h - inset, rot: -Math.PI / 2, len: ih },
          ];
          for (const s of sides) {
            // Odd count, so every side starts and ends with a lotus.
            let n = Math.max(1, Math.round(s.len / (10.5 * u)));
            if (n % 2 === 0) n += 1;
            const st = s.len / n;
            ctx.save();
            ctx.translate(s.px, s.py);
            ctx.rotate(s.rot);
            for (let i = 0; i < n; i++) {
              const cx = (i + 0.5) * st;
              if (i % 2) {
                const right = i < n / 2;
                ctx.save();
                ctx.translate(cx, mid);
                if (!right) ctx.scale(-1, 1);
                fish(ctx, 0, 0, 0, 9 * u, i % 4 === 1 ? t.second : t.third, t.accent, line);
                ctx.restore();
              } else {
                leaf(ctx, cx, mid + 2.6 * u, -1.75, 4.4 * u, 2.6 * u, t.third, t.panel);
                leaf(ctx, cx, mid + 2.6 * u, 1.75, 4.4 * u, 2.6 * u, t.third, t.panel);
                lotus(ctx, cx, mid + 2.7 * u, 0, 5.7 * u, t.accent, line, 0.045);
              }
            }
            ctx.restore();
          }
          // Corner suns
          for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            const cx = x ? w - 12.4 * u : 12.4 * u;
            const cy = y ? h - 12.4 * u : 12.4 * u;
            for (let i = 0; i < 12; i++) {
              at(ctx, cx, cy, (i / 12) * Math.PI * 2, 1, () => {
                ctx.translate(0, -1.9 * u);
                petal(ctx, 2.1 * u, 1.5 * u);
                ctx.fillStyle = i % 2 ? t.accent : t.second;
                ctx.fill();
                ctx.strokeStyle = line;
                ctx.lineWidth = 0.18 * u;
                ctx.stroke();
              });
            }
            for (const [r, f] of [[2.1, t.second], [1.35, t.panel], [0.65, t.accent]] as const) {
              circle(ctx, cx, cy, r * u);
              ctx.fillStyle = f;
              ctx.fill();
              ctx.strokeStyle = line;
              ctx.lineWidth = 0.22 * u;
              ctx.stroke();
            }
          }
        },
      },
    ];
  },
};

// ---------------------------------------------------------------- Mehrab

/** Cusped arch. `g` insets the whole outline, which gives parallel lines. */
function archPath(ctx: Ctx, w: number, h: number, u: number, g: number) {
  const x0 = 8 * u + g;
  const x1 = w - x0;
  const base = h - 8 * u - g;
  const apex = 8 * u + g * 1.5;
  const spring = apex + Math.min(w * 0.3, h * 0.24);
  const cx = w / 2;
  const n = 4;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    pts.push([cx - (cx - x0) * Math.cos(a), spring - (spring - apex) * Math.sin(a) * (0.72 + 0.28 * (i / n))]);
  }
  ctx.beginPath();
  ctx.moveTo(x0, base);
  ctx.lineTo(x0, spring);
  const side = (from: [number, number], to: [number, number], last: boolean) => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const mx = (from[0] + to[0]) / 2;
    const my = (from[1] + to[1]) / 2;
    const bulge = last ? -0.12 : 0.42;
    ctx.quadraticCurveTo(mx + dy * bulge, my - dx * bulge, to[0], to[1]);
  };
  for (let i = 0; i < n; i++) side(pts[i], pts[i + 1], i === n - 1);
  const m = pts.map(([x, y]) => [w - x, y] as [number, number]);
  for (let i = n; i > 0; i--) side(m[i], m[i - 1], i === n);
  ctx.lineTo(x1, base);
  ctx.closePath();
}

const mehrab: Design = {
  id: "mehrab",
  print: "multi",
  label: "मेहराब",
  note: "राजमहल जैसा दरवाज़ा",
  themes: [
    { label: "मैरून", ground: "#6d0f22", panel: "#fff6e3", ink: "#3b1216", name: "#8a1027", accent: "#c08a2b", second: "#e2b455", third: "#8a1a30" },
    { label: "पन्ना", ground: "#0c4a43", panel: "#fbf7e6", ink: "#12302c", name: "#0c5a4f", accent: "#b98a2e", second: "#e3bd66", third: "#17635a" },
    { label: "जामुनी", ground: "#43174f", panel: "#fdf4ec", ink: "#2e1236", name: "#7a1a5c", accent: "#bd8a35", second: "#e6bd6d", third: "#5c2869" },
  ],
  content(w, h) {
    const u = unit(w, h);
    const top = 8 * u + Math.min(w * 0.3, h * 0.24) * 0.42;
    return { x: 17 * u, y: top, w: w - 34 * u, h: h - top - 20.5 * u };
  },
  layers(w, h, b, t) {
    const u = unit(w, h);
    return [
      ground(w, h, b, t.ground),
      {
        name: "Pattern",
        draw: (ctx) => {
          const s = 7.5 * u;
          for (let row = -1; row * s * 0.5 < h + 2 * b; row++) {
            for (let col = -1; col * s < w + 2 * b + s; col++) {
              const x = col * s + (row % 2 ? s / 2 : 0) - b;
              const y = row * s * 0.5 - b;
              for (let i = 0; i < 4; i++) {
                at(ctx, x, y, (i * Math.PI) / 2, 1, () => {
                  petal(ctx, 1.9 * u, 1.3 * u);
                  ctx.fillStyle = t.third;
                  ctx.fill();
                });
              }
              circle(ctx, x, y, 0.35 * u);
              ctx.fillStyle = t.accent;
              ctx.fill();
            }
          }
        },
      },
      {
        name: "Arch panel",
        draw: (ctx) => {
          archPath(ctx, w, h, u, 0);
          ctx.fillStyle = t.second;
          ctx.fill();
          archPath(ctx, w, h, u, 1.5 * u);
          ctx.fillStyle = t.ground;
          ctx.fill();
          archPath(ctx, w, h, u, 2.3 * u);
          ctx.fillStyle = t.panel;
          ctx.fill();
          archPath(ctx, w, h, u, 4 * u);
          ctx.strokeStyle = t.accent;
          ctx.lineWidth = 0.35 * u;
          ctx.stroke();
        },
      },
      {
        name: "Border",
        draw: (ctx) => {
          ctx.strokeStyle = t.second;
          ctx.lineWidth = 0.6 * u;
          ctx.strokeRect(4 * u, 4 * u, w - 8 * u, h - 8 * u);
          ctx.lineWidth = 0.25 * u;
          ctx.strokeRect(5.2 * u, 5.2 * u, w - 10.4 * u, h - 10.4 * u);
          // Sprays in the two spandrels above the arch
          for (const s of [1, -1]) {
            ctx.save();
            if (s < 0) {
              ctx.translate(w, 0);
              ctx.scale(-1, 1);
            }
            for (const [a, len] of [[1.68, 13], [2.0, 11], [2.36, 14], [2.72, 11], [3.03, 13]] as const) {
              leaf(ctx, 7.5 * u, 7.5 * u, a, len * u, len * 0.36 * u, t.second, t.ground);
            }
            marigold(ctx, 8 * u, 8 * u, 3 * u, [t.accent, t.second, t.panel]);
            ctx.restore();
          }
        },
      },
      {
        name: "Lotus row",
        draw: (ctx) => {
          const x0 = 13.5 * u;
          const span = w - 2 * x0;
          let n = Math.round(span / (9 * u));
          if (n % 2 === 0) n += 1;
          const st = span / n;
          const y = h - 13.2 * u;
          for (let i = 0; i < n; i++) {
            const mid = i === (n - 1) / 2;
            lotus(ctx, x0 + (i + 0.5) * st, y, 0, (mid ? 6.6 : 4.4) * u, mid ? t.name : t.second, mid ? t.second : t.name, 0.05);
          }
          ctx.fillStyle = t.accent;
          ctx.fillRect(x0, y, span, 0.45 * u);
        },
      },
    ];
  },
};

// ---------------------------------------------------------------- Genda

const genda: Design = {
  id: "genda",
  print: "multi",
  label: "गेंदा",
  note: "गेंदे के फूल और आम के पत्ते",
  themes: [
    { label: "हल्दी", ground: "#fbc531", panel: "#fbc531", ink: "#4a0f1f", name: "#a10f3c", accent: "#a10f3c", second: "#ffe08a", third: "#1f6b35" },
    { label: "गुलाबी", ground: "#f9d3dc", panel: "#f9d3dc", ink: "#43122b", name: "#a5124f", accent: "#a5124f", second: "#fdeaee", third: "#23703c" },
    { label: "सफ़ेद", ground: "#ffffff", panel: "#ffffff", ink: "#26221c", name: "#c2410c", accent: "#c2410c", second: "#fff1cf", third: "#1f6b35" },
  ],
  content(w, h) {
    const u = unit(w, h);
    return { x: 13 * u, y: 21.5 * u, w: w - 26 * u, h: h - 37.5 * u };
  },
  layers(w, h, b, t) {
    const u = unit(w, h);
    const orange = ["#c94f06", "#ef7d0b", "#f99b1c"];
    const yellow = ["#d98a00", "#f7b500", "#ffd23c"];
    return [
      ground(w, h, b, t.ground),
      {
        name: "Mandala",
        draw: (ctx) => {
          const R = Math.min(w, h) * 0.4;
          for (const [r, n] of [[1, 24], [0.72, 18], [0.44, 12]] as const) {
            for (let i = 0; i < n; i++) {
              at(ctx, w / 2, h * 0.53, (i / n) * Math.PI * 2, 1, () => {
                ctx.translate(0, -R * r * 0.7);
                petal(ctx, R * r * 0.3, (R * r * 5.2) / n);
                ctx.fillStyle = t.second;
                ctx.globalAlpha = 0.55;
                ctx.fill();
              });
            }
          }
        },
      },
      {
        name: "Base border",
        draw: (ctx) => {
          const y = h - 9 * u;
          ctx.fillStyle = t.accent;
          ctx.fillRect(-b, y, w + 2 * b, 9 * u + b);
          let n = Math.round(w / (12 * u));
          if (n % 2 === 0) n += 1;
          const st = w / n;
          // Runs one motif past each edge so the bleed is covered.
          for (let i = -1; i <= n; i++) {
            const cx = (i + 0.5) * st;
            ctx.beginPath();
            ctx.arc(cx, y, st * 0.42, Math.PI, 0);
            ctx.fillStyle = t.accent;
            ctx.fill();
            lotus(ctx, cx, y + 2.8 * u, 0, 5.4 * u, t.second, t.accent, 0.05);
          }
          ctx.fillStyle = t.second;
          ctx.fillRect(-b, h - 5.2 * u, w + 2 * b, 0.5 * u);
        },
      },
      {
        name: "Garlands",
        draw: (ctx) => {
          const swags = Math.max(3, Math.round(w / (42 * u)));
          const st = w / swags;
          const r = 2.35 * u;
          for (let i = -1; i <= swags; i++) {
            const x = i * st;
            for (let k = 1; k <= 5; k++) {
              const lx = x + (k / 6) * st;
              leaf(ctx, lx, -b, Math.PI + (k - 3) * -0.07, b + (k === 3 ? 21 : 18.5) * u, 7 * u, t.third, "#8fbf6a");
            }
          }
          const count = Math.round(st / (r * 1.55));
          for (let i = -1; i <= swags; i++) {
            for (let k = 0; k <= count; k++) {
              const f = k / count;
              marigold(ctx, (i + f) * st, 1.5 * u + 4 * f * (1 - f) * 9.5 * u, r, k % 2 ? yellow : orange);
            }
          }
          // Strings down both sides, ending in a tassel of leaves
          const drop = Math.min(h * 0.44, h - 40 * u);
          const m = Math.round(drop / (r * 1.7));
          for (const x of [6.5 * u, w - 6.5 * u]) {
            const endY = 4 * u + drop;
            for (const a of [-0.5, 0, 0.5]) leaf(ctx, x, endY, Math.PI + a, 8 * u, 3.4 * u, t.third, "#8fbf6a");
            for (let k = 0; k <= m; k++) marigold(ctx, x, 4 * u + (k / m) * drop, r, k % 2 ? yellow : orange);
          }
        },
      },
    ];
  },
};

// ---------------------------------------------------------------- One ink

/** Lines finer than this break up on an ordinary printing screen. */
export const MIN_LINE_MM = 0.3;

const ink = (label: string, color: string, paper = "#ffffff"): Theme => ({
  label, ground: paper, panel: paper, ink: color, name: color, accent: color, second: paper, third: color,
});

// Ink and paper are for the preview only. The file is always black: the ink is chosen at the press.
const INKS: Theme[] = [
  ink("लाल", "#b3121a"),
  ink("मैरून", "#7a1024"),
  ink("हरा", "#0f5c3a"),
  ink("नीला", "#1b3a8a"),
  ink("काला", "#000000"),
  ink("पीले काग़ज़ पर लाल", "#b3121a", "#fbd75a"),
  ink("मैरून काग़ज़ पर सुनहरा", "#e3b34c", "#6d0f22"),
];
export const BLACK_ART = ink("", "#000000");

const flower = (ctx: Ctx, x: number, y: number, r: number, t: Theme) => {
  ctx.fillStyle = t.ink;
  for (let i = 0; i < 8; i++) {
    at(ctx, x, y, (i / 8) * Math.PI * 2, 1, () => {
      ctx.translate(0, -r * 0.34);
      petal(ctx, r * 0.66, r * 0.46);
      ctx.fill();
    });
  }
  circle(ctx, x, y, r * 0.17);
  ctx.fill();
};

/** Three separate petals and two leaves: no fine gaps for ink to fill. */
const bud = (ctx: Ctx, x: number, y: number, rot: number, r: number, t: Theme) => {
  at(ctx, x, y, rot, 1, () => {
    ctx.fillStyle = t.ink;
    for (const a of [-0.8, 0, 0.8]) {
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -r * 0.16);
      petal(ctx, r * (a ? 0.72 : 0.84), r * 0.42);
      ctx.fill();
      ctx.restore();
    }
  });
};

const bel: Design = {
  id: "bel",
  print: "single",
  label: "बेल",
  note: "चारों ओर फूल-पत्ती की बेल",
  themes: INKS,
  content(w, h) {
    const u = unit(w, h);
    return { x: 16.5 * u, y: 16 * u, w: w - 33 * u, h: h - 32 * u };
  },
  layers(w, h, b, t) {
    const u = unit(w, h);
    return [
      ground(w, h, b, t.ground),
      {
        name: "Border",
        draw: (ctx) => {
          const thin = Math.max(0.35 * u, MIN_LINE_MM);
          ctx.strokeStyle = t.ink;
          ctx.lineWidth = Math.max(0.8 * u, 2 * MIN_LINE_MM);
          ctx.strokeRect(5 * u, 5 * u, w - 10 * u, h - 10 * u);
          ctx.lineWidth = thin;
          ctx.strokeRect(14.2 * u, 14.2 * u, w - 28.4 * u, h - 28.4 * u);
          const c = 9.2 * u;
          const o = 5 * u;
          const mid = 4.6 * u;
          const run = (px: number, py: number, rot: number, len: number) => {
            const n = Math.max(1, Math.round(len / (17 * u)));
            const s = len / n;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(rot);
            for (let i = 0; i < n; i++) {
              const x = i * s;
              // One full wave per tile, so the stem joins up along the side.
              ctx.beginPath();
              ctx.moveTo(x, mid);
              ctx.bezierCurveTo(x + s * 0.18, mid - 3.6 * u, x + s * 0.32, mid - 3.6 * u, x + s * 0.5, mid);
              ctx.bezierCurveTo(x + s * 0.68, mid + 3.6 * u, x + s * 0.82, mid + 3.6 * u, x + s, mid);
              ctx.lineWidth = Math.max(0.45 * u, MIN_LINE_MM);
              ctx.stroke();
              for (const [dx, up] of [[0.25, 1], [0.75, -1]] as const) {
                bud(ctx, x + s * dx, mid + up * 2.6 * u, up > 0 ? 0 : Math.PI, 4.2 * u, t);
                for (const d of [-1, 1]) {
                  leaf(ctx, x + s * (dx + d * 0.17), mid - up * 1.7 * u, up > 0 ? d * 0.95 : Math.PI - d * 0.95, 2.7 * u, 1.7 * u, t.ink);
                }
              }
            }
            ctx.restore();
          };
          run(o + c, o, 0, w - 2 * (o + c));
          run(w - o, o + c, Math.PI / 2, h - 2 * (o + c));
          run(w - o - c, h - o, Math.PI, w - 2 * (o + c));
          run(o, h - o - c, -Math.PI / 2, h - 2 * (o + c));
          for (const x of [o + c / 2, w - o - c / 2]) for (const y of [o + c / 2, h - o - c / 2]) flower(ctx, x, y, 3.8 * u, t);
        },
      },
    ];
  },
};

/** Frame with scooped corners. Every line is struck from the same corner points, so lines stay parallel. */
function scoopedFrame(ctx: Ctx, w: number, h: number, c: number, r: number, step: number) {
  const i = c + step;
  const R = r + step;
  const reach = c + Math.sqrt(R * R - step * step);
  const a = Math.asin(step / R);
  const q = Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(reach, i);
  ctx.lineTo(w - reach, i);
  ctx.arc(w - c, c, R, Math.PI - a, q + a, true);
  ctx.lineTo(w - i, h - reach);
  ctx.arc(w - c, h - c, R, -q - a, Math.PI + a, true);
  ctx.lineTo(reach, h - i);
  ctx.arc(c, h - c, R, -a, -q + a, true);
  ctx.lineTo(i, reach);
  ctx.arc(c, c, R, q - a, a, true);
  ctx.closePath();
}

const rekha: Design = {
  id: "rekha",
  print: "single",
  label: "सादी रेखा",
  note: "दो लाइन और कोनों में फूल",
  themes: INKS,
  content(w, h) {
    const u = unit(w, h);
    return { x: 13 * u, y: 11.5 * u, w: w - 26 * u, h: h - 27.5 * u };
  },
  layers(w, h, b, t) {
    const u = unit(w, h);
    return [
      ground(w, h, b, t.ground),
      {
        name: "Border",
        draw: (ctx) => {
          const c = 5.5 * u;
          ctx.strokeStyle = t.ink;
          ctx.lineWidth = Math.max(0.8 * u, 2 * MIN_LINE_MM);
          scoopedFrame(ctx, w, h, c, 9 * u, 0);
          ctx.stroke();
          ctx.lineWidth = Math.max(0.35 * u, MIN_LINE_MM);
          scoopedFrame(ctx, w, h, c, 9 * u, 1.9 * u);
          ctx.stroke();
          for (const x of [c + 2.7 * u, w - c - 2.7 * u]) for (const y of [c + 2.7 * u, h - c - 2.7 * u]) flower(ctx, x, y, 3.9 * u, t);
          // The lines open at the foot for a flower
          const y = h - c - 0.9 * u;
          ctx.fillStyle = t.panel;
          ctx.fillRect(w / 2 - 13 * u, y - 2 * u, 26 * u, 4 * u);
          bud(ctx, w / 2, y + 2.4 * u, 0, 6.4 * u, t);
          for (const d of [-1, 1]) {
            leaf(ctx, w / 2 + d * 3.2 * u, y + 0.9 * u, d * 1.35, 4.6 * u, 2.6 * u, t.ink);
            leaf(ctx, w / 2 + d * 8.4 * u, y, d * 1.57, 3 * u, 1.7 * u, t.ink);
          }
        },
      },
    ];
  },
};

const dwar: Design = {
  id: "dwar",
  print: "single",
  label: "द्वार",
  note: "मेहराब की साफ़ रेखाएँ",
  themes: INKS,
  content(w, h) {
    const u = unit(w, h);
    const top = 8 * u + Math.min(w * 0.3, h * 0.24) * 0.36;
    return { x: 15 * u, y: top, w: w - 30 * u, h: h - top - 14 * u };
  },
  layers(w, h, b, t) {
    const u = unit(w, h);
    return [
      ground(w, h, b, t.ground),
      {
        name: "Border",
        draw: (ctx) => {
          ctx.strokeStyle = t.ink;
          ctx.lineJoin = "round";
          ctx.lineWidth = Math.max(0.35 * u, MIN_LINE_MM);
          ctx.strokeRect(4.5 * u, 4.5 * u, w - 9 * u, h - 9 * u);
          ctx.lineWidth = Math.max(0.9 * u, 2 * MIN_LINE_MM);
          archPath(ctx, w, h, u, 1.4 * u);
          ctx.stroke();
          ctx.lineWidth = Math.max(0.35 * u, MIN_LINE_MM);
          archPath(ctx, w, h, u, 3.2 * u);
          ctx.stroke();
          for (const s of [1, -1]) {
            ctx.save();
            if (s < 0) {
              ctx.translate(w, 0);
              ctx.scale(-1, 1);
            }
            for (const [a, len] of [[1.8, 10], [2.36, 12.5], [2.92, 10]] as const) {
              const from = 4.4 * u;
              leaf(ctx, 8.6 * u + Math.sin(a) * from, 8.6 * u - Math.cos(a) * from, a, (len - 4.4) * u, 2.7 * u, t.ink);
            }
            flower(ctx, 8.6 * u, 8.6 * u, 3.7 * u, t);
            ctx.restore();
          }
        },
      },
    ];
  },
};

const text: Design = {
  id: "text",
  print: "single",
  label: "सिर्फ़ लिखावट",
  note: "बने-बनाए कार्ड पर छापने के लिए",
  themes: INKS,
  content(w, h) {
    const u = unit(w, h);
    return { x: 9 * u, y: 9 * u, w: w - 18 * u, h: h - 18 * u };
  },
  layers: (w, h, b, t) => [ground(w, h, b, t.ground)],
};

export const DESIGNS: Design[] = [rekha, bel, dwar, text, mithila, mehrab, genda];
export const findDesign = (id: DesignId) => DESIGNS.find((d) => d.id === id) ?? DESIGNS[0];
