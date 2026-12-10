import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { jsonError, sanitizeText } from "@/lib/security";
import { SavedArticle, BirthProfile, Horoscope, ChatConversation } from "@/models";

const saveArticleSchema = z.object({
  articleExternalId: z.string().min(1),
  headline: z.string().min(1).max(300),
  summary: z.string().min(1).max(1200),
  category: z.string().min(1),
  sourceName: z.string().min(1),
  sourceUrl: z.string().url(),
  imageUrl: z.string().optional(),
  publishedAt: z.string().optional(),
});

export async function GET() {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const [savedArticles, birthProfiles, savedHoroscopes, aiConversations] = await Promise.all([
    SavedArticle.find({ userId: actor.id }).sort({ createdAt: -1 }).limit(100).lean(),
    BirthProfile.find({ userId: actor.id }).sort({ createdAt: -1 }).limit(20).lean(),
    Horoscope.find({ userId: actor.id, isSavedByUser: true })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
    ChatConversation.find({ userId: actor.id }).sort({ lastMessageAt: -1 }).limit(25).lean(),
  ]);

  return NextResponse.json({
    savedArticles,
    birthProfiles,
    savedHoroscopes,
    aiConversations,
  });
}

export async function POST(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = saveArticleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid article data", 400);
  }

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const saved = await SavedArticle.findOneAndUpdate(
    {
      userId: actor.id,
      articleExternalId: parsed.data.articleExternalId,
    },
    {
      $set: {
        headline: sanitizeText(parsed.data.headline, 300),
        summary: sanitizeText(parsed.data.summary, 1200),
        category: parsed.data.category,
        sourceName: sanitizeText(parsed.data.sourceName, 120),
        sourceUrl: parsed.data.sourceUrl,
        imageUrl: parsed.data.imageUrl || "",
        publishedAt: parsed.data.publishedAt
          ? new Date(parsed.data.publishedAt)
          : new Date(),
      },
    },
    { upsert: true, new: true }
  ).lean();

  return NextResponse.json({ saved, message: "Article bookmarked" }, { status: 201 });
}

export async function DELETE(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const { searchParams } = new URL(req.url);
  const articleExternalId = searchParams.get("articleExternalId");
  const birthProfileId = searchParams.get("birthProfileId");
  const horoscopeId = searchParams.get("horoscopeId");

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  if (articleExternalId) {
    await SavedArticle.deleteOne({ userId: actor.id, articleExternalId });
    return NextResponse.json({ deleted: true });
  }
  if (birthProfileId) {
    await BirthProfile.deleteOne({ _id: birthProfileId, userId: actor.id });
    return NextResponse.json({ deleted: true });
  }
  if (horoscopeId) {
    await Horoscope.deleteOne({ _id: horoscopeId, userId: actor.id });
    return NextResponse.json({ deleted: true });
  }

  return jsonError("Specify an item ID to remove", 400);
}
