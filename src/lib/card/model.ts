// The wedding card form. It lives in memory only: names and phone numbers are never stored or uploaded.

export type Side = "groom" | "bride";
/** single: one ink, printed by hand (screen printing). multi: full colour, offset or digital. */
export type PrintMode = "single" | "multi";
export type DesignId = "bel" | "rekha" | "dwar" | "text" | "mehrab" | "mithila" | "genda";

export interface Person {
  prefix: string;
  name: string;
  /** "सुपुत्र / सुपुत्री" line, exactly as it should print, e.g. "श्रीमती ... एवं श्री ..." */
  parents: string;
  grandparents: string;
  address: string;
}

export interface CardEvent {
  id: number;
  name: string;
  /** yyyy-mm-dd from the date picker; the weekday is worked out, never typed. */
  date: string;
  time: string;
}

export interface CardForm {
  widthIn: number;
  heightIn: number;
  design: DesignId;
  theme: number;
  nameFont: string;
  textFont: string;
  side: Side;
  showGanesh: boolean;
  mantra: string;
  shlok: string;
  message: string;
  groom: Person;
  bride: Person;
  events: CardEvent[];
  venue: string;
  hosts: string;
  welcomers: string;
  phone: string;
}

export const SIZES = [
  { label: "5 × 7", w: 5, h: 7 },
  { label: "6 × 8", w: 6, h: 8 },
  { label: "4 × 9", w: 4, h: 9 },
  { label: "8 × 8", w: 8, h: 8 },
  { label: "7 × 5", w: 7, h: 5 },
];

export const MIN_SIDE_IN = 3;
export const MAX_SIDE_IN = 14;

export const EVENT_NAMES = [
  "तिलक", "सगाई", "हल्दी", "मटकोर", "मेहंदी", "मंडप", "बारात प्रस्थान",
  "द्वार पूजा", "शुभ विवाह", "विदाई", "प्रीतिभोज",
];

export const TIMES = [
  "प्रातः 9 बजे", "प्रातः 11 बजे", "दोपहर 2 बजे", "सायं 5 बजे", "सायं 7 बजे", "रात्रि 8 बजे", "आपके आगमन तक",
];

const emptyPerson = (prefix: string): Person => ({
  prefix, name: "", parents: "", grandparents: "", address: "",
});

export const emptyForm = (): CardForm => ({
  widthIn: 5,
  heightIn: 7,
  design: "rekha",
  theme: 0,
  nameFont: "yatra",
  textFont: "laila",
  side: "groom",
  showGanesh: true,
  mantra: "॥ श्री गणेशाय नमः ॥",
  shlok: "वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।\nनिर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥",
  message:
    "ईश्वर की असीम कृपा से हमारे परिवार में यह शुभ अवसर आया है। आप सपरिवार पधारकर वर-वधू को अपना आशीर्वाद प्रदान करें।",
  groom: emptyPerson("चि०"),
  bride: emptyPerson("आयु०"),
  events: [{ id: 1, name: "शुभ विवाह", date: "", time: "" }],
  venue: "",
  hosts: "",
  welcomers: "",
  phone: "",
});

/** Shown until the first detail is typed, so a design can be judged before filling the form. */
export const SAMPLE: Pick<
  CardForm,
  "groom" | "bride" | "events" | "venue" | "hosts" | "welcomers" | "phone"
> = {
  groom: {
    prefix: "चि०", name: "वर का नाम", parents: "श्रीमती माता का नाम एवं श्री पिता का नाम",
    grandparents: "श्री दादा जी का नाम", address: "गाँव, थाना, ज़िला",
  },
  bride: {
    prefix: "आयु०", name: "वधू का नाम", parents: "श्रीमती माता का नाम एवं श्री पिता का नाम",
    grandparents: "", address: "गाँव, थाना, ज़िला",
  },
  events: [
    { id: 1, name: "हल्दी", date: "2027-02-12", time: "प्रातः 9 बजे" },
    { id: 2, name: "तिलक", date: "2027-02-13", time: "सायं 5 बजे" },
    { id: 3, name: "शुभ विवाह", date: "2027-02-14", time: "रात्रि 8 बजे" },
  ],
  venue: "विवाह भवन का नाम, मुख्य सड़क, शहर",
  hosts: "परिवार के बड़ों के नाम\nएवं समस्त परिवार",
  welcomers: "स्वागत करने वालों के नाम",
  phone: "00000 00000",
};

/** True until the customer's own details are entered. */
export function isUntouched(f: CardForm): boolean {
  const p = (x: Person) => x.name + x.parents + x.grandparents + x.address;
  return !(
    p(f.groom) + p(f.bride) + f.venue + f.hosts + f.welcomers + f.phone +
    f.events.map((e) => e.date + e.time).join("")
  ).trim();
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Intl.DateTimeFormat("hi-IN-u-nu-latn", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}
