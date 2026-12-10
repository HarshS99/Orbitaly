import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { DailyDigest, UserPreference } from "@/models";
import { syncAndFetchNews } from "@/services/news-provider";
import { buildHoroscopeReading } from "@/services/astrology/interpretations";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const langParam = searchParams.get("language") === "hi" ? "hi" : "en";
  const signParam = (searchParams.get("sign") || "aries").toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  const actor = await getAuthenticatedActor();
  const db = await connectDB();

  let language: "en" | "hi" = langParam;
  let zodiacSign = signParam;
  let interests: string[] = [];

  if (actor && db) {
    const pref = await UserPreference.findOne({ userId: actor.id }).lean();
    if (pref) {
      language = searchParams.get("language")
        ? langParam
        : (pref.language as "en" | "hi") || "en";
      zodiacSign = searchParams.get("sign")
        ? signParam
        : pref.zodiacSign || "aries";
      interests = pref.interests || [];
    }
  }

  const { items, isLive } = await syncAndFetchNews();
  const personalizedTop =
    interests.length > 0
      ? [...items].sort((a, b) => {
          const aMatch = interests.includes(a.category) ? 1 : 0;
          const bMatch = interests.includes(b.category) ? 1 : 0;
          return bMatch - aMatch;
        })
      : items;

  const topStories = personalizedTop.slice(0, 4).map((i) => ({
    title: language === "hi" && i.headlineHi ? i.headlineHi : i.headline,
    category: i.category,
    sourceName: i.sourceName,
    url: i.sourceUrl,
  }));

  const techHighlights = items
    .filter((i) => i.category === "Technology")
    .slice(0, 3)
    .map((i) => ({
      title: language === "hi" && i.headlineHi ? i.headlineHi : i.headline,
      sourceName: i.sourceName,
      url: i.sourceUrl,
    }));

  const businessUpdates = items
    .filter((i) => i.category === "Business")
    .slice(0, 3)
    .map((i) => ({
      title: language === "hi" && i.headlineHi ? i.headlineHi : i.headline,
      sourceName: i.sourceName,
      url: i.sourceUrl,
    }));

  const horoscope = buildHoroscopeReading({
    sign: zodiacSign,
    period: "daily",
    language,
  });

  if (actor && db) {
    await DailyDigest.findOneAndUpdate(
      { userId: actor.id, digestDate: today, language },
      {
        $set: {
          zodiacSign,
          topStories,
          techHighlights,
          businessUpdates,
          horoscopeSummary: horoscope.overview,
        },
      },
      { upsert: true }
    );
  }

  return NextResponse.json({
    digest: {
      date: today,
      language,
      zodiacSign,
      topStories,
      techHighlights,
      businessUpdates,
      horoscope,
      isLiveNews: isLive,
    },
  });
}
