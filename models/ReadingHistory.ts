import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IReadingHistory extends Document {
  userId: Types.ObjectId;
  articleExternalId: string;
  headline: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl?: string;
  readAt: Date;
}

const ReadingHistorySchema = new Schema<IReadingHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    articleExternalId: { type: String, required: true },
    headline: { type: String, required: true },
    category: { type: String, required: true, index: true },
    sourceName: { type: String, required: true },
    sourceUrl: { type: String, required: true },
    imageUrl: { type: String, default: "" },
    readAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

ReadingHistorySchema.index({ userId: 1, articleExternalId: 1 }, { unique: true });

export const ReadingHistory: Model<IReadingHistory> =
  mongoose.models.ReadingHistory ||
  mongoose.model<IReadingHistory>("ReadingHistory", ReadingHistorySchema);
