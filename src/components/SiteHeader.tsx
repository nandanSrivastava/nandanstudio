"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";

const LINKS = [
  { href: "/", label: "शादी कार्ड" },
  { href: "/photo", label: "फ़ोटो एडिटर" },
];

export default function SiteHeader() {
  const path = usePathname();
  return (
    <header className="border-b border-[#d5ddd7] bg-white">
      <div className="mx-auto flex max-w-[1550px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 text-lg font-bold text-[#16211c]">
          <Logo className="h-10 w-10" />
          Nandan Digital Studio
        </Link>
        <nav aria-label="मुख्य" className="flex gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path === l.href ? "page" : undefined}
              className={`rounded-md px-3 py-2 text-base font-medium ${
                path === l.href ? "bg-[#1d5a49] text-white" : "text-[#3c4a43] hover:bg-[#e9efeb]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
