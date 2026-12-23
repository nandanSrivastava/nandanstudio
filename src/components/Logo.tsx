import icon from "@/app/icon.svg";

/** Same drawing as the browser tab icon, so both change together. Decorative: the name sits beside it. */
export default function Logo({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a tiny SVG gains nothing from the image optimizer
  return <img src={icon.src} alt="" width={40} height={40} className={className} />;
}
