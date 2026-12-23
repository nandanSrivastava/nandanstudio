// Vector motifs, all in millimetres unless noted. Everything is drawn in code, so there is no
// third-party artwork to license and it stays sharp at any print size.
export type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export function at(ctx: Ctx, x: number, y: number, rot: number, scale: number, draw: () => void) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}

export function circle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}

/** Pointed petal from the origin upwards (towards -y). */
export function petal(ctx: Ctx, len: number, wid: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(wid * 0.75, -len * 0.25, wid * 0.55, -len * 0.7, 0, -len);
  ctx.bezierCurveTo(-wid * 0.55, -len * 0.7, -wid * 0.75, -len * 0.25, 0, 0);
  ctx.closePath();
}

export function leaf(ctx: Ctx, x: number, y: number, rot: number, len: number, wid: number, fill: string, vein?: string) {
  at(ctx, x, y, rot, 1, () => {
    petal(ctx, len, wid);
    ctx.fillStyle = fill;
    ctx.fill();
    if (!vein) return;
    ctx.strokeStyle = vein;
    ctx.lineWidth = len * 0.035;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.08);
    ctx.lineTo(0, -len * 0.85);
    ctx.stroke();
  });
}

/** Half lotus sitting on y = 0, opening upwards. `r` is its height. */
export function lotus(ctx: Ctx, x: number, y: number, rot: number, r: number, fill: string, line: string, lw = 0.05) {
  at(ctx, x, y, rot, r, () => {
    ctx.lineWidth = lw;
    ctx.strokeStyle = line;
    ctx.fillStyle = fill;
    ctx.lineJoin = "round";
    for (const a of [1.32, 0.92, 0.48, 0]) {
      for (const s of a ? [-1, 1] : [1]) {
        ctx.save();
        ctx.rotate(a * s);
        petal(ctx, a > 1 ? 0.82 : 1, 0.42);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  });
}

export function marigold(ctx: Ctx, x: number, y: number, r: number, shades: string[]) {
  shades.forEach((shade, ring) => {
    const rr = r * (1 - ring * 0.27);
    const n = 13 - ring * 2;
    ctx.fillStyle = shade;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 0.4;
      const px = x + Math.cos(a) * rr * 0.78;
      const py = y + Math.sin(a) * rr * 0.78;
      ctx.moveTo(px + rr * 0.25, py);
      ctx.arc(px, py, rr * 0.25, 0, TAU);
    }
    ctx.fill();
    circle(ctx, x, y, rr * 0.8);
    ctx.fill();
  });
}

/** Mithila-style fish swimming towards +x, body length 1 scaled by `len`. */
export function fish(ctx: Ctx, x: number, y: number, rot: number, len: number, body: string, fin: string, line: string) {
  at(ctx, x, y, rot, len, () => {
    ctx.lineWidth = 0.035;
    ctx.strokeStyle = line;
    ctx.lineJoin = "round";
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-0.3, 0);
    ctx.quadraticCurveTo(-0.46, -0.05, -0.56, -0.24);
    ctx.quadraticCurveTo(-0.44, 0, -0.56, 0.24);
    ctx.quadraticCurveTo(-0.46, 0.05, -0.3, 0);
    ctx.fill();
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-0.12, 0.17 * s);
      ctx.quadraticCurveTo(-0.08, 0.32 * s, 0.1, 0.29 * s);
      ctx.lineTo(0.12, 0.18 * s);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0.5, 0);
    ctx.bezierCurveTo(0.3, -0.3, -0.1, -0.24, -0.34, 0);
    ctx.bezierCurveTo(-0.1, 0.24, 0.3, 0.3, 0.5, 0);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 0.025;
    for (const sx of [-0.16, -0.05, 0.06]) {
      ctx.beginPath();
      ctx.arc(sx - 0.06, 0, 0.16, -0.95, 0.95);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0.1, 0, 0.21, -0.85, 0.85);
    ctx.stroke();
    circle(ctx, 0.33, -0.045, 0.055);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.stroke();
    circle(ctx, 0.335, -0.045, 0.022);
    ctx.fillStyle = line;
    ctx.fill();
  });
}

