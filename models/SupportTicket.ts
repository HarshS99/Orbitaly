import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type TicketStatus =
  | "Open"
  | "In Progress"
  | "Waiting for Customer"
  | "Resolved"
  | "Closed";

export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";

export interface ISupportTicket extends Document {
  ticketNumber: string;
  userId?: Types.ObjectId | null;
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
  assignedAgentId?: Types.ObjectId | null;
  assignedAgentName?: string | null;
  attachmentUrl?: string;
  internalNotes: Array<{
    authorId: Types.ObjectId;
    authorName: string;
    note: string;
    createdAt: Date;
  }>;
  reopenCount: number;
  resolvedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true },
    userName: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true, maxlength: 180 },
    category: {
      type: String,
      enum: [
        "Account & Login",
        "Astrology & Kundli",
        "News Feed",
        "AI Assistant",
        "Billing & Subscription",
        "Bug Report",
        "Complaint",
        "Other",
      ],
      required: true,
      index: true,
    },
    description: { type: String, required: true, maxlength: 4000 },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
      index: true,
    },
    status: {
      type: String,
      enum: ["Open", "In Progress", "Waiting for Customer", "Resolved", "Closed"],
      default: "Open",
      index: true,
    },
    assignedAgentId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    assignedAgentName: { type: String, default: null },
    attachmentUrl: { type: String, default: "" },
    internalNotes: {
      type: [
        {
          authorId: { type: Schema.Types.ObjectId, ref: "User" },
          authorName: String,
          note: String,
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    reopenCount: { type: Number, default: 0 },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

SupportTicketSchema.index({ subject: "text", description: "text", ticketNumber: "text" });

export const SupportTicket: Model<ISupportTicket> =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>("SupportTicket", SupportTicketSchema);
