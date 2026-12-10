import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { jsonError } from "@/lib/security";
import { UserPreference } from "@/models";
import { NEWS_CATEGORIES, ZODIAC_SIGNS } from "@/config/site";

const prefSchema = z.object({
  language: z.enum(["en", "hi"]).optional(),
  theme: z.enum(["light", "dark"]).optional(),
  textScale: z.enum(["normal", "large", "xlarge"]).optional(),
  interests: z.array(z.enum([...NEWS_CATEGORIES])).max(10).optional(),
  zodiacSign: z
    .enum(ZODIAC_SIGNS.map((zItem) => zItem.id) as [string, ...string[]])
    .optional(),
  saveSearchHistory: z.boolean().optional(),
  digestFrequency: z.enum(["daily", "weekly", "off"]).optional(),
  notifications: z
    .object({
      consentGiven: z.boolean().optional(),
      breakingNews: z.boolean().optional(),
      dailyHoroscope: z.boolean().optional(),
      recommendations: z.boolean().optional(),
      savedTopics: z.boolean().optional(),
      supportTickets: z.boolean().optional(),
      accountSecurity: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  let pref = await UserPreference.findOne({ userId: actor.id }).lean();
  if (!pref) {
    pref = await UserPreference.findOneAndUpdate(
      { userId: actor.id },
      { $setOnInsert: { userId: actor.id } },
      { upsert: true, new: true }
    ).lean();
  }

  return NextResponse.json({ preferences: pref });
}

export async function PATCH(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = prefSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid preferences", 400);
  }

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const existing = await UserPreference.findOne({ userId: actor.id });
  const nextNotifications = parsed.data.notifications
    ? {
        ...(existing?.notifications ?? {}),
        ...parsed.data.notifications,
      }
    : existing?.notifications;

  const updated = await UserPreference.findOneAndUpdate(
    { userId: actor.id },
    {
      $set: {
        ...(parsed.data.language ? { language: parsed.data.language } : {}),
        ...(parsed.data.theme ? { theme: parsed.data.theme } : {}),
        ...(parsed.data.textScale ? { textScale: parsed.data.textScale } : {}),
        ...(parsed.data.interests ? { interests: parsed.data.interests } : {}),
        ...(parsed.data.zodiacSign ? { zodiacSign: parsed.data.zodiacSign } : {}),
        ...(parsed.data.saveSearchHistory !== undefined
          ? { saveSearchHistory: parsed.data.saveSearchHistory }
          : {}),
        ...(parsed.data.digestFrequency
          ? { digestFrequency: parsed.data.digestFrequency }
          : {}),
        ...(nextNotifications ? { notifications: nextNotifications } : {}),
      },
    },
    { upsert: true, new: true }
  ).lean();

  return NextResponse.json({ preferences: updated });
}
