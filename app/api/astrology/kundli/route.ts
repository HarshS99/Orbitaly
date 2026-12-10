import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { generateToken, jsonError, sanitizeText } from "@/lib/security";
import { calculateBirthChart } from "@/services/astrology/ephemeris";
import { generateLLMCompletion } from "@/services/llm";
import { BirthProfile } from "@/models";

const kundliSchema = z.object({
  name: z.string().min(1).max(100),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  birthTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM 24-hour format"),
  birthPlace: z.string().min(2).max(140),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezoneOffsetMinutes: z.number().min(-720).max(840),
  timezoneName: z.string().default("Asia/Kolkata"),
  saveProfile: z.boolean().optional(),
  includeInterpretation: z.boolean().optional(),
  language: z.enum(["en", "hi"]).default("en"),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const shareToken = searchParams.get("shareToken");

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  if (shareToken) {
    const shared = await BirthProfile.findOne({ shareToken, isPublicShare: true }).lean();
    if (!shared) return jsonError("Shared astrology report not found", 404);
    return NextResponse.json({ profile: shared });
  }

  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required to view saved birth profiles", 401);

  const profiles = await BirthProfile.find({ userId: actor.id })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return NextResponse.json({ profiles });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = kundliSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid birth details", 400);
  }

  const data = parsed.data;
  const chart = calculateBirthChart({
    dateOfBirth: data.dateOfBirth,
    birthTime: data.birthTime,
    latitude: data.latitude,
    longitude: data.longitude,
    timezoneOffsetMinutes: data.timezoneOffsetMinutes,
  });

  let interpretation = "";
  let interpretationProvider: string = "local";

  if (data.includeInterpretation) {
    const summaryContext = `Ascendant (Lagna): ${chart.ascendantSign} (${chart.ascendantDegree}°)
Sun Sign (Sidereal): ${chart.sunSign}
Moon Sign (Rashi): ${chart.moonSign}
Nakshatra: ${chart.nakshatra}
Planetary Positions:
${chart.planets
  .map(
    (p) =>
      `- ${p.planet}: ${p.sign} ${p.degreeInSign}° (House ${p.house}, ${p.nakshatra} Pada ${p.pada}${p.isRetrograde ? ", Retrograde" : ""})`
  )
  .join("\n")}`;

    const fallbackText =
      data.language === "hi"
        ? `आपका लग्न ${chart.ascendantSign}, चंद्र राशि ${chart.moonSign} और जन्म नक्षत्र ${chart.nakshatra} है। पारंपरिक वैदिक ज्योतिष में सूर्य (${chart.sunSign}) आत्म-दिशा और चंद्रमा (${chart.moonSign}) भावनात्मक स्वभाव को दर्शाता है। यह सांस्कृतिक व्याख्या खगोलीय गणनाओं पर आधारित है।`
        : `Calculated Lagna (Ascendant) is ${chart.ascendantSign} at ${chart.ascendantDegree}°, with Moon in ${chart.moonSign} (${chart.nakshatra} Nakshatra) and Sun in ${chart.sunSign}. In traditional Jyotish interpretation, this combination emphasizes thoughtful leadership balanced by emotional awareness. Presented as traditional cultural interpretation, not scientific prediction.`;

    const aiRes = await generateLLMCompletion({
      systemPrompt: `You are Orbitly's traditional Vedic astrology interpreter. Write a respectful, balanced interpretation in ${
        data.language === "hi" ? "Hindi" : "English"
      } ONLY based on the exact pre-calculated planetary positions provided below. Do NOT invent or alter any coordinates, degrees, or signs. Explicitly keep the tone cultural and reflective, not deterministic.`,
      messages: [{ role: "user", content: summaryContext }],
      fallbackText,
    });
    interpretation = aiRes.content;
    interpretationProvider = aiRes.provider;
  }

  let savedProfile = null;
  if (data.saveProfile) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
      return jsonError("Please log in to save birth profiles", 401);
    }
    const db = await connectDB();
    if (!db) return jsonError("Database unavailable", 503);

    savedProfile = await BirthProfile.create({
      userId: actor.id,
      name: sanitizeText(data.name, 100),
      dateOfBirth: data.dateOfBirth,
      birthTime: data.birthTime,
      birthPlace: sanitizeText(data.birthPlace, 140),
      latitude: data.latitude,
      longitude: data.longitude,
      timezoneOffsetMinutes: data.timezoneOffsetMinutes,
      timezoneName: data.timezoneName,
      ayanamsa: chart.ayanamsa,
      ascendantSign: chart.ascendantSign,
      ascendantDegree: chart.ascendantDegree,
      sunSign: chart.sunSign,
      moonSign: chart.moonSign,
      nakshatra: chart.nakshatra,
      planets: chart.planets,
      houses: chart.houses,
      engineUsed: chart.engineUsed,
      shareToken: generateToken(12),
      isPublicShare: false,
    });
  }

  return NextResponse.json({
    chart,
    interpretation,
    interpretationProvider,
    savedProfile,
    disclaimer:
      "Astronomical coordinates are computed deterministically; interpretations reflect traditional and cultural astrology rather than scientifically proven prediction.",
  });
}

export async function PATCH(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  let body: { profileId?: string; isPublicShare?: boolean };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  if (!body.profileId) return jsonError("profileId is required", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const profile = await BirthProfile.findOneAndUpdate(
    { _id: body.profileId, userId: actor.id },
    { $set: { isPublicShare: Boolean(body.isPublicShare) } },
    { new: true }
  ).lean();

  if (!profile) return jsonError("Birth profile not found", 404);
  return NextResponse.json({ profile });
}
