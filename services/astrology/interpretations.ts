import { ZODIAC_SIGNS } from "@/config/site";
import { getCurrentPlanetarySummary } from "./ephemeris";

export type HoroscopePeriod = "daily" | "weekly" | "monthly" | "yearly";

const ELEMENT_THEMES: Record<string, { focusEn: string; focusHi: string; colors: string[] }> = {
  Fire: {
    focusEn: "decisive leadership, creative initiative, and mindful pacing",
    focusHi: "निर्णायक नेतृत्व, रचनात्मक पहल और संतुलित गति",
    colors: ["Warm Saffron", "Deep Gold", "Coral Ivory"],
  },
  Earth: {
    focusEn: "steady financial planning, craft mastery, and grounded routines",
    focusHi: "स्थिर वित्तीय योजना, कार्य कौशल और संतुलित दिनचर्या",
    colors: ["Sage Green", "Ocean Teal", "Warm Sand"],
  },
  Air: {
    focusEn: "clear communication, collaborative learning, and fresh ideas",
    focusHi: "स्पष्ट संवाद, सहयोगात्मक अध्ययन और नए विचार",
    colors: ["Harbor Teal", "Sky Slate", "Ivory White"],
  },
  Water: {
    focusEn: "emotional clarity, intuitive reflection, and supportive bonds",
    focusHi: "भावनात्मक स्पष्टता, अंतर्दृष्टि और सहयोगी संबंध",
    colors: ["Seafoam Teal", "Pearl White", "Golden Amber"],
  },
};

function seededHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getPeriodKey(period: HoroscopePeriod, date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  if (period === "daily") return `${y}-${m}-${d}`;
  if (period === "weekly") {
    const startOfYear = new Date(Date.UTC(y, 0, 1));
    const week = Math.ceil(((date.getTime() - startOfYear.getTime()) / 86400000 + 1) / 7);
    return `${y}-W${String(week).padStart(2, "0")}`;
  }
  if (period === "monthly") return `${y}-${m}`;
  return `${y}`;
}

export function buildHoroscopeReading(params: {
  sign: string;
  period: HoroscopePeriod;
  language: "en" | "hi";
}) {
  const signMeta =
    ZODIAC_SIGNS.find((z) => z.id === params.sign.toLowerCase()) || ZODIAC_SIGNS[0];
  const periodKey = getPeriodKey(params.period);
  const seed = seededHash(`${signMeta.id}:${params.period}:${periodKey}`);
  const theme = ELEMENT_THEMES[signMeta.element];
  const luckyColor = theme.colors[seed % theme.colors.length];
  const luckyNumber = (seed % 9) + 1;
  const transitNote = getCurrentPlanetarySummary();

  if (params.language === "hi") {
    return {
      sign: signMeta.id,
      signName: signMeta.hi,
      symbol: signMeta.symbol,
      period: params.period,
      periodKey,
      language: "hi" as const,
      overview: `${signMeta.hi} (${signMeta.name}) राशि के लिए इस ${
        params.period === "daily"
          ? "दिन"
          : params.period === "weekly"
          ? "सप्ताह"
          : params.period === "monthly"
          ? "माह"
          : "वर्ष"
      } में ${theme.focusHi} पर ध्यान देना लाभकारी रहेगा। ${signMeta.ruler} के पारंपरिक प्रभाव से सोच में स्पष्टता आएगी।`,
      career: `कार्यक्षेत्र में प्राथमिकताएं तय करें और सहकर्मियों से तथ्य-आधारित संवाद रखें। जल्दबाज़ी में बड़े वित्तीय निर्णय लेने से बचें।`,
      relationships: `परिवार और मित्रों के साथ धैर्यपूर्ण बातचीत से पुराने मतभेद सुलझ सकते हैं। सुनने को प्राथमिकता दें।`,
      wellness: `नियमित विश्राम, पर्याप्त जल और हल्का व्यायाम आपकी ऊर्जा को संतुलित रखने में सहायक रहेंगे।`,
      luckyColor,
      luckyNumber,
      planetaryTransitNote: transitNote,
    };
  }

  const horizonLabel =
    params.period === "daily"
      ? "Today"
      : params.period === "weekly"
      ? "This week"
      : params.period === "monthly"
      ? "This month"
      : "This year";

  return {
    sign: signMeta.id,
    signName: signMeta.name,
    symbol: signMeta.symbol,
    period: params.period,
    periodKey,
    language: "en" as const,
    overview: `${horizonLabel} favors ${theme.focusEn} for ${signMeta.name} natives. Guided traditionally by ${signMeta.ruler} and your ${signMeta.element} element temperament, steady choices outperform impulsive leaps.`,
    career: `Focus on finishing high-leverage work before taking on new commitments. Document agreements clearly and lean on trusted peers for second opinions.`,
    relationships: `Warm, unhurried conversations strengthen harmony at home. Express appreciation directly rather than assuming others already know.`,
    wellness: `Protect sleep rhythm, hydrate steadily, and take short screen-free breaks to reset mental focus.`,
    luckyColor,
    luckyNumber,
    planetaryTransitNote: transitNote,
  };
}

