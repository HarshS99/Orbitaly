import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface ISupportMessage {
  conversationId?: string | null;
  ticketId?: string | null;
  senderType: "user" | "bot" | "agent" | "internal_note";
  senderName: string;
  senderId?: string | null;
  content: string;
  attachmentUrl?: string;
  isInternal: boolean;
  createdAt: Date;
}

export const SupportMessage: JsonModel<ISupportMessage> = createJsonModel<ISupportMessage>("support_messages", {
  conversationId: null,
  ticketId: null,
  senderId: null,
  attachmentUrl: "",
  isInternal: false,
});
