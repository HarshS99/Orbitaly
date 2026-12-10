import { NextResponse } from "next/server";
import { z } from "zod";
import { generateLLMCompletion } from "@/services/llm";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { jsonError, sanitizeText } from "@/lib/security";
import { truncateWords } from "@/lib/utils";

const schema = z.object({
  headline: z.string().min(3).max(300),
  summary: z.string().min(10).max(3000),
  sourceName: z.string().optional(),
  mode: z.enum(["summarize", "keypoints", "simple", "translate_hi", "qa"]).default("simple"),
  question: z.string().max(400).optional(),
  language: z.enum(["en", "hi"]).default("en"),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`news-ai:${ip}`, 30, 60_000);
  if (!rl.allowed) return jsonError("Rate limit exceeded. Please wait a moment.", 429);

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

  const { headline, summary, sourceName, mode, question, language } = parsed.data;
  const cleanHeadline = sanitizeText(headline, 300);
  const cleanSummary = sanitizeText(summary, 2500);
  const replyLang = mode === "translate_hi" || language === "hi" ? "Hindi" : "English";

  const modeInstructions: Record<string, string> = {
    summarize: `Write a crisp ~60-word neutral news brief in ${replyLang}. Stick strictly to facts present in the source text.`,
    keypoints: `Extract 3 concise bulleted key takeaways in ${replyLang} strictly from the provided news text.`,
    simple: `Explain this news story in plain, everyday ${replyLang} for a curious reader without jargon.`,
    translate_hi: `Translate the headline and summary accurately into natural Hindi (Devanagari script) without adding new facts.`,
    qa: `Answer the user's question in ${replyLang} using ONLY the provided article facts. If a detail is not in the article, clearly say it is not reported in the available brief.`,
  };

  const userPrompt = `Source: ${sourceName || "Verified Publisher"}
Headline: ${cleanHeadline}
Brief: ${cleanSummary}
${question ? `Question: ${sanitizeText(question, 400)}` : ""}`;

  const fallbackMap: Record<string, string> = {
    summarize: truncateWords(cleanSummary, 60),
    keypoints: cleanSummary
      .split(/[.?!]\s+/)
      .filter((s) => s.trim().length > 10)
      .slice(0, 3)
      .map((s) => `• ${s.trim()}`)
      .join("\n"),
    simple: `In plain terms (${sourceName || "Source"}): ${truncateWords(cleanSummary, 55)}`,
    translate_hi: `स्रोत (${sourceName || "समाचार"}): ${cleanHeadline} — ${truncateWords(cleanSummary, 55)}`,
    qa: `Based on the available brief from ${sourceName || "the publisher"}: ${truncateWords(cleanSummary, 55)} (Note: Live LLM API key is not configured, showing grounded brief.)`,
  };

  const result = await generateLLMCompletion({
    systemPrompt: `You are Orbitly's editorial news assistant. ${modeInstructions[mode]} Never invent facts, dates, or quotes.`,
    messages: [{ role: "user", content: userPrompt }],
    fallbackText: fallbackMap[mode],
  });

  return NextResponse.json({
    output: result.content,
    provider: result.provider,
    isDemoFallback: result.isDemoFallback,
  });
}
