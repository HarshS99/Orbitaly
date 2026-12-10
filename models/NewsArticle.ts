import mongoose, { Schema, type Document, type Model } from "mongoose";
import { NEWS_CATEGORIES } from "@/config/site";

export interface INewsArticle extends Document {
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

const NewsArticleSchema = new Schema<INewsArticle>(
  {
    externalId: { type: String, required: true, unique: true },
    slug: { type: String, required: true, index: true },
    headline: { type: String, required: true, trim: true, maxlength: 260 },
    headlineHi: { type: String, trim: true, maxlength: 320 },
    summary: { type: String, required: true, trim: true, maxlength: 900 },
    summaryHi: { type: String, trim: true, maxlength: 1100 },
    keyPoints: { type: [String], default: [] },
    simpleExplanation: { type: String, default: "" },
    category: {
      type: String,
      required: true,
      enum: [...NEWS_CATEGORIES],
      index: true,
    },
    sourceName: { type: String, required: true, trim: true },
    sourceUrl: { type: String, required: true, trim: true },
    imageUrl: { type: String, default: "" },
    publishedAt: { type: Date, required: true, index: true },
    isTrending: { type: Boolean, default: false, index: true },
    isBreaking: { type: Boolean, default: false, index: true },
    isDemoFallback: { type: Boolean, default: false },
    moderationStatus: {
      type: String,
      enum: ["approved", "flagged", "hidden"],
      default: "approved",
      index: true,
    },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

NewsArticleSchema.index({ headline: "text", summary: "text", sourceName: "text" });
NewsArticleSchema.index({ category: 1, publishedAt: -1 });

export const NewsArticle: Model<INewsArticle> =
  mongoose.models.NewsArticle || mongoose.model<INewsArticle>("NewsArticle", NewsArticleSchema);
