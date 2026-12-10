import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User, Notification } from "@/models";
import { hashToken, jsonError } from "@/lib/security";

const schema = z.object({
  token: z.string().min(16),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid request body", 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid input", 400);
  }

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const tokenHash = hashToken(parsed.data.token);
  const user = await User.findOne({
    resetTokenHash: tokenHash,
    resetExpiresAt: { $gt: new Date() },
  }).select("+resetTokenHash +resetExpiresAt +passwordHash");

  if (!user) {
    return jsonError("Reset token is invalid or has expired.", 400);
  }

  user.passwordHash = await bcrypt.hash(parsed.data.password, 12);
  user.resetTokenHash = null;
  user.resetExpiresAt = null;
  await user.save();

  await Notification.create({
    userId: user._id,
    type: "security",
    title: "Password updated",
    message: "Your Orbitly account password was recently changed.",
    link: "/profile",
  });

  return NextResponse.json({
    reset: true,
    message: "Password updated successfully. You can now log in.",
  });
}
