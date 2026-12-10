import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/security";
import { calculateZodiacCompatibility } from "@/services/astrology/interpretations";

const schema = z.object({
  signA: z.string().min(2),
  signB: z.string().min(2),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Select both zodiac signs", 400);

  const result = calculateZodiacCompatibility(parsed.data.signA, parsed.data.signB);
  return NextResponse.json({ compatibility: result });
}
