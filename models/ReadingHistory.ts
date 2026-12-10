import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IReadingHistory {
  userId: string;
  articleExternalId: string;
  headline: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl?: string;
  readAt: Date;
}

export const ReadingHistory: JsonModel<IReadingHistory> = createJsonModel<IReadingHistory>("reading_history", {
  imageUrl: "",
  readAt: new Date(),
});
