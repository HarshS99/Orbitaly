import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { jsonError, sanitizeText } from "@/lib/security";
import { uploadImageAsset } from "@/services/cloudinary";
import {
  SupportTicket,
  SupportMessage,
  SupportConversation,
  Notification,
} from "@/models";

const createTicketSchema = z.object({
  subject: z.string().min(4, "Subject must be at least 4 characters").max(180),
  category: z.enum([
    "Account & Login",
    "Astrology & Kundli",
    "News Feed",
    "AI Assistant",
    "Billing & Subscription",
    "Bug Report",
    "Complaint",
    "Other",
  ]),
  description: z.string().min(10, "Please describe the issue in at least 10 characters").max(4000),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).default("Medium"),
  userEmail: z.string().email().optional(),
  userName: z.string().min(2).max(80).optional(),
  attachmentDataUrl: z.string().optional(),
  conversationId: z.string().optional(),
});

function generateTicketNumber(): string {
  return `ORB-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function GET(req: Request) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required to view tickets", 401);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const filter: Record<string, unknown> = { userId: actor.id };
  if (status && status !== "All") filter.status = status;

  const tickets = await SupportTicket.find(filter)
    .select("-internalNotes")
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();

  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`create-ticket:${ip}`, 10, 60_000);
  if (!rl.allowed) return jsonError("Too many ticket submissions. Please wait.", 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Invalid ticket payload", 400);
  }

  const actor = await getAuthenticatedActor();
  const userEmail = actor?.email || parsed.data.userEmail?.toLowerCase().trim();
  const userName = actor?.name || parsed.data.userName?.trim();

  if (!userEmail || !userName) {
    return jsonError("Please log in or provide your name and email address.", 400);
  }

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  let attachmentUrl = "";
  if (parsed.data.attachmentDataUrl) {
    try {
      const uploaded = await uploadImageAsset(
        parsed.data.attachmentDataUrl,
        "orbitly/ticket-attachments"
      );
      attachmentUrl = uploaded.url;
    } catch (err) {
      return jsonError(err instanceof Error ? err.message : "Invalid attachment", 400);
    }
  }

  let ticketNumber = generateTicketNumber();
  while (await SupportTicket.exists({ ticketNumber })) {
    ticketNumber = generateTicketNumber();
  }

  const ticket = await SupportTicket.create({
    ticketNumber,
    userId: actor?.id ?? null,
    userEmail,
    userName: sanitizeText(userName, 80),
    subject: sanitizeText(parsed.data.subject, 180),
    category: parsed.data.category,
    description: sanitizeText(parsed.data.description, 4000),
    priority: parsed.data.priority,
    status: "Open",
    attachmentUrl,
  });

  await SupportMessage.create({
    ticketId: ticket._id,
    senderType: "user",
    senderName: ticket.userName,
    senderId: actor?.id ?? null,
    content: ticket.description,
    attachmentUrl,
    isInternal: false,
  });

  if (parsed.data.conversationId) {
    await SupportConversation.findByIdAndUpdate(parsed.data.conversationId, {
      status: "escalated",
      linkedTicketId: ticket._id,
    });
  }

  if (actor) {
    await Notification.create({
      userId: actor.id,
      type: "support_ticket",
      title: `Support Ticket ${ticket.ticketNumber} Created`,
      message: `We received "${ticket.subject}". Current status: Open.`,
      link: "/support",
    });
  }

  return NextResponse.json(
    {
      ticket: {
        id: ticket._id.toString(),
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        createdAt: ticket.createdAt,
      },
      message: `Ticket ${ticket.ticketNumber} created successfully.`,
    },
    { status: 201 }
  );
}
