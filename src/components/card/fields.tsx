"use client";

import { useId } from "react";

const box =
  "w-full rounded-md border border-[#b9c5be] bg-white px-3 py-2 text-base text-[#16211c] placeholder:text-[#7b8a82] focus:border-[#1d5a49] focus:outline-2 focus:outline-offset-1 focus:outline-[#1d5a49]";

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  type?: string;
  list?: string;
  className?: string;
}

export function Field({ label, value, onChange, placeholder, rows, type = "text", list, className = "" }: Props) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[15px] font-medium text-[#3c4a43]">
        {label}
      </label>
      {rows ? (
        <textarea id={id} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={box} />
      ) : (
        <input id={id} type={type} list={list} value={value} placeholder={placeholder} autoComplete="off" onChange={(e) => onChange(e.target.value)} className={box} />
      )}
    </div>
  );
}

export function Choice({
  selected, onSelect, children, className = "", label,
}: { selected: boolean; onSelect: () => void; children: React.ReactNode; className?: string; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onSelect}
      className={`rounded-md border-2 text-[#16211c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5a49] ${
        selected ? "border-[#1d5a49] bg-[#e4efe9]" : "border-[#d5ddd7] bg-white hover:border-[#8fa59a]"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-[#d5ddd7] py-6 first:border-t-0 first:pt-0">
      <h2 className="mb-4 text-xl font-bold text-[#16211c]">{title}</h2>
      {children}
    </section>
  );
}
