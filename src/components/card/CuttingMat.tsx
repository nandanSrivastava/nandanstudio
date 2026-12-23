"use client";

import { useEffect, useRef, useState } from "react";
import { findFont, loadCardFonts, NAME_FONTS, TEXT_FONTS } from "@/lib/card/fonts";
import type { CardForm } from "@/lib/card/model";
import { buildCard, MM, paint } from "@/lib/card/render";

export interface CardStatus { fits: boolean; smallestPt: number }

/** The card at true proportions on a cutting mat ruled in inches. */
export default function CuttingMat({ form, onStatus }: { form: CardForm; onStatus: (s: CardStatus) => void }) {
  const matRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [fontError, setFontError] = useState(false);

  useEffect(() => {
    const el = matRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // One spare inch of mat around the card, so the rulers read from its corner.
  const inch = box.w ? Math.min(box.w / (form.widthIn + 1.3), box.h / (form.heightIn + 1.3)) : 0;
  const w = form.widthIn * inch;
  const h = form.heightIn * inch;
  const left = (box.w - w) / 2;
  const top = (box.h - h) / 2;

  useEffect(() => {
    if (!inch) return;
    let live = true;
    loadCardFonts(findFont(NAME_FONTS, form.nameFont), findFont(TEXT_FONTS, form.textFont))
      .then(() => live && setFontError(false), () => live && setFontError(true))
      .then(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!live || !canvas || !ctx) return;
        const card = buildCard(form, 0);
        const scale = (inch / MM) * Math.max(1.5, window.devicePixelRatio || 1);
        canvas.width = Math.round(card.widthMm * scale);
        canvas.height = Math.round(card.heightMm * scale);
        paint(ctx, card, scale, card.layers);
        onStatus({ fits: card.fits, smallestPt: card.smallestPt });
      });
    return () => {
      live = false;
    };
  }, [form, inch, onStatus]);

  const ticks = (n: number) => Array.from({ length: Math.floor(n) + 1 }, (_, i) => i);

  return (
    <div
      ref={matRef}
      className="relative h-[68vh] min-h-[420px] overflow-hidden rounded-lg bg-[#1d5a49] lg:h-[calc(100vh-190px)]"
      style={
        inch
          ? {
              backgroundImage:
                "linear-gradient(#ffffff2e 1px, transparent 1px), linear-gradient(90deg, #ffffff2e 1px, transparent 1px), linear-gradient(#ffffff12 1px, transparent 1px), linear-gradient(90deg, #ffffff12 1px, transparent 1px)",
              backgroundSize: `${inch}px ${inch}px, ${inch}px ${inch}px, ${inch / 4}px ${inch / 4}px, ${inch / 4}px ${inch / 4}px`,
              backgroundPosition: `${left}px ${top}px`,
            }
          : undefined
      }
    >
      {inch > 0 && (
        <div aria-hidden className="text-[13px] font-medium leading-none text-[#ffe08a]">
          {ticks(form.widthIn).map((i) => (
            <span key={`x${i}`} className="absolute -translate-x-1/2" style={{ left: left + i * inch, top: top - 20 }}>
              {i}
            </span>
          ))}
          {ticks(form.heightIn).slice(1).map((i) => (
            <span key={`y${i}`} className="absolute -translate-y-1/2" style={{ left: left - 18, top: top + i * inch }}>
              {i}
            </span>
          ))}
        </div>
      )}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`कार्ड का नमूना, ${form.widthIn} × ${form.heightIn} इंच`}
        className="absolute shadow-[0_3px_10px_rgba(0,0,0,.45)]"
        style={{ left, top, width: w, height: h }}
      />
      {fontError && (
        <p role="alert" className="absolute inset-x-4 bottom-4 rounded-md bg-white p-3 text-base text-[#9c1420]">
          फ़ॉन्ट नहीं खुला। इंटरनेट देखकर पेज दोबारा खोलें।
        </p>
      )}
    </div>
  );
}
