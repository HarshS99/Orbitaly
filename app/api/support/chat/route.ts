import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { jsonError, sanitizeText } from "@/lib/security";
import { uploadImageAsset } from "@/services/cloudinary";
import { generateLLMCompletion } from "@/services/llm";
import { matchFaqs, SUPPORT_FAQS, isHumanAgentOnline } from "@/services/support/faq";
import { SupportConversation, SupportMessage, SupportTicket } from "@/models";

const supportChatSchema = z.object({
  conversationId: z.string().optional(),
  guestSessionId: z.string().max(100).optional(),
  message: z.string().min(1).max(3000),
  language: z.enum(["en", "hi"]).default("en"),
  attachmentDataUrl: z.string().optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  const guestSessionId = searchParams.get("guestSessionId");
  const actor = await getAuthenticatedActor();

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const humanAgentOnline = await isHumanAgentOnline();

  if (conversationId) {
    const conv = await SupportConversation.findById(conversationId).lean();
    if (!conv) return jsonError("Conversation not found", 404);

    const ownsConv =
      (actor && conv.userId?.toString() === actor.id) ||
      (guestSessionId && conv.guestSessionId === guestSessionId);
    if (!ownsConv) return jsonError("Access denied", 403);

    const messages = await SupportMessage.find({
      conversationId: conv._id,
      isInternal: false,
    })
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({ conversation: conv, messages, humanAgentOnline });
  }

  if (!actor && !guestSessionId) {
    return NextResponse.json({ conversations: [], humanAgentOnline });
  }

  const filter = actor ? { userId: actor.id } : { guestSessionId };
  const conversations = await SupportConversation.find(filter)
    .sort({ lastMessageAt: -1 })
    .limit(15)
    .lean();

  return NextResponse.json({ conversations, humanAgentOnline });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`support-chat:${ip}`, 35, 60_000);
  if (!rl.allowed) return jsonError("Too many support messages. Please wait briefly.", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = supportChatSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid message", 400);
  }

  const actor = await getAuthenticatedActor();
  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const cleanMessage = sanitizeText(parsed.data.message, 3000);
  let attachmentUrl = "";
  if (parsed.data.attachmentDataUrl) {
    try {
      const uploaded = await uploadImageAsset(
        parsed.data.attachmentDataUrl,
        "orbitly/support-chat"
      );
      attachmentUrl = uploaded.url;
    } catch (err) {
      return jsonError(err instanceof Error ? err.message : "Invalid attachment", 400);
    }
  }

  let conv = parsed.data.conversationId
    ? await SupportConversation.findById(parsed.data.conversationId)
    : null;

  if (conv) {
    const owns =
      (actor && conv.userId?.toString() === actor.id) ||
      (parsed.data.guestSessionId && conv.guestSessionId === parsed.data.guestSessionId);
    if (!owns) conv = null;
  }

  if (!conv) {
    conv = await SupportConversation.create({
      userId: actor?.id ?? null,
      guestSessionId: actor ? null : parsed.data.guestSessionId || `guest-${Date.now()}`,
      language: parsed.data.language,
      status: "active",
    });
  }

  await SupportMessage.create({
    conversationId: conv._id,
    senderType: "user",
    senderName: actor?.name || "Visitor",
    senderId: actor?.id ?? null,
    content: cleanMessage,
    attachmentUrl,
    isInternal: false,
  });

  // Check if user mentioned a ticket ID like ORB-XXXXXX
  const ticketMatch = cleanMessage.toUpperCase().match(/\bORB-[A-Z0-9]{4,10}\b/);
  let ticketLookupNote = "";
  if (ticketMatch) {
    const ticket = await SupportTicket.findOne({ ticketNumber: ticketMatch[0] }).lean();
    if (ticket) {
      const canView =
        actor &&
        (ticket.userId?.toString() === actor.id ||
          actor.role === "admin" ||
          actor.role === "support_agent");
      if (canView) {
        ticketLookupNote = `Verified Ticket ${ticket.ticketNumber}: Status="${ticket.status}", Priority="${ticket.priority}", Subject="${ticket.subject}", Assigned="${ticket.assignedAgentName || "Unassigned queue"}".`;
      } else {
        ticketLookupNote = `Ticket ${ticketMatch[0]} exists, but you must be logged into the ticket owner's account to view private ticket details.`;
      }
    } else {
      ticketLookupNote = `No support ticket found with ID ${ticketMatch[0]}.`;
    }
  }

  const humanOnline = await isHumanAgentOnline();
  const matchedFaqs = matchFaqs(cleanMessage);
  const faqContext = (matchedFaqs.length > 0 ? matchedFaqs : SUPPORT_FAQS.slice(0, 4))
    .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
    .join("\n\n");

  const priorMessages = await SupportMessage.find({
    conversationId: conv._id,
    isInternal: false,
  })
    .sort({ createdAt: 1 })
    .limit(10)
    .lean();

  const wantsHumanOrTicket =
    /\b(ticket|human|agent|escalate|complaint|bug|broken|refund|error|टिकट|शिकायत|एजेंट)\b/i.test(
      cleanMessage
    );

  const systemPrompt = `You are "Orbitly Support", the dedicated customer support specialist for Orbitly (separate from the general Orbitly AI Assistant).
Language: Reply in ${parsed.data.language === "hi" ? "Hindi (Devanagari)" : "English"}.

Strict Honesty Rules:
1. Human agent availability right now: ${humanOnline ? "ONLINE (Support agents are active)" : "OFFLINE (No human support agent is currently online)"}. NEVER tell the customer a human agent is online when humanOnline is false.
2. NEVER claim that you have created a support ticket, reset a password, modified an account, or resolved a backend issue yourself—only instruct the user to click the "Create Support Ticket" action in the UI so the backend creates and confirms a real ticket ID.
3. Help with: welcome, FAQs, login/signup, forgotten passwords, Kundli troubleshooting, horoscope issues, news feed issues, feature explanations, billing questions, complaints, bug reports, ticket status checks, and human escalation.

${ticketLookupNote ? `Verified Backend Ticket Check:\n${ticketLookupNote}\n` : ""}
FAQ Knowledge Base:
${faqContext}`;

  const fallbackReply = (() => {
    if (ticketLookupNote) {
      return parsed.data.language === "hi"
        ? `${ticketLookupNote}\n\nयदि आपको अतिरिक्त सहायता चाहिए तो आप नया टिकट बना सकते हैं।`
        : `${ticketLookupNote}\n\nLet me know if you need to add a reply or escalate further.`;
    }
    if (matchedFaqs.length > 0) {
      const top = matchedFaqs[0];
      const base = parsed.data.language === "hi" ? top.answerHi : top.answer;
      const statusNote = humanOnline
        ? parsed.data.language === "hi"
          ? "मानव सहायता एजेंट अभी ऑनलाइन हैं।"
          : "A human support agent is currently online if you wish to escalate."
        : parsed.data.language === "hi"
        ? "वर्तमान में कोई मानव एजेंट ऑनलाइन नहीं है, लेकिन आप 'Create Support Ticket' के माध्यम से टिकट दर्ज कर सकते हैं।"
        : "No human agent is currently online, so creating a support ticket will queue your case for our team.";
      return `${base}\n\n${statusNote}`;
    }
    if (wantsHumanOrTicket) {
      return parsed.data.language === "hi"
        ? `मैं आपकी समस्या को हमारे सपोर्ट सिस्टम में दर्ज करने में मदद कर सकता हूँ। ${
            humanOnline
              ? "मानव एजेंट अभी ऑनलाइन हैं।"
              : "अभी कोई मानव एजेंट ऑनलाइन नहीं है।"
          } कृपया नीचे 'सहायता टिकट बनाएं' बटन पर क्लिक करें ताकि एक वास्तविक ORB-XXXXXX टिकट आईडी बन सके।`
        : `I can help escalate this right away. ${
            humanOnline
              ? "A human support agent is currently online."
              : "No human support agent is currently online."
          } Please click "Create Support Ticket" below to submit your details and receive a confirmed ticket ID.`;
    }
    return parsed.data.language === "hi"
      ? `नमस्ते! मैं ऑर्बिटली सपोर्ट हूँ। कृपया अपनी समस्या (लॉगिन, कुंडली, समाचार फ़ीड, बग या शिकायत) बताएं, या नीचे दिए गए 'सहायता टिकट बनाएं' विकल्प का उपयोग करें।`
      : `Hello! I'm Orbitly Support. I can help with login/password recovery, Kundli or horoscope troubleshooting, news feed questions, or creating a support ticket. How can I assist you today?`;
  })();

  const llmRes = await generateLLMCompletion({
    systemPrompt,
    messages: priorMessages.map((m) => ({
      role: m.senderType === "user" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    })),
    fallbackText: fallbackReply,
  });

  const botMsg = await SupportMessage.create({
    conversationId: conv._id,
    senderType: "bot",
    senderName: "Orbitly Support",
    content: llmRes.content,
    isInternal: false,
  });

  conv.lastMessageAt = new Date();
  await conv.save();

  return NextResponse.json({
    conversationId: conv._id.toString(),
    guestSessionId: conv.guestSessionId,
    reply: botMsg,
    suggestTicket: wantsHumanOrTicket,
    humanAgentOnline: humanOnline,
    provider: llmRes.provider,
    isDemoFallback: llmRes.isDemoFallback,
  });
}
