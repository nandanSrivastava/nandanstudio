import { Card, Layer, MM, paint } from "./render";

/** Black artwork has no soft edges to hide the pixels, so it gets twice the resolution. */
export function exportDpi(card: Pick<Card, "singleInk" | "widthMm" | "heightMm">): number {
  const sqIn = (card.widthMm * card.heightMm) / (MM * MM);
  // Past about 10 × 10 inches, 600 DPI needs more memory than a shop computer may have.
  return card.singleInk && sqIn <= 100 ? 600 : 300;
}

interface Piece { canvas: HTMLCanvasElement; left: number; top: number }

const newCanvas = (w: number, h: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas not available");
  return { canvas, ctx };
};

/** Draws every layer, cuts each to its own bounds to save memory, and stacks them into the flat picture. */
function drawAll(card: Card) {
  const dpi = exportDpi(card);
  const width = Math.round(((card.widthMm + 2 * card.bleedMm) * dpi) / MM);
  const height = Math.round(((card.heightMm + 2 * card.bleedMm) * dpi) / MM);
  const flat = newCanvas(width, height);
  const work = newCanvas(width, height);
  const pieces = card.layers.map((layer: Layer): Piece => {
    work.ctx.clearRect(0, 0, width, height);
    paint(work.ctx, card, dpi / MM, [layer]);
    const image = work.ctx.getImageData(0, 0, width, height);
    const d = image.data;
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i += 4) {
        if (card.singleInk) {
          // Solid black, solid white or nothing: a screen cannot hold grey.
          const v = d[i] < 128 ? 0 : 255;
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = d[i + 3] < 128 ? 0 : 255;
        }
        if (d[i + 3]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          y1 = y;
        }
      }
    }
    if (x1 < 0) x0 = y0 = x1 = y1 = 0;
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    const piece = newCanvas(w, h);
    piece.ctx.putImageData(image, -x0, -y0, x0, y0, w, h);
    flat.ctx.drawImage(piece.canvas, x0, y0);
    return { canvas: piece.canvas, left: x0, top: y0 };
  });
  return { dpi, width, height, flat, pieces };
}

/** Layered PSD, RGB or (one ink) greyscale. The flattened picture is stored too, which is what PageMaker reads. */
export async function exportPsd(card: Card): Promise<Blob> {
  const { writePsd } = await import("ag-psd");
  const { dpi, width, height, flat, pieces } = drawAll(card);
  const buffer = writePsd({
    width,
    height,
    colorMode: card.singleInk ? 1 : 3,
    canvas: flat.canvas,
    imageResources: {
      resolutionInfo: {
        horizontalResolution: dpi, horizontalResolutionUnit: "PPI", widthUnit: "Inches",
        verticalResolution: dpi, verticalResolutionUnit: "PPI", heightUnit: "Inches",
      },
    },
    children: pieces.map((p, i) => ({ name: card.layers[i].name, ...p })),
  });
  return new Blob([buffer], { type: "image/vnd.adobe.photoshop" });
}

/** Uncompressed baseline TIFF: RGB, or 1-bit black and white for one ink. */
export function exportTiff(card: Card): Blob {
  const { dpi, width, height, flat } = drawAll(card);
  const rgba = flat.ctx.getImageData(0, 0, width, height).data;
  const mono = card.singleInk;
  const row = mono ? Math.ceil(width / 8) : width * 3;
  const tags = 12;
  const ifd = 8;
  const extra = ifd + 2 + tags * 12 + 4;
  const pixels = extra + 6 + 8 + 8;
  const size = row * height;
  const out = new Uint8Array(pixels + size);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, 0x4949);
  dv.setUint16(2, 42, true);
  dv.setUint32(4, ifd, true);
  dv.setUint16(ifd, tags, true);
  const SHORT = 3, LONG = 4, RATIONAL = 5;
  const entries: [number, number, number, number][] = [
    [256, LONG, 1, width],
    [257, LONG, 1, height],
    mono ? [258, SHORT, 1, 1] : [258, SHORT, 3, extra],
    [259, SHORT, 1, 1],
    [262, SHORT, 1, mono ? 0 : 2], // 0: a set bit is black
    [273, LONG, 1, pixels],
    [277, SHORT, 1, mono ? 1 : 3],
    [278, LONG, 1, height],
    [279, LONG, 1, size],
    [282, RATIONAL, 1, extra + 6],
    [283, RATIONAL, 1, extra + 14],
    [296, SHORT, 1, 2],
  ];
  entries.forEach(([tag, type, count, value], i) => {
    const o = ifd + 2 + i * 12;
    dv.setUint16(o, tag, true);
    dv.setUint16(o + 2, type, true);
    dv.setUint32(o + 4, count, true);
    dv.setUint32(o + 8, value, true);
  });
  for (let i = 0; i < 3; i++) dv.setUint16(extra + i * 2, 8, true);
  for (const o of [extra + 6, extra + 14]) {
    dv.setUint32(o, dpi, true);
    dv.setUint32(o + 4, 1, true);
  }
  if (mono) {
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i += 4) {
        if (rgba[i] < 128) out[pixels + y * row + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
  } else {
    for (let i = 0, o = pixels; i < rgba.length; i += 4) {
      out[o++] = rgba[i];
      out[o++] = rgba[i + 1];
      out[o++] = rgba[i + 2];
    }
  }
  return new Blob([out], { type: "image/tiff" });
}

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
