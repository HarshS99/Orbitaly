import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IChatConversation extends Document {
  userId: Types.ObjectId;
  title: string;
  topic: "general" | "news" | "astrology";
  language: "en" | "hi";
  provider: "gemini" | "openai" | "groq" | "fallback";
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ChatConversationSchema = new Schema<IChatConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    topic: { type: String, enum: ["general", "news", "astrology"], default: "general" },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    provider: { type: String, enum: ["gemini", "openai", "groq", "fallback"], default: "gemini" },
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const ChatConversation: Model<IChatConversation> =
  mongoose.models.ChatConversation ||
  mongoose.model<IChatConversation>("ChatConversation", ChatConversationSchema);
