// Free (OFL) Devanagari display and text faces. next/font downloads them at build time and serves
// them from this site; preload is off so only the faces a card uses are fetched.
import {
  Amita, Arya, Baloo_2, Gotu, Jaini, Kalam, Khand, Laila, Martel, Mukta, Rozha_One,
  Tillana, Tiro_Devanagari_Hindi, Yatra_One,
} from "next/font/google";

const yatra = Yatra_One({ weight: "400", subsets: ["devanagari", "latin"], preload: false });
const rozha = Rozha_One({ weight: "400", subsets: ["devanagari", "latin"], preload: false });
const jaini = Jaini({ weight: "400", subsets: ["devanagari", "latin"], preload: false });
const amita = Amita({ weight: "700", subsets: ["devanagari", "latin"], preload: false });
const tillana = Tillana({ weight: "700", subsets: ["devanagari", "latin"], preload: false });
const kalam = Kalam({ weight: "700", subsets: ["devanagari", "latin"], preload: false });
const arya = Arya({ weight: "700", subsets: ["devanagari", "latin"], preload: false });
const baloo = Baloo_2({ weight: "700", subsets: ["devanagari", "latin"], preload: false });
const khand = Khand({ weight: "600", subsets: ["devanagari", "latin"], preload: false });
const laila = Laila({ weight: ["500", "700"], subsets: ["devanagari", "latin"], preload: false });
const mukta = Mukta({ weight: ["500", "700"], subsets: ["devanagari", "latin"], preload: false });
const martel = Martel({ weight: ["600", "800"], subsets: ["devanagari", "latin"], preload: false });
const gotu = Gotu({ weight: "400", subsets: ["devanagari", "latin"], preload: false });
const tiro = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["devanagari", "latin"], preload: false });

export interface CardFont {
  id: string;
  label: string;
  family: string;
  weight: number;
  bold: number;
}

const face = (id: string, label: string, f: { style: { fontFamily: string } }, weight: number, bold = weight): CardFont =>
  // Only the real face: next/font also lists a local Times New Roman fallback, and where that is not
  // installed (Linux, Android) document.fonts.load() rejects for the whole list.
  ({ id, label, family: f.style.fontFamily.split(",")[0], weight, bold });

export const NAME_FONTS: CardFont[] = [
  face("yatra", "यात्रा", yatra, 400),
  face("rozha", "रोज़ा", rozha, 400),
  face("jaini", "जैनी", jaini, 400),
  face("amita", "अमिता", amita, 700),
  face("tillana", "तिल्लाना", tillana, 700),
  face("kalam", "कलम", kalam, 700),
  face("arya", "आर्या", arya, 700),
  face("baloo", "बालू", baloo, 700),
  face("khand", "खंड", khand, 600),
];

export const TEXT_FONTS: CardFont[] = [
  face("laila", "लैला", laila, 500, 700),
  face("mukta", "मुक्ता", mukta, 500, 700),
  face("martel", "मार्टेल", martel, 600, 800),
  face("gotu", "गोटू", gotu, 400),
  face("tiro", "तीरो", tiro, 400),
];

export const findFont = (list: CardFont[], id: string) => list.find((f) => f.id === id) ?? list[0];

/** Canvas draws with a fallback face, without any error, if a web font has not arrived yet. */
export async function loadCardFonts(name: CardFont, text: CardFont): Promise<void> {
  const sample = "शुभ विवाह ॥ Abc 123";
  const loaded = await Promise.all([
    document.fonts.load(`${name.weight} 40px ${name.family}`, sample),
    document.fonts.load(`${text.weight} 40px ${text.family}`, sample),
    document.fonts.load(`${text.bold} 40px ${text.family}`, sample),
  ]);
  if (loaded.some((faces) => faces.length === 0)) throw new Error("font not available");
}
