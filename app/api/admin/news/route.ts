import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { jsonError, sanitizeText } from "@/lib/security";
import { NEWS_CATEGORIES } from "@/config/site";
import { syncAndFetchNews } from "@/services/news-provider";
import { NewsArticle, Notification, User, AdminActivity } from "@/models";

export async function GET(req: Request) {
  const actor = await requireRole(["admin", "content_manager"]);
  if (!actor) return jsonError("Content manager or admin privileges required", 403);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const { searchParams } = new URL(req.url);
  if (searchParams.get("sync") === "true") {
    await syncAndFetchNews({ forceSync: true });
  }

  const [articles, categoryAgg] = await Promise.all([
    NewsArticle.find().sort({ publishedAt: -1 }).limit(80).lean(),
    NewsArticle.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
  ]);

  const counts = Object.fromEntries(categoryAgg.map((c) => [c._id, c.count]));
  const categories = NEWS_CATEGORIES.map((name) => ({
    name,
    count: counts[name] ?? 0,
  }));

  return NextResponse.json({ articles, categories });
}

const patchSchema = z.object({
  action: z.enum(["moderate", "broadcast_notification"]),
  articleId: z.string().optional(),
  moderationStatus: z.enum(["approved", "flagged", "hidden"]).optional(),
  isBreaking: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  category: z.enum([...NEWS_CATEGORIES]).optional(),
  notificationTitle: z.string().max(160).optional(),
  notificationMessage: z.string().max(500).optional(),
  notificationType: z.enum(["breaking_news", "system"]).optional(),
});

export async function PATCH(req: Request) {
  const actor = await requireRole(["admin", "content_manager"]);
  if (!actor) return jsonError("Content manager or admin privileges required", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid request payload", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  if (parsed.data.action === "broadcast_notification") {
    if (!parsed.data.notificationTitle || !parsed.data.notificationMessage) {
      return jsonError("Notification title and message required", 400);
    }
    const users = await User.find({ status: "active" }).select("_id").limit(500).lean();
    if (users.length > 0) {
      await Notification.insertMany(
        users.map((u) => ({
          userId: u._id,
          type: parsed.data.notificationType || "breaking_news",
          title: sanitizeText(parsed.data.notificationTitle!, 160),
          message: sanitizeText(parsed.data.notificationMessage!, 500),
          link: "/news",
        }))
      );
    }
    await AdminActivity.create({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "broadcast_notification",
      targetType: "Notification",
      details: `Sent to ${users.length} active users`,
    });
    return NextResponse.json({ sentCount: users.length });
  }

  if (!parsed.data.articleId) return jsonError("articleId required", 400);

  const updated = await NewsArticle.findByIdAndUpdate(
    parsed.data.articleId,
    {
      $set: {
        ...(parsed.data.moderationStatus
          ? { moderationStatus: parsed.data.moderationStatus }
          : {}),
        ...(parsed.data.isBreaking !== undefined
          ? { isBreaking: parsed.data.isBreaking }
          : {}),
        ...(parsed.data.isTrending !== undefined
          ? { isTrending: parsed.data.isTrending }
          : {}),
        ...(parsed.data.category ? { category: parsed.data.category } : {}),
      },
    },
    { new: true }
  ).lean();

  if (!updated) return jsonError("Article not found", 404);

  await AdminActivity.create({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "moderate_news",
    targetType: "NewsArticle",
    targetId: updated.externalId,
    details: `Status=${updated.moderationStatus}, Category=${updated.category}`,
  });

  return NextResponse.json({ article: updated });
}
