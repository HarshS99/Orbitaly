import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ISupportConversation extends Document {
  userId?: Types.ObjectId | null;
  guestSessionId?: string | null;
  language: "en" | "hi";
  status: "active" | "escalated" | "closed";
  linkedTicketId?: Types.ObjectId | null;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SupportConversationSchema = new Schema<ISupportConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    guestSessionId: { type: String, default: null, index: true },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    status: {
      type: String,
      enum: ["active", "escalated", "closed"],
      default: "active",
      index: true,
    },
    linkedTicketId: { type: Schema.Types.ObjectId, ref: "SupportTicket", default: null },
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const SupportConversation: Model<ISupportConversation> =
  mongoose.models.SupportConversation ||
  mongoose.model<ISupportConversation>("SupportConversation", SupportConversationSchema);
