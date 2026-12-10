import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { jsonError, sanitizeText } from "@/lib/security";
import { escapeRegex } from "@/lib/utils";
import {
  ChatConversation,
  ChatMessage,
  NewsArticle,
  BirthProfile,
} from "@/models";
import { syncAndFetchNews } from "@/services/news-provider";
import { getCurrentPlanetarySummary } from "@/services/astrology/ephemeris";
import {
  createLLMTextStream,
  generateLLMCompletion,
  getConfiguredLLMProvider,
} from "@/services/llm";

const chatSchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1).max(3000),
  topic: z.enum(["general", "news", "astrology"]).default("general"),
  language: z.enum(["en", "hi"]).default("en"),
  birthProfileId: z.string().optional(),
  articleContext: z
    .object({
      headline: z.string(),
      summary: z.string(),
      sourceName: z.string(),
      sourceUrl: z.string(),
    })
    .optional(),
  stream: z.boolean().default(true),
});

export async function GET(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required to view AI history", 401);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");

  if (conversationId) {
    const conv = await ChatConversation.findOne({
      _id: conversationId,
      userId: actor.id,
    }).lean();
    if (!conv) return jsonError("Conversation not found", 404);

    const messages = await ChatMessage.find({
      conversationId: conv._id,
      userId: actor.id,
    })
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({ conversation: conv, messages });
  }

  const conversations = await ChatConversation.find({ userId: actor.id })
    .sort({ lastMessageAt: -1 })
    .limit(30)
    .lean();

  return NextResponse.json({ conversations });
}

