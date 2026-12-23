import type { Metadata } from "next";
import CardMaker from "@/components/card/CardMaker";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "शादी कार्ड मेकर | Nandan Digital Studio",
  description: "साइज़ चुनें, फ़ॉर्म भरें और छपाई के लिए 300 DPI का PSD शादी कार्ड डाउनलोड करें।",
};

export default function Page() {
  return (
    <div className="card-ui min-h-screen bg-[#f4f7f5]">
      <SiteHeader />
      <CardMaker />
    </div>
  );
}
