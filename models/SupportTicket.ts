import { createJsonModel, type JsonModel } from "@/lib/json-store";

export type TicketStatus =
  | "Open"
  | "In Progress"
  | "Waiting for Customer"
  | "Resolved"
  | "Closed";

export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";

export interface ISupportTicket {
  ticketNumber: string;
  userId?: string | null;
  userEmail: string;
  userName: string;
  subject: string;
  category:
    | "Account & Login"
    | "Astrology & Kundli"
    | "News Feed"
    | "AI Assistant"
    | "Billing & Subscription"
    | "Bug Report"
    | "Complaint"
    | "Other";
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedAgentId?: string | null;
  assignedAgentName?: string | null;
  attachmentUrl?: string;
  internalNotes: Array<{
    authorId: string;
    authorName: string;
    note: string;
    createdAt: Date;
  }>;
  reopenCount: number;
  resolvedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const SupportTicket: JsonModel<ISupportTicket> = createJsonModel<ISupportTicket>("support_tickets", {
  userId: null,
  priority: "Medium",
  status: "Open",
  assignedAgentId: null,
  assignedAgentName: null,
  attachmentUrl: "",
  internalNotes: [],
  reopenCount: 0,
  resolvedAt: null,
});
