import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { jsonError, sanitizeText } from "@/lib/security";
import { escapeRegex } from "@/lib/utils";
import {
  SupportTicket,
  SupportMessage,
  SupportConversation,
  Notification,
  AdminActivity,
  User,
} from "@/models";

export async function GET(req: Request) {
  const actor = await requireRole(["admin", "support_agent"]);
  if (!actor) return jsonError("Support agent or admin privileges required", 403);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const status = searchParams.get("status") || "unresolved";
  const view = searchParams.get("view") || "tickets";

  if (view === "conversations") {
    const conversations = await SupportConversation.find()
      .sort({ lastMessageAt: -1 })
      .limit(40)
      .lean();
    const convIds = conversations.map((c) => c._id);
    const messages = await SupportMessage.find({ conversationId: { $in: convIds } })
      .sort({ createdAt: 1 })
      .lean();
    return NextResponse.json({ conversations, messages });
  }

  const filter: Record<string, unknown> = {};
  if (status === "unresolved") {
    filter.status = { $in: ["Open", "In Progress", "Waiting for Customer"] };
  } else if (status !== "All") {
    filter.status = status;
  }

  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { ticketNumber: rx },
      { subject: rx },
      { userEmail: rx },
      { userName: rx },
      { description: rx },
    ];
  }

  const [tickets, agents] = await Promise.all([
    SupportTicket.find(filter).sort({ updatedAt: -1 }).limit(100).lean(),
    User.find({ role: { $in: ["admin", "support_agent"] }, status: "active" })
      .select("name email role")
      .lean(),
  ]);

  return NextResponse.json({ tickets, agents });
}

const adminTicketUpdateSchema = z.object({
  ticketId: z.string().min(1),
  status: z
    .enum(["Open", "In Progress", "Waiting for Customer", "Resolved", "Closed"])
    .optional(),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).optional(),
  assignedAgentId: z.string().nullable().optional(),
  replyMessage: z.string().max(4000).optional(),
  internalNote: z.string().max(2000).optional(),
});

export async function PATCH(req: Request) {
  const actor = await requireRole(["admin", "support_agent"]);
  if (!actor) return jsonError("Support agent or admin privileges required", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = adminTicketUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid ticket update payload", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const ticket = await SupportTicket.findById(parsed.data.ticketId);
  if (!ticket) return jsonError("Ticket not found", 404);

  if (parsed.data.status) {
    ticket.status = parsed.data.status;
    if (["Resolved", "Closed"].includes(parsed.data.status)) {
      ticket.resolvedAt = new Date();
    } else {
      ticket.resolvedAt = null;
    }
  }

  if (parsed.data.priority) {
    ticket.priority = parsed.data.priority;
  }

  if (parsed.data.assignedAgentId !== undefined) {
    if (parsed.data.assignedAgentId) {
      const agent = await User.findById(parsed.data.assignedAgentId).select("name").lean();
      ticket.assignedAgentId = parsed.data.assignedAgentId as never;
      ticket.assignedAgentName = agent?.name || actor.name;
    } else {
      ticket.assignedAgentId = null;
      ticket.assignedAgentName = null;
    }
  }

  if (parsed.data.internalNote && parsed.data.internalNote.trim()) {
    const cleanNote = sanitizeText(parsed.data.internalNote, 2000);
    ticket.internalNotes.push({
      authorId: actor.id as never,
      authorName: actor.name,
      note: cleanNote,
      createdAt: new Date(),
    });
    await SupportMessage.create({
      ticketId: ticket._id,
      senderType: "internal_note",
      senderName: actor.name,
      senderId: actor.id,
      content: cleanNote,
      isInternal: true,
    });
  }

  if (parsed.data.replyMessage && parsed.data.replyMessage.trim()) {
    const cleanReply = sanitizeText(parsed.data.replyMessage, 4000);
    await SupportMessage.create({
      ticketId: ticket._id,
      senderType: "agent",
      senderName: actor.name,
      senderId: actor.id,
      content: cleanReply,
      isInternal: false,
    });
  }

  await ticket.save();

  if (ticket.userId && (parsed.data.status || parsed.data.replyMessage)) {
    await Notification.create({
      userId: ticket.userId,
      type: "support_ticket",
      title: `Update on Ticket ${ticket.ticketNumber}`,
      message: parsed.data.replyMessage
        ? `${actor.name} replied to "${ticket.subject}". Status: ${ticket.status}.`
        : `Your ticket "${ticket.subject}" status changed to ${ticket.status}.`,
      link: "/support",
    });
  }

  await AdminActivity.create({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "update_ticket",
    targetType: "SupportTicket",
    targetId: ticket.ticketNumber,
    details: `Status=${ticket.status}, Priority=${ticket.priority}${
      parsed.data.replyMessage ? ", replied" : ""
    }${parsed.data.internalNote ? ", internal note" : ""}`,
  });

  return NextResponse.json({ ticket });
}
