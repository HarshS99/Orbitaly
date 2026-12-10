import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IChatMessage extends Document {
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: "user" | "assistant";
  content: string;
  sources: Array<{ title: string; sourceName: string; url: string }>;
  tokensUsed: number;
  createdAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "ChatConversation",
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    sources: {
      type: [
        {
          title: String,
          sourceName: String,
          url: String,
        },
      ],
      default: [],
    },
    tokensUsed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const ChatMessage: Model<IChatMessage> =
  mongoose.models.ChatMessage ||
  mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);
