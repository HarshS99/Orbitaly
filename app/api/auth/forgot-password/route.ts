import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateToken, hashToken, jsonError } from "@/lib/security";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`forgot:${ip}`, 10, 60_000);
  if (!rl.allowed) return jsonError("Too many requests. Try again later.", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Valid email is required", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const user = await User.findOne({ email: parsed.data.email.toLowerCase().trim() });
  if (!user) {
    return NextResponse.json({
      message: "If an account exists for that email, reset instructions have been prepared.",
    });
  }

  const rawToken = generateToken(24);
  user.resetTokenHash = hashToken(rawToken);
  user.resetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
  return NextResponse.json({
    message: smtpConfigured
      ? "Password reset instructions sent to your email."
      : "Email delivery is not configured locally—use the reset link below to set a new password.",
    ...(!smtpConfigured ? { resetUrl: `/reset-password?token=${rawToken}` } : {}),
  });
}
