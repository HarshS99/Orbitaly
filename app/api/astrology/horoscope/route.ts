import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { jsonError } from "@/lib/security";
import { buildHoroscopeReading, type HoroscopePeriod } from "@/services/astrology/interpretations";
import { Horoscope } from "@/models";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sign = (searchParams.get("sign") || "aries").toLowerCase();
  const periodParam = searchParams.get("period") || "daily";
  const period: HoroscopePeriod = ["daily", "weekly", "monthly", "yearly"].includes(periodParam)
    ? (periodParam as HoroscopePeriod)
    : "daily";
  const language = searchParams.get("language") === "hi" ? "hi" : "en";

  const reading = buildHoroscopeReading({ sign, period, language });

  return NextResponse.json({
    horoscope: reading,
    disclaimer:
      "Presented as traditional and cultural interpretation, not scientifically proven prediction.",
  });
}

const saveSchema = z.object({
  sign: z.string().min(2),
  period: z.enum(["daily", "weekly", "monthly", "yearly"]),
  language: z.enum(["en", "hi"]).default("en"),
});

export async function POST(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required to save horoscopes", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid horoscope payload", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const reading = buildHoroscopeReading(parsed.data);

  const saved = await Horoscope.findOneAndUpdate(
    {
      userId: actor.id,
      sign: reading.sign,
      period: reading.period,
      periodKey: reading.periodKey,
      language: reading.language,
    },
    {
      $set: {
        overview: reading.overview,
        career: reading.career,
        relationships: reading.relationships,
        wellness: reading.wellness,
        luckyColor: reading.luckyColor,
        luckyNumber: reading.luckyNumber,
        planetaryTransitNote: reading.planetaryTransitNote,
        isSavedByUser: true,
      },
    },
    { upsert: true, new: true }
  ).lean();

  return NextResponse.json({ saved, message: "Horoscope saved to your collection" }, { status: 201 });
}
