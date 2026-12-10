import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { jsonError } from "@/lib/security";
import { UserPreference } from "@/models";

const schema = z.object({
  consentGiven: z.boolean().optional(),
  breakingNews: z.boolean().optional(),
  dailyHoroscope: z.boolean().optional(),
  recommendations: z.boolean().optional(),
  savedTopics: z.boolean().optional(),
  supportTickets: z.boolean().optional(),
  accountSecurity: z.boolean().optional(),
  digestFrequency: z.enum(["daily", "weekly", "off"]).optional(),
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

  return NextResponse.json({
    notifications: pref?.notifications,
    digestFrequency: pref?.digestFrequency,
  });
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

  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid notification preferences", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const existing = await UserPreference.findOne({ userId: actor.id });
  const currentNotif = existing?.notifications ?? {
    consentGiven: true,
    breakingNews: true,
    dailyHoroscope: true,
    recommendations: true,
    savedTopics: true,
    supportTickets: true,
    accountSecurity: true,
  };

  const { digestFrequency, ...notifFields } = parsed.data;
  const updated = await UserPreference.findOneAndUpdate(
    { userId: actor.id },
    {
      $set: {
        notifications: { ...currentNotif, ...notifFields },
        ...(digestFrequency ? { digestFrequency } : {}),
      },
    },
    { upsert: true, new: true }
  ).lean();

  return NextResponse.json({
    notifications: updated?.notifications,
    digestFrequency: updated?.digestFrequency,
  });
}
