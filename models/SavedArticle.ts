import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface ISavedArticle {
  userId: string;
  articleExternalId: string;
  headline: string;
  summary: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl?: string;
  publishedAt: Date;
  createdAt: Date;
}

export const SavedArticle: JsonModel<ISavedArticle> = createJsonModel<ISavedArticle>("saved_articles", {
  imageUrl: "",
});
