export const SITE_CONFIG = {
  name: "Orbitly",
  tagline: "Discover the world. Explore your universe.",
  description:
    "Orbitly combines verified 60-word editorial news, astronomical Kundli & horoscope insights, and intelligent AI assistance in English and Hindi.",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  supportEmail: "support@orbitly.app",
  colors: {
    navy: "#102A43",
    teal: "#0F766E",
    gold: "#D6A84B",
    background: "#F5F7F4",
    white: "#FFFFFF",
    text: "#172B3A",
    secondaryText: "#64748B",
  },
} as const;

export const NEWS_CATEGORIES = [
  "India",
  "World",
  "Technology",
  "Business",
  "Politics",
  "Sports",
  "Science",
  "Entertainment",
  "Education",
  "Health",
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export const ZODIAC_SIGNS = [
  { id: "aries", name: "Aries", hi: "मेष", symbol: "♈", dates: "Mar 21 - Apr 19", element: "Fire", ruler: "Mars" },
  { id: "taurus", name: "Taurus", hi: "वृषभ", symbol: "♉", dates: "Apr 20 - May 20", element: "Earth", ruler: "Venus" },
  { id: "gemini", name: "Gemini", hi: "मिथुन", symbol: "♊", dates: "May 21 - Jun 20", element: "Air", ruler: "Mercury" },
  { id: "cancer", name: "Cancer", hi: "कर्क", symbol: "♋", dates: "Jun 21 - Jul 22", element: "Water", ruler: "Moon" },
  { id: "leo", name: "Leo", hi: "सिंह", symbol: "♌", dates: "Jul 23 - Aug 22", element: "Fire", ruler: "Sun" },
  { id: "virgo", name: "Virgo", hi: "कन्या", symbol: "♍", dates: "Aug 23 - Sep 22", element: "Earth", ruler: "Mercury" },
  { id: "libra", name: "Libra", hi: "तुला", symbol: "♎", dates: "Sep 23 - Oct 22", element: "Air", ruler: "Venus" },
  { id: "scorpio", name: "Scorpio", hi: "वृश्चिक", symbol: "♏", dates: "Oct 23 - Nov 21", element: "Water", ruler: "Mars" },
  { id: "sagittarius", name: "Sagittarius", hi: "धनु", symbol: "♐", dates: "Nov 22 - Dec 21", element: "Fire", ruler: "Jupiter" },
  { id: "capricorn", name: "Capricorn", hi: "मकर", symbol: "♑", dates: "Dec 22 - Jan 19", element: "Earth", ruler: "Saturn" },
  { id: "aquarius", name: "Aquarius", hi: "कुंभ", symbol: "♒", dates: "Jan 20 - Feb 18", element: "Air", ruler: "Saturn" },
  { id: "pisces", name: "Pisces", hi: "मीन", symbol: "♓", dates: "Feb 19 - Mar 20", element: "Water", ruler: "Jupiter" },
] as const;

export type ZodiacSignId = (typeof ZODIAC_SIGNS)[number]["id"];
