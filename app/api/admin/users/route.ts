import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { jsonError } from "@/lib/security";
import { escapeRegex } from "@/lib/utils";
import { User, AdminActivity } from "@/models";

export async function GET(req: Request) {
  const actor = await requireRole(["admin", "support_agent"]);
  if (!actor) return jsonError("Admin privileges required", 403);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const role = searchParams.get("role");

  const filter: Record<string, unknown> = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (role && role !== "all") filter.role = role;

  const users = await User.find(filter)
    .select("name email role status emailVerified provider lastActiveAt createdAt")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ users });
}

const patchUserSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["user", "support_agent", "content_manager", "admin"]).optional(),
  status: z.enum(["active", "suspended"]).optional(),
});

export async function PATCH(req: Request) {
  const actor = await requireRole(["admin"]);
  if (!actor) return jsonError("Only Admin can modify user roles or status", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid user update", 400);

  if (parsed.data.userId === actor.id && parsed.data.status === "suspended") {
    return jsonError("You cannot suspend your own active admin account.", 400);
  }

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const updated = await User.findByIdAndUpdate(
    parsed.data.userId,
    {
      $set: {
        ...(parsed.data.role ? { role: parsed.data.role } : {}),
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
      },
    },
    { new: true }
  )
    .select("name email role status")
    .lean();

  if (!updated) return jsonError("User not found", 404);

  await AdminActivity.create({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "update_user",
    targetType: "User",
    targetId: updated._id.toString(),
    details: `Updated ${updated.email} -> role=${updated.role}, status=${updated.status}`,
  });

  return NextResponse.json({ user: updated });
}
