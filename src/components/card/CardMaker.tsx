"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { DESIGNS, findDesign } from "@/lib/card/designs";
import { exportDpi, exportPsd, exportTiff, saveFile } from "@/lib/card/export";
import { findFont, loadCardFonts, NAME_FONTS, TEXT_FONTS } from "@/lib/card/fonts";
import {
  CardForm, emptyForm, EVENT_NAMES, isUntouched, MAX_SIDE_IN, MIN_SIDE_IN, Person, PrintMode, SIZES, TIMES,
} from "@/lib/card/model";
import { buildCard, MIN_READABLE_PT, MM } from "@/lib/card/render";
import CuttingMat, { CardStatus } from "./CuttingMat";
import { Choice, Field, Section } from "./fields";

// Keeps the form when someone visits the photo page and comes back. Memory only: gone on reload.
let kept: CardForm | null = null;

const BLEED_MM = 3;
const UNITS = { in: { label: "इंच", per: 1 }, cm: { label: "सेमी", per: 2.54 }, mm: { label: "मिमी", per: 25.4 } };
type Unit = keyof typeof UNITS;

const show = (inches: number, unit: Unit) => String(Math.round(inches * UNITS[unit].per * 100) / 100);

export default function CardMaker() {
  const [form, setForm] = useState<CardForm>(() => kept ?? emptyForm());
  const [unit, setUnit] = useState<Unit>("in");
  const [size, setSize] = useState({ w: show(form.widthIn, "in"), h: show(form.heightIn, "in") });
  const [bleed, setBleed] = useState(true);
  const [status, setStatus] = useState<CardStatus | null>(null);
  const [busy, setBusy] = useState<"psd" | "tiff" | null>(null);
  const [error, setError] = useState("");

  const untouched = isUntouched(form);
  const design = findDesign(form.design);
  const single = design.print === "single";

  useEffect(() => {
    kept = form;
    if (untouched) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [form, untouched]);

  const set = <K extends keyof CardForm>(key: K, value: CardForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setPerson = (who: "groom" | "bride", patch: Partial<Person>) =>
    setForm((f) => ({ ...f, [who]: { ...f[who], ...patch } }));
  const setEvent = (id: number, patch: Partial<CardForm["events"][number]>) =>
    setForm((f) => ({ ...f, events: f.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  const typed = { w: parseFloat(size.w) / UNITS[unit].per, h: parseFloat(size.h) / UNITS[unit].per };
  const valid = (n: number) => n >= MIN_SIDE_IN - 0.001 && n <= MAX_SIDE_IN + 0.001;
  const sizeOk = valid(typed.w) && valid(typed.h);

  const typeSize = (next: { w: string; h: string }) => {
    setSize(next);
    const w = parseFloat(next.w) / UNITS[unit].per;
    const h = parseFloat(next.h) / UNITS[unit].per;
    if (valid(w) && valid(h)) setForm((f) => ({ ...f, widthIn: w, heightIn: h }));
  };
  const pickSize = (w: number, h: number) => {
    setForm((f) => ({ ...f, widthIn: w, heightIn: h }));
    setSize({ w: show(w, unit), h: show(h, unit) });
  };
  const pickUnit = (u: Unit) => {
    setUnit(u);
    setSize({ w: show(form.widthIn, u), h: show(form.heightIn, u) });
  };

  const pickPrint = (print: PrintMode) => {
    if (print === design.print) return;
    setForm((f) => ({ ...f, design: DESIGNS.find((d) => d.print === print)!.id, theme: 0 }));
  };

  const onStatus = useCallback((s: CardStatus) => setStatus(s), []);

  const missing = !untouched && (!form.groom.name.trim() || !form.bride.name.trim());
  const blocked = !sizeOk || missing || status?.fits === false;

  const download = async (kind: "psd" | "tiff") => {
    setBusy(kind);
    setError("");
    try {
      await loadCardFonts(findFont(NAME_FONTS, form.nameFont), findFont(TEXT_FONTS, form.textFont));
      // Let the button show its spinner before the heavy drawing starts.
      await new Promise((r) => setTimeout(r, 30));
      const card = buildCard(form, bleed && !single ? BLEED_MM : 0, true);
      const blob = kind === "psd" ? await exportPsd(card) : exportTiff(card);
      const dims = `${show(form.widthIn, "in")}x${show(form.heightIn, "in")}in`;
      // No customer names in the file name.
      saveFile(blob, `shaadi-card-${untouched ? "namuna-" : ""}${single ? "1color-" : ""}${dims}.${kind === "psd" ? "psd" : "tif"}`);
    } catch (e) {
      console.error("Card export failed", e);
      setError("फ़ाइल नहीं बनी। इंटरनेट देखें, या कार्ड का साइज़ छोटा करके दोबारा कोशिश करें।");
    } finally {
      setBusy(null);
    }
  };

  const person = (who: "groom" | "bride") => {
    const p = form[who];
    const groom = who === "groom";
    return (
      <Section key={who} title={groom ? "वर" : "वधू"}>
        <div className="grid grid-cols-[5.5rem_1fr] gap-3">
          <Field label="आगे लिखें" value={p.prefix} onChange={(v) => setPerson(who, { prefix: v })} />
          <Field label={groom ? "वर का नाम" : "वधू का नाम"} value={p.name} onChange={(v) => setPerson(who, { name: v })} />
          <Field className="col-span-2" label="माता-पिता" value={p.parents} placeholder="श्रीमती … एवं श्री …" onChange={(v) => setPerson(who, { parents: v })} />
          <Field className="col-span-2" label="दादा-दादी (ज़रूरी नहीं)" value={p.grandparents} placeholder="श्री … / स्व० …" onChange={(v) => setPerson(who, { grandparents: v })} />
          <Field className="col-span-2" label="पता" value={p.address} placeholder="गाँव, थाना, ज़िला" onChange={(v) => setPerson(who, { address: v })} />
        </div>
      </Section>
    );
  };

  return (
    <main className="mx-auto grid max-w-[1550px] gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="lg:sticky lg:top-4 lg:order-2 lg:self-start">
        <CuttingMat form={form} onStatus={onStatus} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={blocked || busy !== null}
            onClick={() => download("psd")}
            className="inline-flex min-w-44 items-center justify-center gap-2 rounded-md bg-[#b3202a] px-5 py-3 text-lg font-bold text-white hover:bg-[#961822] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b3202a] disabled:cursor-not-allowed disabled:bg-[#a9b3ad]"
          >
            {busy === "psd" && <Loader2 aria-hidden className="h-5 w-5 animate-spin" />}
            PSD डाउनलोड करें
          </button>
          <button
            type="button"
            disabled={blocked || busy !== null}
            onClick={() => download("tiff")}
            className="inline-flex items-center justify-center gap-2 rounded-md border-2 border-[#1d5a49] bg-white px-5 py-[10px] text-lg font-medium text-[#1d5a49] hover:bg-[#e4efe9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5a49] disabled:cursor-not-allowed disabled:border-[#a9b3ad] disabled:text-[#6d7a73]"
          >
            {busy === "tiff" && <Loader2 aria-hidden className="h-5 w-5 animate-spin" />}
            TIFF डाउनलोड करें
          </button>
          {!single && (
            <label className="flex items-center gap-2 text-base text-[#3c4a43]">
              <input type="checkbox" checked={bleed} onChange={(e) => setBleed(e.target.checked)} className="h-5 w-5 accent-[#1d5a49]" />
              कटाई के लिए 3 मिमी ज़्यादा
            </label>
          )}
        </div>
        {single && (
          <p className="mt-3 text-base text-[#16211c]">
            फ़ाइल गहरे काले रंग में बनेगी ({exportDpi({ singleInk: true, widthMm: form.widthIn * MM, heightMm: form.heightIn * MM })} DPI)।
            स्याही का रंग छापते समय चुनें।
          </p>
        )}
        <div aria-live="polite" className="mt-2 min-h-6 text-base">
          {error ? (
            <p className="text-[#9c1420]">{error}</p>
          ) : missing ? (
            <p className="text-[#9c1420]">डाउनलोड के लिए वर और वधू, दोनों के नाम लिखें।</p>
          ) : status?.fits === false ? (
            <p className="text-[#9c1420]">लिखावट इस कार्ड में नहीं आ रही। साइज़ बड़ा करें या कुछ लिखा हुआ हटाएँ।</p>
          ) : status && status.smallestPt < MIN_READABLE_PT ? (
            <p className="text-[#8a4b00]">लिखावट बहुत छोटी है ({status.smallestPt.toFixed(1)} pt)। कार्ड बड़ा करें या कुछ हटाएँ।</p>
          ) : untouched ? (
            <p className="text-[#3c4a43]">यह नमूना है। फ़ॉर्म भरते ही आपका कार्ड यहाँ दिखेगा।</p>
          ) : (
            <p className="text-[#3c4a43]">छपाई से पहले नाम, तारीख़ और मोबाइल नंबर ज़रूर मिलाएँ।</p>
          )}
        </div>
      </div>

      <form onSubmit={(e) => e.preventDefault()} className="lg:order-1">
        <Section title="छपाई का तरीका">
          <div className="grid gap-2 sm:grid-cols-2">
            <Choice selected={single} onSelect={() => pickPrint("single")} className="p-4 text-left">
              <span className="block text-xl font-bold">एक रंग</span>
              <span className="block text-base leading-snug text-[#3c4a43]">हाथ की (स्क्रीन) छपाई, साफ़ डिज़ाइन</span>
            </Choice>
            <Choice selected={!single} onSelect={() => pickPrint("multi")} className="p-4 text-left">
              <span className="block text-xl font-bold">मल्टीकलर</span>
              <span className="block text-base leading-snug text-[#3c4a43]">ऑफ़सेट या डिजिटल छपाई, रंगीन डिज़ाइन</span>
            </Choice>
          </div>
        </Section>

        <Section title="कार्ड का साइज़">
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <Choice
                key={s.label}
                selected={Math.abs(form.widthIn - s.w) < 0.005 && Math.abs(form.heightIn - s.h) < 0.005}
                onSelect={() => pickSize(s.w, s.h)}
                className="px-3 py-2 text-base font-medium"
              >
                {s.label} इंच
              </Choice>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-[1fr_1fr_auto] items-end gap-3">
            <Field label="चौड़ाई" type="number" value={size.w} onChange={(v) => typeSize({ ...size, w: v })} />
            <Field label="लंबाई" type="number" value={size.h} onChange={(v) => typeSize({ ...size, h: v })} />
            <div className="flex gap-1" role="group" aria-label="नाप">
              {(Object.keys(UNITS) as Unit[]).map((u) => (
                <Choice key={u} selected={unit === u} onSelect={() => pickUnit(u)} className="px-3 py-[7px] text-base">
                  {UNITS[u].label}
                </Choice>
              ))}
            </div>
          </div>
          {!sizeOk && (
            <p role="alert" className="mt-2 text-base text-[#9c1420]">
              चौड़ाई और लंबाई {show(MIN_SIDE_IN, unit)} से {show(MAX_SIDE_IN, unit)} {UNITS[unit].label} के बीच रखें।
            </p>
          )}
        </Section>

        <Section title="डिज़ाइन">
          <div className={`grid grid-cols-2 gap-2 ${single ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
            {DESIGNS.filter((d) => d.print === design.print).map((d) => (
              <Choice
                key={d.id}
                selected={form.design === d.id}
                onSelect={() => setForm((f) => ({ ...f, design: d.id, theme: single ? f.theme : 0 }))}
                className="p-3 text-left"
              >
                <span className="block text-lg font-bold">{d.label}</span>
                <span className="block text-sm leading-snug text-[#4c5a53]">{d.note}</span>
              </Choice>
            ))}
          </div>
          <p className="mb-2 mt-4 text-[15px] font-medium text-[#3c4a43]">{single ? "स्याही का रंग (सिर्फ़ देखने के लिए)" : "रंग"}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="रंग">
            {design.themes.map((t, i) => (
              <Choice key={t.label} selected={form.theme === i} onSelect={() => set("theme", i)} className="flex items-center gap-2 px-3 py-2 text-base">
                <span aria-hidden className="h-5 w-5 rounded-full" style={single ? { background: t.ink, boxShadow: `0 0 0 3px ${t.ground}, 0 0 0 4px #0004` } : { background: t.ground, border: "1px solid #0004" }} />
                {t.label}
              </Choice>
            ))}
          </div>
        </Section>

        <Section title="फ़ॉन्ट">
          <p className="mb-2 text-[15px] font-medium text-[#3c4a43]">वर-वधू के नाम</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {NAME_FONTS.map((f) => (
              <Choice key={f.id} label={f.label} selected={form.nameFont === f.id} onSelect={() => set("nameFont", f.id)} className="px-2 py-2">
                <span className="block whitespace-nowrap text-2xl leading-[1.6]" style={{ fontFamily: f.family, fontWeight: f.weight }}>शुभ विवाह</span>
              </Choice>
            ))}
          </div>
          <p className="mb-2 mt-4 text-[15px] font-medium text-[#3c4a43]">बाकी लिखावट</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TEXT_FONTS.map((f) => (
              <Choice key={f.id} label={f.label} selected={form.textFont === f.id} onSelect={() => set("textFont", f.id)} className="px-2 py-2">
                <span className="block whitespace-nowrap text-lg leading-[1.7]" style={{ fontFamily: f.family, fontWeight: f.weight }}>सादर निमंत्रण</span>
              </Choice>
            ))}
          </div>
        </Section>

        <Section title="कार्ड किसकी तरफ़ से है">
          <div className="flex gap-2">
            <Choice selected={form.side === "groom"} onSelect={() => set("side", "groom")} className="px-4 py-2 text-base font-medium">वर पक्ष</Choice>
            <Choice selected={form.side === "bride"} onSelect={() => set("side", "bride")} className="px-4 py-2 text-base font-medium">वधू पक्ष</Choice>
          </div>
        </Section>

        {form.side === "groom" ? [person("groom"), person("bride")] : [person("bride"), person("groom")]}

        <Section title="कार्यक्रम">
          <datalist id="event-names">{EVENT_NAMES.map((n) => <option key={n} value={n} />)}</datalist>
          <datalist id="event-times">{TIMES.map((n) => <option key={n} value={n} />)}</datalist>
          <div className="space-y-4">
            {form.events.map((e, i) => (
              <div key={e.id} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <Field label="कार्यक्रम" list="event-names" value={e.name} onChange={(v) => setEvent(e.id, { name: v })} />
                <Field label="तारीख़" type="date" value={e.date} onChange={(v) => setEvent(e.id, { date: v })} />
                <Field label="समय" list="event-times" value={e.time} placeholder="सायं 7 बजे" onChange={(v) => setEvent(e.id, { time: v })} />
                <button
                  type="button"
                  aria-label={`कार्यक्रम ${i + 1} हटाएँ`}
                  onClick={() => set("events", form.events.filter((x) => x.id !== e.id))}
                  className="h-[42px] w-[42px] rounded-md text-[#4c5a53] hover:bg-[#e9efeb] focus-visible:outline-2 focus-visible:outline-[#1d5a49]"
                >
                  <X aria-hidden className="mx-auto h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => set("events", [...form.events, { id: Math.max(0, ...form.events.map((e) => e.id)) + 1, name: "", date: "", time: "" }])}
            className="mt-3 inline-flex items-center gap-2 rounded-md px-3 py-2 text-base font-medium text-[#1d5a49] hover:bg-[#e4efe9] focus-visible:outline-2 focus-visible:outline-[#1d5a49]"
          >
            <Plus aria-hidden className="h-5 w-5" /> कार्यक्रम जोड़ें
          </button>
          <Field className="mt-3" label="विवाह स्थल" value={form.venue} onChange={(v) => set("venue", v)} />
        </Section>

        <Section title="निवेदक">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="दर्शनाभिलाषी" rows={3} value={form.hosts} placeholder="हर नाम नई लाइन में" onChange={(v) => set("hosts", v)} />
            <Field label="स्वागताकांक्षी" rows={3} value={form.welcomers} placeholder="हर नाम नई लाइन में" onChange={(v) => set("welcomers", v)} />
            <Field label="मोबाइल नंबर" value={form.phone} onChange={(v) => set("phone", v)} />
          </div>
        </Section>

        <Section title="ऊपर की लिखावट">
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-base">
              <input type="checkbox" checked={form.showGanesh} onChange={(e) => set("showGanesh", e.target.checked)} className="h-5 w-5 accent-[#1d5a49]" />
              गणेश जी का चित्र
            </label>
            <Field label="मंत्र" value={form.mantra} onChange={(v) => set("mantra", v)} />
            <Field label="श्लोक" rows={2} value={form.shlok} onChange={(v) => set("shlok", v)} />
            <Field label="निमंत्रण संदेश" rows={3} value={form.message} onChange={(v) => set("message", v)} />
          </div>
        </Section>
      </form>
    </main>
  );
}
