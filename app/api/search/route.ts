import { NextResponse } from "next/server";
import { NEWS_CATEGORIES, ZODIAC_SIGNS } from "@/config/site";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { escapeRegex } from "@/lib/utils";
import { NewsArticle, SearchHistory, UserPreference } from "@/models";
import { DEMO_FALLBACK_ARTICLES } from "@/services/news-provider";
import { SUPPORT_FAQS } from "@/services/support/faq";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (!q) {
    return NextResponse.json({
      query: "",
      articles: [],
      categories: [],
      astrology: [],
      help: [],
    });
  }

  const lower = q.toLowerCase();
  const db = await connectDB();

  let articles: unknown[] = [];
  if (db) {
    const regex = new RegExp(escapeRegex(q), "i");
    articles = await NewsArticle.find({
      moderationStatus: "approved",
      $or: [{ headline: regex }, { summary: regex }, { category: regex }, { sourceName: regex }],
    })
      .sort({ publishedAt: -1 })
      .limit(12)
      .lean();
  }

  if (articles.length === 0) {
    articles = DEMO_FALLBACK_ARTICLES.filter(
      (a) =>
        a.headline.toLowerCase().includes(lower) ||
        a.summary.toLowerCase().includes(lower) ||
        a.category.toLowerCase().includes(lower)
    ).slice(0, 8);
  }

  const categories = NEWS_CATEGORIES.filter((c) => c.toLowerCase().includes(lower));

  const astrologyTools = [
    { title: "Free Vedic Kundli & Birth Chart", href: "/astrology?tab=kundli", tag: "Kundli" },
    { title: "Daily, Weekly, Monthly & Yearly Horoscopes", href: "/astrology?tab=horoscope", tag: "Horoscope" },
    { title: "Zodiac Compatibility (Guna Milan)", href: "/astrology?tab=compatibility", tag: "Compatibility" },
    { title: "Pythagorean Numerology Calculator", href: "/astrology?tab=numerology", tag: "Numerology" },
  ];

  const matchingSigns = ZODIAC_SIGNS.filter(
    (z) =>
      z.name.toLowerCase().includes(lower) ||
      z.hi.includes(q) ||
      z.element.toLowerCase().includes(lower) ||
      z.ruler.toLowerCase().includes(lower)
  ).map((z) => ({
    title: `${z.symbol} ${z.name} (${z.hi}) — ${z.dates}`,
    href: `/astrology?tab=horoscope&sign=${z.id}`,
    tag: "Zodiac",
  }));

  const matchingTools = astrologyTools.filter(
    (t) => t.title.toLowerCase().includes(lower) || t.tag.toLowerCase().includes(lower)
  );

  const help = SUPPORT_FAQS.filter(
    (f) =>
      f.question.toLowerCase().includes(lower) ||
      f.answer.toLowerCase().includes(lower) ||
      f.category.toLowerCase().includes(lower) ||
      f.keywords.some((k) => lower.includes(k) || k.includes(lower))
  ).map((f) => ({
    id: f.id,
    question: f.question,
    category: f.category,
    href: "/support",
  }));

  const actor = await getAuthenticatedActor();
  if (actor && db) {
    const pref = await UserPreference.findOne({ userId: actor.id }).lean();
    if (!pref || pref.saveSearchHistory !== false) {
      await SearchHistory.create({
        userId: actor.id,
        query: q.slice(0, 200),
        scope: "global",
      });
    }
  }

  return NextResponse.json({
    query: q,
    articles,
    categories,
    astrology: [...matchingSigns, ...matchingTools].slice(0, 8),
    help,
  });
}
