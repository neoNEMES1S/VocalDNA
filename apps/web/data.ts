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
export const languageNames = {
  mr: "मराठी",
  gu: "ગુજરાતી",
  ml: "മലയാളം",
  kn: "ಕನ್ನಡ",
  es: "Español",
  ko: "한국어",
  ja: "日本語",
  ar: "العربية",
  fr: "Français",
  zh: "中文",
  pt: "Português",
  de: "Deutsch",
  it: "Italiano",
  en: "English",
  hi: "हिन्दी",
  "hi-Latn": "Hinglish",
  pa: "ਪੰਜਾਬੀ",
  ur: "اردو",
  ta: "தமிழ்",
  te: "తెలుగు",
  bn: "বাংলা",
};
export const messages = {
  mr: {
    home: "शोधा",
    search: "शोध",
    studio: "रेकॉर्ड",
    results: "माझे DNA",
    hero: "प्रत्येक आवाजाची|एक गोष्ट आहे.",
    cta: "माझा आवाज जाणून घ्या",
    modes: "तुमचा अनुभव निवडा",
    prompt: "करून पाहा",
  },
  gu: {
    home: "શોધો",
    search: "શોધ",
    studio: "રેકોર્ડ",
    results: "મારું DNA",
    hero: "દરેક અવાજની|એક વાર્તા છે.",
    cta: "મારો અવાજ જાણો",
    modes: "તમારો અનુભવ પસંદ કરો",
    prompt: "અજમાવી જુઓ",
  },
  ml: {
    home: "കണ്ടെത്തുക",
    search: "തിരയുക",
    studio: "റെക്കോർഡ്",
    results: "എന്റെ DNA",
    hero: "ഓരോ ശബ്ദത്തിനും|ഒരു കഥയുണ്ട്.",
    cta: "എന്റെ ശബ്ദം അറിയുക",
    modes: "നിങ്ങളുടെ അനുഭവം തിരഞ്ഞെടുക്കുക",
    prompt: "പരീക്ഷിക്കുക",
  },
  kn: {
    home: "ಅನ್ವೇಷಿಸಿ",
    search: "ಹುಡುಕಿ",
    studio: "ರೆಕಾರ್ಡ್",
    results: "ನನ್ನ DNA",
    hero: "ಪ್ರತಿ ಧ್ವನಿಗೂ|ಒಂದು ಕಥೆ ಇದೆ.",
    cta: "ನನ್ನ ಧ್ವನಿ ತಿಳಿಯಿರಿ",
    modes: "ನಿಮ್ಮ ಅನುಭವ ಆಯ್ಕೆಮಾಡಿ",
    prompt: "ಪ್ರಯತ್ನಿಸಿ",
  },
  es: {
    home: "Explorar",
    search: "Buscar",
    studio: "Grabar",
    results: "Mi ADN",
    hero: "Cada voz tiene|una historia.",
    cta: "Descubrir mi voz",
    modes: "Elige tu experiencia",
    prompt: "Prueba una idea",
  },
  ko: {
    home: "탐색",
    search: "검색",
    studio: "녹음",
    results: "내 DNA",
    hero: "모든 목소리에는|이야기가 있어요.",
    cta: "내 목소리 찾기",
    modes: "체험 선택",
    prompt: "주제를 골라 보세요",
  },
  ja: {
    home: "発見",
    search: "検索",
    studio: "録音",
    results: "マイDNA",
    hero: "どの声にも|物語がある。",
    cta: "自分の声を知る",
    modes: "モードを選ぶ",
    prompt: "テーマを試す",
  },
  ar: {
    home: "استكشف",
    search: "بحث",
    studio: "تسجيل",
    results: "صوتي",
    hero: "لكل صوت|حكاية.",
    cta: "اكتشف صوتي",
    modes: "اختر تجربتك",
    prompt: "جرّب فكرة",
  },
  fr: {
    home: "Explorer",
    search: "Chercher",
    studio: "Enregistrer",
    results: "Mon ADN",
    hero: "Chaque voix a|son histoire.",
    cta: "Découvrir ma voix",
    modes: "Choisissez votre expérience",
    prompt: "Une idée à essayer",
  },
  zh: {
    home: "发现",
    search: "搜索",
    studio: "录音",
    results: "我的 DNA",
    hero: "每个声音|都有故事。",
    cta: "探索我的声音",
    modes: "选择体验",
    prompt: "试试这些主题",
  },
  pt: {
    home: "Explorar",
    search: "Buscar",
    studio: "Gravar",
    results: "Meu DNA",
    hero: "Toda voz tem|uma história.",
    cta: "Descobrir minha voz",
    modes: "Escolha sua experiência",
    prompt: "Experimente uma ideia",
  },
  de: {
    home: "Entdecken",
    search: "Suche",
    studio: "Aufnahme",
    results: "Meine DNA",
    hero: "Jede Stimme|erzählt etwas.",
    cta: "Stimme entdecken",
    modes: "Wähle dein Erlebnis",
    prompt: "Eine Idee ausprobieren",
  },
  it: {
    home: "Esplora",
    search: "Cerca",
    studio: "Registra",
    results: "Il mio DNA",
    hero: "Ogni voce ha|una storia.",
    cta: "Scopri la mia voce",
    modes: "Scegli la tua esperienza",
    prompt: "Prova uno spunto",
  },
  "hi-Latn": {
    home: "Khojo",
    search: "Search",
    studio: "Record",
    results: "Mera DNA",
    hero: "Har awaaz ki|ek kahaani.",
    cta: "Meri awaaz suno",
    modes: "Apna mode chuno",
    prompt: "Kuch try karo",
  },
  pa: {
    home: "ਖੋਜੋ",
    search: "ਭਾਲ",
    studio: "ਰਿਕਾਰਡ",
    results: "ਮੇਰਾ DNA",
    hero: "ਹਰ ਆਵਾਜ਼ ਦੀ|ਇੱਕ ਕਹਾਣੀ ਹੈ।",
    cta: "ਆਪਣੀ ਆਵਾਜ਼ ਜਾਣੋ",
    modes: "ਆਪਣਾ ਅਨੁਭਵ ਚੁਣੋ",
    prompt: "ਕੁਝ ਅਜ਼ਮਾਓ",
  },
  ta: {
    home: "கண்டறி",
    search: "தேடு",
    studio: "பதிவு",
    results: "என் DNA",
    hero: "ஒவ்வொரு குரலும்|ஒரு கதை.",
    cta: "என் குரலை அறிய",
    modes: "உங்கள் அனுபவத்தைத் தேர்ந்தெடுங்கள்",
    prompt: "முயன்று பாருங்கள்",
  },
  te: {
    home: "కనుగొను",
    search: "వెతుకు",
    studio: "రికార్డ్",
    results: "నా DNA",
    hero: "ప్రతి గొంతుకూ|ఒక కథ ఉంది.",
    cta: "నా గొంతును తెలుసుకో",
    modes: "మీ అనుభవాన్ని ఎంచుకోండి",
    prompt: "ప్రయత్నించండి",
  },
  bn: {
    home: "আবিষ্কার",
    search: "খুঁজুন",
    studio: "রেকর্ড",
    results: "আমার DNA",
    hero: "প্রতি কণ্ঠের|একটি গল্প আছে।",
    cta: "আমার কণ্ঠ জানুন",
    modes: "অভিজ্ঞতা বেছে নিন",
    prompt: "চেষ্টা করুন",
  },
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
    if (language.toLowerCase().startsWith("hi-latn")) return "hi-Latn";
    if (Object.hasOwn(messages, code)) return code as Locale;
  }
  return "en";
}
