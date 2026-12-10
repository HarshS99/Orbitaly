import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ISavedArticle extends Document {
  userId: Types.ObjectId;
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

const SavedArticleSchema = new Schema<ISavedArticle>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    articleExternalId: { type: String, required: true },
    headline: { type: String, required: true },
    summary: { type: String, required: true },
    category: { type: String, required: true },
    sourceName: { type: String, required: true },
    sourceUrl: { type: String, required: true },
    imageUrl: { type: String, default: "" },
    publishedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

SavedArticleSchema.index({ userId: 1, articleExternalId: 1 }, { unique: true });

export const SavedArticle: Model<ISavedArticle> =
  mongoose.models.SavedArticle ||
  mongoose.model<ISavedArticle>("SavedArticle", SavedArticleSchema);
