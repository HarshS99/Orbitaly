import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IChatConversation {
  userId: string;
  title: string;
  topic: "general" | "news" | "astrology";
  language: "en" | "hi";
  provider: "gemini" | "openai" | "groq" | "fallback";
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const ChatConversation: JsonModel<IChatConversation> = createJsonModel<IChatConversation>(
  "chat_conversations",
  {
    topic: "general",
    language: "en",
    provider: "gemini",
    lastMessageAt: new Date(),
  }
);
