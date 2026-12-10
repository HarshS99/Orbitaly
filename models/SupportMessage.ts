import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ISupportMessage extends Document {
  conversationId?: Types.ObjectId | null;
  ticketId?: Types.ObjectId | null;
  senderType: "user" | "bot" | "agent" | "internal_note";
  senderName: string;
  senderId?: Types.ObjectId | null;
  content: string;
  attachmentUrl?: string;
  isInternal: boolean;
  createdAt: Date;
}

const SupportMessageSchema = new Schema<ISupportMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "SupportConversation",
      default: null,
      index: true,
    },
    ticketId: {
      type: Schema.Types.ObjectId,
      ref: "SupportTicket",
      default: null,
      index: true,
    },
    senderType: {
      type: String,
      enum: ["user", "bot", "agent", "internal_note"],
      required: true,
    },
    senderName: { type: String, required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    content: { type: String, required: true, maxlength: 4000 },
    attachmentUrl: { type: String, default: "" },
    isInternal: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const SupportMessage: Model<ISupportMessage> =
  mongoose.models.SupportMessage ||
  mongoose.model<ISupportMessage>("SupportMessage", SupportMessageSchema);
