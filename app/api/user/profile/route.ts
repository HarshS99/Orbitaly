import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { jsonError, sanitizeText } from "@/lib/security";
import { uploadImageAsset } from "@/services/cloudinary";
import {
  User,
  UserPreference,
  SavedArticle,
  BirthProfile,
  ChatConversation,
  ChatMessage,
  Notification,
  ReadingHistory,
  SearchHistory,
  DailyDigest,
} from "@/models";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  imageDataUrl: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
});

export async function GET() {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const [user, preferences, savedCount, birthCount, unreadNotifications] = await Promise.all([
    User.findById(actor.id).lean(),
    UserPreference.findOne({ userId: actor.id }).lean(),
    SavedArticle.countDocuments({ userId: actor.id }),
    BirthProfile.countDocuments({ userId: actor.id }),
    Notification.countDocuments({ userId: actor.id, isRead: false }),
  ]);

  if (!user) return jsonError("User not found", 404);

  return NextResponse.json({
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      image: user.image || "",
      role: user.role,
      emailVerified: Boolean(user.emailVerified),
      provider: user.provider,
      createdAt: user.createdAt,
    },
    preferences,
    stats: {
      savedCount,
      birthCount,
      unreadNotifications,
    },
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

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid input", 400);
  }

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const updates: Record<string, unknown> = {};
  if (parsed.data.name) {
    updates.name = sanitizeText(parsed.data.name, 80);
  }

  if (parsed.data.imageDataUrl) {
    try {
      const uploaded = await uploadImageAsset(parsed.data.imageDataUrl, "orbitly/avatars");
      updates.image = uploaded.url;
    } catch (err) {
      return jsonError(err instanceof Error ? err.message : "Image upload failed", 400);
    }
  } else if (parsed.data.imageUrl !== undefined) {
    updates.image = parsed.data.imageUrl;
  }

  const updated = await User.findByIdAndUpdate(actor.id, updates, { new: true }).lean();
  if (!updated) return jsonError("User not found", 404);

  return NextResponse.json({
    user: {
      id: updated._id.toString(),
      name: updated.name,
      email: updated.email,
      image: updated.image || "",
      role: updated.role,
      emailVerified: Boolean(updated.emailVerified),
    },
  });
}

export async function DELETE() {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  await Promise.all([
    UserPreference.deleteMany({ userId: actor.id }),
    SavedArticle.deleteMany({ userId: actor.id }),
    BirthProfile.deleteMany({ userId: actor.id }),
    ChatConversation.deleteMany({ userId: actor.id }),
    ChatMessage.deleteMany({ userId: actor.id }),
    Notification.deleteMany({ userId: actor.id }),
    ReadingHistory.deleteMany({ userId: actor.id }),
    SearchHistory.deleteMany({ userId: actor.id }),
    DailyDigest.deleteMany({ userId: actor.id }),
    User.findByIdAndDelete(actor.id),
  ]);

  return NextResponse.json({
    deleted: true,
    message: "Your Orbitly account and personal records have been permanently deleted.",
  });
}
