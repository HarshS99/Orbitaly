import { NextResponse } from "next/server";
import { NEWS_CATEGORIES } from "@/config/site";
import { connectDB } from "@/lib/db";
import { NewsArticle } from "@/models";

export async function GET() {
  const db = await connectDB();
  let counts: Record<string, number> = {};

  if (db) {
    const agg = await NewsArticle.aggregate([
      { $match: { moderationStatus: "approved" } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]);
    counts = Object.fromEntries(agg.map((item) => [item._id, item.count]));
  }

  return NextResponse.json({
    categories: NEWS_CATEGORIES.map((name) => ({
      name,
      count: counts[name] ?? 0,
    })),
  });
}
