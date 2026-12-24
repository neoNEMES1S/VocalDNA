export const modes = ["Sing a song", "Speak naturally", "Freestyle"] as const;
export type Mode = (typeof modes)[number];
export const prompts = [
  {
    title: "Morning hum",
    mode: modes[2],
    hint: "Hum a comfortable note. Let it rise and fall gently.",
  },
  {
    title: "City lights",
    mode: modes[1],
    hint: "Describe your city after dark to a friend who has never visited.",
  },
  {
    title: "Monsoon melody",
    mode: modes[0],
    hint: "Sing an original tune inspired by the sound of rain.",
  },
];
type Track = { title: string; artist: string; language: string; alias: string };
interface Catalogue {
  source: "demo" | "licensed";
  search: (term: string, language: string) => Track[];
}
const examples: Track[] = [
  {
    title: "Husn",
    artist: "Anuv Jain",
    language: "Hindi",
    alias: "हुस्न अनुव जैन",
  },
  {
    title: "Satranga",
    artist: "Arijit Singh",
    language: "Hindi",
    alias: "सतरंगा अरिजीत सिंह",
  },
  { title: "Ink & Sky", artist: "Luna June", language: "English", alias: "" },
  { title: "Chann", artist: "Noor K", language: "Punjabi", alias: "ਚੰਨ" },
];
export const demo: Catalogue = {
  source: "demo",
  search: (term, language) =>
    examples.filter(
      (t) =>
        (language === "All" || language === t.language) &&
        [t.title, t.artist, t.alias]
          .join(" ")
          .normalize()
          .toLowerCase()
          .includes(term.trim().normalize().toLowerCase()),
    ),
};
// No production adapter is enabled until rights and validation have been reviewed.
export const capabilities = {
  catalogue: {
    enabled: false,
    reason:
      "Live search needs a licensed catalogue. Try an original recording or explore sample titles.",
  },
  lyrics: {
    enabled: false,
    reason: "Lyrics, backing tracks and verified sections are unavailable.",
  },
  expression: {
    enabled: false,
    reason: "No validated expression model for this recording.",
  },
  perception: {
    enabled: false,
    reason: "No validated listener ratings available.",
  },
  matching: {
    enabled: false,
    reason: "Artist comparisons need rights-cleared recordings and validation.",
  },
} as const;
export const messages = {
  en: {
    home: "Discover",
    search: "Search",
    studio: "Record",
    results: "My DNA",
    hero: "Every voice|has a story.",
    cta: "Discover my voice",
    modes: "Choose your experience",
    prompt: "Try a prompt",
  },
  hi: {
    home: "खोजें",
    search: "तलाश",
    studio: "रिकॉर्ड",
    results: "मेरा DNA",
    hero: "हर आवाज़ की|एक कहानी है।",
    cta: "अपनी आवाज़ जानें",
    modes: "अपना अनुभव चुनें",
    prompt: "कुछ आज़माएँ",
  },
  ur: {
    home: "دریافت",
    search: "تلاش",
    studio: "ریکارڈ",
    results: "میرا DNA",
    hero: "ہر آواز کی|ایک کہانی ہے۔",
    cta: "اپنی آواز جانیں",
    modes: "اپنا تجربہ چنیں",
    prompt: "کچھ آزمائیں",
  },
};
export type Locale = keyof typeof messages;
export function resolveLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const code = language.toLowerCase().split("-")[0];
    if (code === "ur" || code === "hi" || code === "en") return code;
  }
  return "en";
}