export async function DELETE(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  if (!conversationId) return jsonError("conversationId is required", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const conv = await ChatConversation.findOneAndDelete({
    _id: conversationId,
    userId: actor.id,
  });
  if (!conv) return jsonError("Conversation not found", 404);

  await ChatMessage.deleteMany({ conversationId: conv._id, userId: actor.id });
  return NextResponse.json({ deleted: true });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`ai-chat:${ip}`, 35, 60_000);
  if (!rl.allowed) return jsonError("Rate limit exceeded. Please pause briefly.", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid chat request", 400);
  }

  const actor = await getAuthenticatedActor();
  const db = await connectDB();
  const cleanMessage = sanitizeText(parsed.data.message, 3000);

  // 1. Retrieve relevant news context from persistent storage / provider
  const keywords = cleanMessage
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 5);

  let retrievedSources: Array<{ title: string; sourceName: string; url: string; summary: string }> =
    [];

  if (parsed.data.articleContext) {
    retrievedSources.push({
      title: parsed.data.articleContext.headline,
      sourceName: parsed.data.articleContext.sourceName,
      url: parsed.data.articleContext.sourceUrl,
      summary: parsed.data.articleContext.summary,
    });
  }

  if (db) {
    const queryFilter =
      keywords.length > 0
        ? {
            moderationStatus: "approved",
            $or: keywords.map((kw) => ({
              headline: new RegExp(escapeRegex(kw), "i"),
            })),
          }
        : { moderationStatus: "approved" };

    const matchingArticles = await NewsArticle.find(queryFilter)
      .sort({ publishedAt: -1 })
      .limit(4)
      .lean();

    for (const a of matchingArticles) {
      if (!retrievedSources.some((s) => s.url === a.sourceUrl)) {
        retrievedSources.push({
          title: a.headline,
          sourceName: a.sourceName,
          url: a.sourceUrl,
          summary: a.summary,
        });
      }
    }
  }

  if (retrievedSources.length === 0) {
    const newsRes = await syncAndFetchNews();
    retrievedSources = newsRes.items.slice(0, 3).map((i) => ({
      title: i.headline,
      sourceName: i.sourceName,
      url: i.sourceUrl,
      summary: i.summary,
    }));
  }

  // 2. Retrieve user's pre-calculated Kundli context if requested or relevant
  let kundliContext = "";
  if (actor && db) {
    const profileQuery = parsed.data.birthProfileId
      ? { _id: parsed.data.birthProfileId, userId: actor.id }
      : { userId: actor.id };
    const birthProfile = await BirthProfile.findOne(profileQuery).sort({ createdAt: -1 }).lean();
    if (birthProfile) {
      kundliContext = `User's Calculated Birth Chart (${birthProfile.name}, ${birthProfile.birthPlace}):
- Ascendant: ${birthProfile.ascendantSign} (${birthProfile.ascendantDegree}°)
- Sun Sign: ${birthProfile.sunSign}, Moon Sign: ${birthProfile.moonSign}, Nakshatra: ${birthProfile.nakshatra}
- Planets: ${birthProfile.planets
        .map((p) => `${p.planet} in ${p.sign} House ${p.house}`)
        .join(", ")}`;
    }
  }

  // 3. Load/create conversation history for authenticated users
  let conversationId = parsed.data.conversationId;
  let historyMessages: Array<{ role: "user" | "assistant"; content: string }> = [];

  if (actor && db) {
    let conv = conversationId
      ? await ChatConversation.findOne({ _id: conversationId, userId: actor.id })
      : null;

    if (!conv) {
      conv = await ChatConversation.create({
        userId: actor.id,
        title: cleanMessage.slice(0, 65) + (cleanMessage.length > 65 ? "..." : ""),
        topic: parsed.data.topic,
        language: parsed.data.language,
        provider: getConfiguredLLMProvider(),
      });
    }
    conversationId = conv._id.toString();

    const prior = await ChatMessage.find({
      conversationId: conv._id,
      userId: actor.id,
    })
      .sort({ createdAt: 1 })
      .limit(12)
      .lean();

    historyMessages = prior.map((m) => ({ role: m.role, content: m.content }));

    await ChatMessage.create({
      conversationId: conv._id,
      userId: actor.id,
      role: "user",
      content: cleanMessage,
    });
  }

  const skySummary = getCurrentPlanetarySummary();
  const sourcesBlock = retrievedSources
    .map(
      (s, idx) =>
        `[${idx + 1}] ${s.title} (${s.sourceName}) — ${s.summary} [URL: ${s.url}]`
    )
    .join("\n");

  const systemPrompt = `You are Orbitly AI Assistant — a clear, retrieval-grounded guide for news, complex topics, horoscopes, and pre-calculated Kundli charts.
NOTE: You are NOT Orbitly Customer Support. If the user asks about account bugs, passwords, or support tickets, kindly direct them to the Orbitly Support button or /support page.

Language: Respond in ${parsed.data.language === "hi" ? "Hindi (Devanagari)" : "English"}.
Rules:
1. For news questions, ground your answer strictly in the Verified Sources below. Clearly distinguish verified reported facts from broader context or speculation. Cite source names naturally.
2. For astrology questions, NEVER invent planetary longitudes or birth chart coordinates. Use ONLY the pre-calculated chart data or live sky summary below, and remind users that astrology reflects traditional cultural interpretation rather than scientific proof.

${skySummary}
${kundliContext ? `\n${kundliContext}` : ""}

Verified Orbitly Sources:
${sourcesBlock}`;

  const fallbackReply =
    parsed.data.language === "hi"
      ? `**ग्राउंडेड उत्तर (डेमो/स्थानीय मोड — लाइव LLM कुंजी कॉन्फ़िगर नहीं है):**\n\nआपके प्रश्न "${cleanMessage}" के लिए ऑर्बिटली के उपलब्ध स्रोतों से प्रमुख संदर्भ:\n${retrievedSources
          .slice(0, 2)
          .map((s) => `• **${s.title}** (${s.sourceName}): ${s.summary}`)
          .join("\n")}\n\n${skySummary}`
      : `**Grounded Response (Local Fallback — Configure GROQ_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY for live AI synthesis):**\n\nRegarding "${cleanMessage}", here is what Orbitly's verified local context shows:\n${retrievedSources
          .slice(0, 2)
          .map((s) => `• **${s.title}** (${s.sourceName}): ${s.summary}`)
          .join("\n")}\n\n${kundliContext ? `${kundliContext}\n\n` : ""}${skySummary}`;

  const llmMessages = [...historyMessages, { role: "user" as const, content: cleanMessage }];

  if (!parsed.data.stream) {
    const result = await generateLLMCompletion({
      systemPrompt,
      messages: llmMessages,
      fallbackText: fallbackReply,
    });

    if (actor && db && conversationId) {
      await ChatMessage.create({
        conversationId,
        userId: actor.id,
        role: "assistant",
        content: result.content,
        sources: retrievedSources.map((s) => ({
          title: s.title,
          sourceName: s.sourceName,
          url: s.url,
        })),
        tokensUsed: result.tokensUsed,
      });
      await ChatConversation.findByIdAndUpdate(conversationId, {
        lastMessageAt: new Date(),
        provider: result.provider,
      });
    }

    return NextResponse.json({
      reply: result.content,
      conversationId: conversationId ?? null,
      provider: result.provider,
      isDemoFallback: result.isDemoFallback,
      sources: retrievedSources.map((s) => ({
        title: s.title,
        sourceName: s.sourceName,
        url: s.url,
      })),
    });
  }

  const { stream, provider, isDemoFallback } = await createLLMTextStream({
    systemPrompt,
    messages: llmMessages,
    fallbackText: fallbackReply,
  });

  // Tee stream so we can persist the completed assistant message
  const [clientStream, persistStream] = stream.tee();

  if (actor && db && conversationId) {
    (async () => {
      const reader = persistStream.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          fullText += decoder.decode(value, { stream: true });
        }
        if (fullText.trim()) {
          await ChatMessage.create({
            conversationId,
            userId: actor.id,
            role: "assistant",
            content: fullText,
            sources: retrievedSources.map((s) => ({
              title: s.title,
              sourceName: s.sourceName,
              url: s.url,
            })),
            tokensUsed: Math.ceil(fullText.length / 4),
          });
          await ChatConversation.findByIdAndUpdate(conversationId, {
            lastMessageAt: new Date(),
            provider,
          });
        }
      } catch (err) {
        console.error("[Orbitly AI] Stream persistence error:", err);
      }
    })();
  }

  return new Response(clientStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Orbitly-Conversation-Id": conversationId || "",
      "X-Orbitly-Provider": provider,
      "X-Orbitly-Demo-Fallback": String(isDemoFallback),
      "X-Orbitly-Sources": encodeURIComponent(
        JSON.stringify(
          retrievedSources.map((s) => ({
            title: s.title,
            sourceName: s.sourceName,
            url: s.url,
          }))
        )
      ),
    },
  });
}
