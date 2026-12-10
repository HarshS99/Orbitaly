import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { NewsArticle } from "@/models";
import { DEMO_FALLBACK_ARTICLES } from "@/services/news-provider";
import { jsonError } from "@/lib/security";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await connectDB();

  if (db) {
    const article = await NewsArticle.findOneAndUpdate(
      { externalId: id, moderationStatus: "approved" },
      { $inc: { views: 1 } },
      { new: true }
    ).lean();

    if (article) {
      const related = await NewsArticle.find({
        category: article.category,
        externalId: { $ne: article.externalId },
        moderationStatus: "approved",
      })
        .sort({ publishedAt: -1 })
        .limit(4)
        .lean();

      return NextResponse.json({ article, related });
    }
  }

  const fallback = DEMO_FALLBACK_ARTICLES.find((a) => a.externalId === id);
  if (!fallback) return jsonError("Article not found", 404);

  const related = DEMO_FALLBACK_ARTICLES.filter(
    (a) => a.externalId !== id && a.category === fallback.category
  ).slice(0, 4);

  return NextResponse.json({ article: fallback, related });
}
