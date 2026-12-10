import { NextResponse } from "next/server";
import { syncAndFetchNews } from "@/services/news-provider";
import { NEWS_CATEGORIES, type NewsCategory } from "@/config/site";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/db";
import { UserPreference, ReadingHistory, SavedArticle } from "@/models";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const categoryParam = searchParams.get("category");
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const limit = Math.min(24, Math.max(1, Number(searchParams.get("limit") || "10")));
  const personalized = searchParams.get("personalized") === "true";
  const forceSync = searchParams.get("refresh") === "true";

  const category =
    categoryParam && NEWS_CATEGORIES.includes(categoryParam as NewsCategory)
      ? (categoryParam as NewsCategory)
      : undefined;

  const { items, isLive, providerName } = await syncAndFetchNews({
    category,
    forceSync,
  });

  let ordered = items;
  if (personalized) {
    const actor = await getAuthenticatedActor();
    if (actor) {
      const db = await connectDB();
      if (db) {
        const [pref, reads, saved] = await Promise.all([
          UserPreference.findOne({ userId: actor.id }).lean(),
          ReadingHistory.find({ userId: actor.id }).limit(25).lean(),
          SavedArticle.find({ userId: actor.id }).limit(25).lean(),
        ]);

        const affinity = new Map<string, number>();
        for (const interest of pref?.interests ?? []) {
          affinity.set(interest, (affinity.get(interest) ?? 0) + 3);
        }
        for (const r of reads) {
          affinity.set(r.category, (affinity.get(r.category) ?? 0) + 1);
        }
        for (const s of saved) {
          affinity.set(s.category, (affinity.get(s.category) ?? 0) + 2);
        }

        ordered = [...items].sort((a, b) => {
          const scoreA = affinity.get(a.category) ?? 0;
          const scoreB = affinity.get(b.category) ?? 0;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        });
      }
    }
  }

  const total = ordered.length;
  const start = (page - 1) * limit;
  const paginated = ordered.slice(start, start + limit);

  return NextResponse.json({
    articles: paginated,
    pagination: {
      page,
      limit,
      total,
      hasMore: start + limit < total,
    },
    meta: {
      isLive,
      providerName,
    },
  });
}
