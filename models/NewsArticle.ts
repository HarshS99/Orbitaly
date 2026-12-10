import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface INewsArticle {
  externalId: string;
  slug: string;
  headline: string;
  headlineHi?: string;
  summary: string;
  summaryHi?: string;
  keyPoints: string[];
  simpleExplanation?: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl?: string;
  publishedAt: Date;
  isTrending: boolean;
  isBreaking: boolean;
  isDemoFallback: boolean;
  moderationStatus: "approved" | "flagged" | "hidden";
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

export const NewsArticle: JsonModel<INewsArticle> = createJsonModel<INewsArticle>("news", {
  keyPoints: [],
  imageUrl: "",
  isTrending: false,
  isBreaking: false,
  isDemoFallback: false,
  moderationStatus: "approved",
  views: 0,
});
