import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getAuthenticatedActor } from "@/lib/auth-helpers";
import { hasRole, jsonError } from "@/lib/security";
import { SupportTicket, SupportMessage, Notification } from "@/models";

const patchSchema = z.object({
  action: z.enum(["reopen"]).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getAuthenticatedActor();
  if (!actor) return jsonError("Authentication required", 401);

  const { id } = await context.params;
  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const ticket = await SupportTicket.findById(id).lean();
  if (!ticket) return jsonError("Ticket not found", 404);

  const isStaff = hasRole(actor.role, ["support_agent", "admin"]);
  const isOwner = ticket.userId?.toString() === actor.id;
  if (!isOwner && !isStaff) {
    return jsonError("Forbidden", 403);
  }

  const messages = await SupportMessage.find({
    ticketId: ticket._id,
    ...(isStaff ? {} : { isInternal: false }),
  })
    .sort({ createdAt: 1 })
    .lean();

  return NextResponse.json({
    ticket: isStaff ? ticket : { ...ticket, internalNotes: undefined },
    messages,
  });
}

export async function PATCH(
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

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid action", 400);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const ticket = await SupportTicket.findById(id);
  if (!ticket) return jsonError("Ticket not found", 404);

  if (ticket.userId?.toString() !== actor.id && !hasRole(actor.role, ["support_agent", "admin"])) {
    return jsonError("Forbidden", 403);
  }

  if (parsed.data.action === "reopen") {
    if (!["Resolved", "Closed"].includes(ticket.status)) {
      return jsonError("Only Resolved or Closed tickets can be reopened.", 400);
    }
    ticket.status = "Open";
    ticket.reopenCount += 1;
    ticket.resolvedAt = null;
    await ticket.save();

    await SupportMessage.create({
      ticketId: ticket._id,
      senderType: "bot",
      senderName: "Orbitly Support",
      content: `Ticket ${ticket.ticketNumber} was reopened by ${actor.name}.`,
      isInternal: false,
    });

    if (ticket.userId) {
      await Notification.create({
        userId: ticket.userId,
        type: "support_ticket",
        title: `Ticket ${ticket.ticketNumber} Reopened`,
        message: `Your ticket "${ticket.subject}" is back in the Open queue.`,
        link: "/support",
      });
    }
  }

  return NextResponse.json({ ticket });
}
