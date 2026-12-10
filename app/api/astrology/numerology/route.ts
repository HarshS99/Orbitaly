import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, sanitizeText } from "@/lib/security";
import { calculateNumerology } from "@/services/astrology/interpretations";

const schema = z.object({
  fullName: z.string().min(2, "Enter full name").max(100),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid input", 400);
  }

  const numerology = calculateNumerology(
    sanitizeText(parsed.data.fullName, 100),
    parsed.data.dateOfBirth
  );
  return NextResponse.json({ numerology });
}
