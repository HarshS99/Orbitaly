import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User, UserPreference, Notification } from "@/models";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateToken, hashToken, jsonError, sanitizeText } from "@/lib/security";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return jsonError("Too many registration attempts. Please try again shortly.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON request body", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid input", 400);
  }

  const db = await connectDB();
  if (!db) {
    return jsonError("Database unavailable. Please configure MONGODB_URI.", 503);
  }

  const email = parsed.data.email.toLowerCase().trim();
  const existing = await User.findOne({ email });
  if (existing) {
    return jsonError("An account with this email already exists.", 409);
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const rawToken = generateToken(24);
  const verificationTokenHash = hashToken(rawToken);
  const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = await User.create({
    name: sanitizeText(parsed.data.name, 80),
    email,
    passwordHash,
    role: "user",
    provider: "credentials",
    verificationTokenHash,
    verificationExpiresAt,
  });

  await UserPreference.create({
    userId: user._id,
    language: "en",
    theme: "light",
  });

  await Notification.create({
    userId: user._id,
    type: "security",
    title: "Welcome to Orbitly",
    message:
      "Your account was created. Please verify your email address to unlock full account recovery.",
    link: "/profile",
  });

  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
  const verificationUrl = `/verify-email?token=${rawToken}`;

  return NextResponse.json(
    {
      message: smtpConfigured
        ? "Account created! Check your inbox for the verification link."
        : "Account created! Email delivery is not configured in this environment—use the verification link provided.",
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
      ...(!smtpConfigured ? { verificationUrl } : {}),
    },
    { status: 201 }
  );
}
