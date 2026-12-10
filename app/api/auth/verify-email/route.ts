import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import { hashToken, jsonError } from "@/lib/security";

const schema = z.object({
  token: z.string().min(16),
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
    return jsonError("Invalid verification token", 400);
  }

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const tokenHash = hashToken(parsed.data.token);
  const user = await User.findOne({
    verificationTokenHash: tokenHash,
    verificationExpiresAt: { $gt: new Date() },
  }).select("+verificationTokenHash +verificationExpiresAt");

  if (!user) {
    return jsonError("Verification token is invalid or has expired.", 400);
  }

  user.emailVerified = new Date();
  user.verificationTokenHash = null;
  user.verificationExpiresAt = null;
  await user.save();

  return NextResponse.json({
    verified: true,
    message: "Email address verified successfully.",
  });
}
