import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface INotification {
  userId: string;
  type:
    | "breaking_news"
    | "daily_horoscope"
    | "recommendation"
    | "saved_topic"
    | "support_ticket"
    | "security"
    | "system";
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: Date;
}

export const Notification: JsonModel<INotification> = createJsonModel<INotification>("notifications", {
  link: "",
  isRead: false,
});
