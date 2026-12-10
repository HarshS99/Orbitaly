import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { jsonError } from "@/lib/security";
import { Notification } from "@/models";

export async function GET() {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ userId: actor.id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ userId: actor.id, isRead: false }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

const patchSchema = z.object({
  action: z.enum(["mark_read", "mark_all_read", "delete"]),
  notificationId: z.string().optional(),
});

export async function PATCH(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid notification action", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  if (parsed.data.action === "mark_all_read") {
    await Notification.updateMany({ userId: actor.id, isRead: false }, { $set: { isRead: true } });
    return NextResponse.json({ updated: true });
  }

  if (parsed.data.action === "mark_read" && parsed.data.notificationId) {
    await Notification.updateOne(
      { _id: parsed.data.notificationId, userId: actor.id },
      { $set: { isRead: true } }
    );
    return NextResponse.json({ updated: true });
  }

  if (parsed.data.action === "delete" && parsed.data.notificationId) {
    await Notification.deleteOne({ _id: parsed.data.notificationId, userId: actor.id });
    return NextResponse.json({ deleted: true });
  }

  return jsonError("Missing notificationId", 400);
}
