import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ISearchHistory extends Document {
  userId: Types.ObjectId;
  query: string;
  scope: "global" | "news" | "astrology" | "help";
  createdAt: Date;
}

const SearchHistorySchema = new Schema<ISearchHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    query: { type: String, required: true, trim: true, maxlength: 200 },
    scope: {
      type: String,
      enum: ["global", "news", "astrology", "help"],
      default: "global",
    },
  },
  { timestamps: true }
);

SearchHistorySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export const SearchHistory: Model<ISearchHistory> =
  mongoose.models.SearchHistory ||
  mongoose.model<ISearchHistory>("SearchHistory", SearchHistorySchema);
