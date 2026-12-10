import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { NewsArticle } from "@/models";
import { DEMO_FALLBACK_ARTICLES } from "@/services/news-provider";
import { escapeRegex } from "@/lib/utils";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const category = searchParams.get("category");

  if (!q) {
    return NextResponse.json({ articles: [], query: "" });
  }

  const db = await connectDB();
  if (db) {
    const regex = new RegExp(escapeRegex(q), "i");
    const docs = await NewsArticle.find({
      moderationStatus: "approved",
      ...(category ? { category } : {}),
      $or: [{ headline: regex }, { summary: regex }, { sourceName: regex }, { category: regex }],
    })
      .sort({ publishedAt: -1 })
      .limit(25)
      .lean();

    if (docs.length > 0) {
      return NextResponse.json({ articles: docs, query: q });
    }
  }

  const lower = q.toLowerCase();
  const matches = DEMO_FALLBACK_ARTICLES.filter(
    (a) =>
      (!category || a.category === category) &&
      (a.headline.toLowerCase().includes(lower) ||
        a.summary.toLowerCase().includes(lower) ||
        a.category.toLowerCase().includes(lower) ||
        a.sourceName.toLowerCase().includes(lower))
  );

  return NextResponse.json({ articles: matches, query: q });
}