export function calculateZodiacCompatibility(signAId: string, signBId: string) {
  const a = ZODIAC_SIGNS.find((z) => z.id === signAId.toLowerCase()) || ZODIAC_SIGNS[0];
  const b = ZODIAC_SIGNS.find((z) => z.id === signBId.toLowerCase()) || ZODIAC_SIGNS[4];

  const idxA = ZODIAC_SIGNS.findIndex((z) => z.id === a.id);
  const idxB = ZODIAC_SIGNS.findIndex((z) => z.id === b.id);
  const diff = Math.abs(idxA - idxB);
  const angularStep = Math.min(diff, 12 - diff);

  let baseScore = 22;
  let relationshipDynamic = "Complementary growth";

  if (a.element === b.element) {
    baseScore = 30;
    relationshipDynamic = "Natural elemental harmony and shared instincts";
  } else if (
    (a.element === "Fire" && b.element === "Air") ||
    (a.element === "Air" && b.element === "Fire") ||
    (a.element === "Earth" && b.element === "Water") ||
    (a.element === "Water" && b.element === "Earth")
  ) {
    baseScore = 28;
    relationshipDynamic = "Supportive synergy balancing energy and perspective";
  } else if (angularStep === 3 || angularStep === 6) {
    baseScore = 19;
    relationshipDynamic = "Dynamic tension that thrives on mutual patience";
  }

  const gunaScore = Math.min(36, Math.max(14, baseScore + ((idxA + idxB) % 5)));
  const percentage = Math.round((gunaScore / 36) * 100);

  return {
    signA: a,
    signB: b,
    gunaScore,
    maxScore: 36,
    percentage,
    relationshipDynamic,
    communicationScore: Math.min(100, percentage + 4),
    emotionalScore: Math.min(100, Math.max(52, percentage - 3)),
    longTermScore: Math.min(100, percentage + 2),
    guidance: `${a.name} (${a.element}) and ${b.name} (${b.element}) thrive when ${a.ruler} drive meets ${b.ruler} perspective. Presented as cultural zodiac tradition rather than deterministic science.`,
  };
}

function reduceToSingleOrMaster(num: number): number {
  let n = num;
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
    n = String(n)
      .split("")
      .reduce((acc, d) => acc + Number(d), 0);
  }
  return n;
}

const PYTHAGOREAN_MAP: Record<string, number> = {
  a: 1, j: 1, s: 1,
  b: 2, k: 2, t: 2,
  c: 3, l: 3, u: 3,
  d: 4, m: 4, v: 4,
  e: 5, n: 5, w: 5,
  f: 6, o: 6, x: 6,
  g: 7, p: 7, y: 7,
  h: 8, q: 8, z: 8,
  i: 9, r: 9,
};

const NUMBER_ARCHETYPES: Record<number, { title: string; traits: string }> = {
  1: { title: "The Pioneer", traits: "Independent initiative, original thinking, leadership." },
  2: { title: "The Harmonizer", traits: "Diplomacy, empathy, partnership, intuitive balance." },
  3: { title: "The Communicator", traits: "Creative expression, optimism, storytelling." },
  4: { title: "The Builder", traits: "Structure, discipline, practical reliability." },
  5: { title: "The Explorer", traits: "Adaptability, curiosity, freedom, rapid learning." },
  6: { title: "The Nurturer", traits: "Responsibility, hospitality, care for community." },
  7: { title: "The Seeker", traits: "Analytical depth, contemplation, research focus." },
  8: { title: "The Steward", traits: "Organization, executive judgment, material stewardship." },
  9: { title: "The Humanitarian", traits: "Compassion, broad perspective, service." },
  11: { title: "Master Intuitive", traits: "Heightened insight, visionary inspiration." },
  22: { title: "Master Architect", traits: "Large-scale practical execution and civic impact." },
  33: { title: "Master Teacher", traits: "Mentorship, healing presence, selfless guidance." },
};

export function calculateNumerology(fullName: string, dateOfBirth: string) {
  const digits = dateOfBirth.replace(/\D/g, "").split("").map(Number);
  const lifePath = reduceToSingleOrMaster(digits.reduce((a, b) => a + b, 0) || 1);

  const dayDigits = (dateOfBirth.split("-")[2] || "01").split("").map(Number);
  const birthdayNumber = reduceToSingleOrMaster(dayDigits.reduce((a, b) => a + b, 0) || 1);

  const letters = fullName.toLowerCase().replace(/[^a-z]/g, "").split("");
  const expressionSum = letters.reduce((acc, ch) => acc + (PYTHAGOREAN_MAP[ch] || 0), 0) || 1;
  const expressionNumber = reduceToSingleOrMaster(expressionSum);

  const vowels = new Set(["a", "e", "i", "o", "u"]);
  const soulSum =
    letters.filter((c) => vowels.has(c)).reduce((acc, ch) => acc + (PYTHAGOREAN_MAP[ch] || 0), 0) ||
    1;
  const soulUrgeNumber = reduceToSingleOrMaster(soulSum);

  return {
    fullName,
    dateOfBirth,
    lifePath: {
      number: lifePath,
      ...(NUMBER_ARCHETYPES[lifePath] || NUMBER_ARCHETYPES[1]),
    },
    expressionNumber: {
      number: expressionNumber,
      ...(NUMBER_ARCHETYPES[expressionNumber] || NUMBER_ARCHETYPES[1]),
    },
    soulUrgeNumber: {
      number: soulUrgeNumber,
      ...(NUMBER_ARCHETYPES[soulUrgeNumber] || NUMBER_ARCHETYPES[1]),
    },
    birthdayNumber: {
      number: birthdayNumber,
      ...(NUMBER_ARCHETYPES[birthdayNumber] || NUMBER_ARCHETYPES[1]),
    },
    disclaimer:
      "Numerology is presented as a traditional symbolic reflection system, not empirical science.",
  };
}
