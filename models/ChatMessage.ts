import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IChatMessage {
  conversationId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  sources: Array<{ title: string; sourceName: string; url: string }>;
  tokensUsed: number;
  createdAt: Date;
}

export const ChatMessage: JsonModel<IChatMessage> = createJsonModel<IChatMessage>("chat_messages", {
  sources: [],
  tokensUsed: 0,
});
