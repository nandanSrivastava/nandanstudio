import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "शादी कार्ड मेकर | Nandan Digital Studio",
    short_name: "शादी कार्ड",
    description: "फ़ॉर्म भरें और छपाई के लिए शादी कार्ड डाउनलोड करें।",
    lang: "hi",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f7f5",
    theme_color: "#b3202a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
