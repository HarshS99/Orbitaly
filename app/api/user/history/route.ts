import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { jsonError, sanitizeText } from "@/lib/security";
import { ReadingHistory, SearchHistory, UserPreference } from "@/models";

const recordReadSchema = z.object({
  type: z.enum(["read", "search"]),
  articleExternalId: z.string().optional(),
  headline: z.string().optional(),
  category: z.string().optional(),
  sourceName: z.string().optional(),
  sourceUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  query: z.string().optional(),
  scope: z.enum(["global", "news", "astrology", "help"]).optional(),
});

export async function GET() {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const [readingHistory, searchHistory] = await Promise.all([
    ReadingHistory.find({ userId: actor.id }).sort({ readAt: -1 }).limit(50).lean(),
    SearchHistory.find({ userId: actor.id }).sort({ createdAt: -1 }).limit(30).lean(),
  ]);

  return NextResponse.json({ readingHistory, searchHistory });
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

  const parsed = recordReadSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid history payload", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  if (parsed.data.type === "read" && parsed.data.articleExternalId) {
    await ReadingHistory.findOneAndUpdate(
      { userId: actor.id, articleExternalId: parsed.data.articleExternalId },
      {
        $set: {
          headline: sanitizeText(parsed.data.headline || "Untitled", 280),
          category: parsed.data.category || "World",
          sourceName: sanitizeText(parsed.data.sourceName || "Source", 100),
          sourceUrl: parsed.data.sourceUrl || "#",
          imageUrl: parsed.data.imageUrl || "",
          readAt: new Date(),
        },
      },
      { upsert: true }
    );
    return NextResponse.json({ recorded: true });
  }

  if (parsed.data.type === "search" && parsed.data.query) {
    const pref = await UserPreference.findOne({ userId: actor.id }).lean();
    if (pref && pref.saveSearchHistory === false) {
      return NextResponse.json({ recorded: false, privacyPaused: true });
    }
    await SearchHistory.create({
      userId: actor.id,
      query: sanitizeText(parsed.data.query, 200),
      scope: parsed.data.scope || "global",
    });
    return NextResponse.json({ recorded: true });
  }

  return jsonError("Missing required fields", 400);
}

export async function DELETE(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") || "all";

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  if (scope === "search" || scope === "all") {
    await SearchHistory.deleteMany({ userId: actor.id });
  }
  if (scope === "reading" || scope === "all") {
    await ReadingHistory.deleteMany({ userId: actor.id });
  }

  return NextResponse.json({ cleared: true });
}
