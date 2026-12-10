import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { hasRole, jsonError, sanitizeText } from "@/lib/security";
import { uploadImageAsset } from "@/services/cloudinary";
import { SupportTicket, SupportMessage, Notification } from "@/models";

const replySchema = z.object({
  content: z.string().min(1).max(4000),
  attachmentDataUrl: z.string().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message || "Message cannot be empty", 400);
  }

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const ticket = await SupportTicket.findById(id);
  if (!ticket) return jsonError("Ticket not found", 404);

  const isStaff = hasRole(actor.role, ["support_agent", "admin"]);
  const isOwner = ticket.userId?.toString() === actor.id;
  if (!isOwner && !isStaff) return jsonError("Forbidden", 403);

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

  const msg = await SupportMessage.create({
    ticketId: ticket._id,
    senderType: isStaff ? "agent" : "user",
    senderName: actor.name,
    senderId: actor.id,
    content: sanitizeText(parsed.data.content, 4000),
    attachmentUrl,
    isInternal: false,
  });

  if (isStaff && ticket.status === "Open") {
    ticket.status = "In Progress";
  } else if (!isStaff && ticket.status === "Waiting for Customer") {
    ticket.status = "In Progress";
  }
  await ticket.save();

  if (isStaff && ticket.userId) {
    await Notification.create({
      userId: ticket.userId,
      type: "support_ticket",
      title: `New Reply on ${ticket.ticketNumber}`,
      message: `${actor.name} replied to "${ticket.subject}".`,
      link: "/support",
    });
  }

  return NextResponse.json({ message: msg, ticket }, { status: 201 });
}