/** Ganesh ji in a 100 × 112 box, centred on x with its top at y. */
export function ganesh(
  ctx: Ctx, cx: number, top: number, height: number, main: string, fill: string, accent: string,
  tusk = "#ffffff", minLine = 0,
) {
  const k = height / 112;
  ctx.save();
  ctx.translate(cx - 50 * k, top);
  ctx.scale(k, k);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = main;
  const shape = (d: string, f: string | null, lw: number) => {
    const p = new Path2D(d);
    if (f) {
      ctx.fillStyle = f;
      ctx.fill(p);
    }
    if (lw) {
      ctx.lineWidth = Math.max(lw, minLine / k);
      ctx.stroke(p);
    }
  };
  // Ears
  shape("M33 46 C22 32 3 35 4 53 C5 70 20 80 35 70 Z", fill, 2.6);
  shape("M67 46 C78 32 97 35 96 53 C95 70 80 80 65 70 Z", fill, 2.6);
  shape("M29 50 C21 43 11 46 12 54 C13 63 22 68 31 65", null, 1.5);
  shape("M71 50 C79 43 89 46 88 54 C87 63 78 68 69 65", null, 1.5);
  // Head running into the trunk, which curls to one side
  shape(
    "M50 32 C34 32 29 44 31 56 C33 66 39 70 41 77 C44 88 40 96 47 103 C54 110 68 107 69 96 C69 89 61 87 58 92 C57 95 60 97 62 95 C62 99 55 100 54 94 C53 87 58 80 60 74 C62 68 67 66 69 56 C71 44 66 32 50 32 Z",
    fill, 2.8,
  );
  for (const [y, w] of [[78, 7], [84, 6], [90, 5]] as const) shape(`M${44} ${y} q${w} 3 ${w * 1.7} 0`, null, 1.3);
  // Tusks
  shape("M38 69 C34 74 29 76 25 75 C29 73 32 69 34 64 Z", tusk, 1.6);
  shape("M62 70 C66 75 71 77 75 76 C71 74 68 70 66 64 Z", tusk, 1.6);
  // Eyes and brows
  shape("M36 57 Q41 52 46 57 Q41 60 36 57 Z", main, 1);
  shape("M54 57 Q59 52 64 57 Q59 60 54 57 Z", main, 1);
  shape("M35 51 Q41 47 46 51", null, 1.4);
  shape("M54 51 Q59 47 65 51", null, 1.4);
  // Tilak
  shape("M45 41 Q50 44 55 41 M45 45 Q50 48 55 45", null, 1.5);
  shape("M50 38 C52 42 52 46 50 50 C48 46 48 42 50 38 Z", accent, 0);
  // Crown
  shape("M31 36 C30 26 38 24 41 17 C44 11 47 9 50 2 C53 9 56 11 59 17 C62 24 70 26 69 36 C57 30 43 30 31 36 Z", accent, 2.4);
  shape("M36 28 C45 23 55 23 64 28", null, 1.5);
  shape("M50 11 C53 15 53 18 50 21 C47 18 47 15 50 11 Z", fill, 1.2);
  ctx.restore();
}

/**
 * Repeats a tile along the four sides of a rectangle, stretching it slightly so a whole number fits.
 * In each tile x runs 0..step along the side and y runs inwards.
 */
export function tileRect(
  ctx: Ctx, x: number, y: number, w: number, h: number, step: number,
  tile: (step: number, index: number, count: number) => void,
) {
  const sides = [
    { px: x, py: y, rot: 0, len: w },
    { px: x + w, py: y, rot: Math.PI / 2, len: h },
    { px: x + w, py: y + h, rot: Math.PI, len: w },
    { px: x, py: y + h, rot: -Math.PI / 2, len: h },
  ];
  for (const s of sides) {
    const n = Math.max(1, Math.round(s.len / step));
    const st = s.len / n;
    ctx.save();
    ctx.translate(s.px, s.py);
    ctx.rotate(s.rot);
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(i * st, 0);
      tile(st, i, n);
      ctx.restore();
    }
    ctx.restore();
  }
}
