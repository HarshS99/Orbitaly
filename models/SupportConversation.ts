import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface ISupportConversation {
  userId?: string | null;
  guestSessionId?: string | null;
  language: "en" | "hi";
  status: "active" | "escalated" | "closed";
  linkedTicketId?: string | null;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const SupportConversation: JsonModel<ISupportConversation> = createJsonModel<ISupportConversation>(
  "support_conversations",
  {
    userId: null,
    guestSessionId: null,
    language: "en",
    status: "active",
    linkedTicketId: null,
    lastMessageAt: new Date(),
  }
);
